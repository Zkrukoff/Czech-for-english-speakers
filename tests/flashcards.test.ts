import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { course } from '@/content';
import { buildSet, toWord } from '@/lib/flashcards/build';
import { isLessonOpen } from '@/lib/lessonGate';
import { normalize } from '@/lib/answers/check';
import { PrazakDB } from '@/db/db';
import { ensureGateStart, recordSetPassed } from '@/db/flashcards';
import { exportData, importData } from '@/db/backup';

const lessons = course.units.flatMap((u) => u.lessonList);

describe('lesson flashcard sets', () => {
  it('every Line A lesson gets 5–12 objective cards with one right answer each', () => {
    for (const l of lessons) {
      const set = buildSet(`lesson:${l.id}`, l.vocab.map(toWord), [], { listen: true });
      expect(set.length, l.id).toBeGreaterThanOrEqual(Math.min(5, l.vocab.length));
      expect(set.length, l.id).toBeLessThanOrEqual(12);
      expect(new Set(set.map((c) => c.id)).size, l.id).toBe(set.length);
      for (const c of set) {
        if (c.kind === 'match') {
          expect(c.pairs.length).toBeGreaterThanOrEqual(4);
          continue;
        }
        if (c.kind === 'truefalse') continue;
        expect(c.options.filter((o) => normalize(o) === normalize(c.answer)), `${l.id} ${c.id}`).toHaveLength(1);
        expect(c.options.length, `${l.id} ${c.id}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('is the same every time', () => {
    const l = lessons[0]!;
    expect(buildSet('lesson:x', l.vocab.map(toWord))).toEqual(buildSet('lesson:x', l.vocab.map(toWord)));
  });
});

describe('the 100% gate', () => {
  const order = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const base = { progress: new Map(), passed: new Set<string>(), gateFrom: 1000 };
  it('opens the first lesson; locks the next until the set before it is passed', () => {
    expect(isLessonOpen(order, 'a', base)).toBe(true);
    expect(isLessonOpen(order, 'b', base)).toBe(false);
    expect(isLessonOpen(order, 'b', { ...base, passed: new Set(['lesson:a']) })).toBe(true);
    expect(isLessonOpen(order, 'c', { ...base, passed: new Set(['lesson:a']) })).toBe(false);
  });
  it('never locks progress from before the gate, or a lesson already started', () => {
    expect(isLessonOpen(order, 'b', { ...base, progress: new Map([['a', { lessonId: 'a', stepsDone: [], completedAt: 500 }]]) })).toBe(true);
    expect(isLessonOpen(order, 'b', { ...base, progress: new Map([['a', { lessonId: 'a', stepsDone: [], completedAt: 1500 }]]) })).toBe(false);
    expect(isLessonOpen(order, 'c', { ...base, progress: new Map([['c', { lessonId: 'c', stepsDone: ['vocab'] }]]) })).toBe(true);
  });
  it('treats everything as open while loading, and ungated lessons as open', () => {
    expect(isLessonOpen(order, 'c', { ...base, gateFrom: undefined })).toBe(true);
    expect(isLessonOpen(order, 'holiday-x', base)).toBe(true);
  });
});

describe('flashcard storage', () => {
  it('records passes, keeps the first date, and survives a backup round trip', async () => {
    const db = new PrazakDB(`fc-${Math.random()}`);
    const from = await ensureGateStart(db, 100);
    expect(await ensureGateStart(db, 999)).toBe(from);
    await recordSetPassed('lesson:a', 9, 2, db, 200);
    const again = await recordSetPassed('lesson:a', 9, 0, db, 300);
    expect(again).toMatchObject({ passedAt: 200, runs: 2, wrong: 0 });
    const backup = await exportData(db);
    expect(backup.version).toBe(5);
    await db.flashcardSets.clear();
    await importData(backup, db);
    expect(await db.flashcardSets.get('lesson:a')).toMatchObject({ passedAt: 200 });
    // An older backup leaves this device's sets alone.
    await importData({ ...backup, version: 4, tables: { ...backup.tables, flashcardSets: [] } }, db);
    expect(await db.flashcardSets.count()).toBe(1);
  });
});
