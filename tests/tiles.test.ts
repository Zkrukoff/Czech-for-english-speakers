import { describe, expect, it } from 'vitest';
import { course } from '@/content';
import { checkAnswer } from '@/lib/answers/check';
import { tapModeFor, TAPPABLE } from '@/lib/exercises/tiles';

const lessons = course.units.flatMap((u) => u.lessonList);
const typed = lessons.flatMap((l) => l.exercises.filter((e) => TAPPABLE.has(e.type)).map((e) => ({ e, l })));

describe('tap instead of type', () => {
  it('covers most typed items in Line A', () => {
    const tappable = typed.filter(({ e, l }) => tapModeFor(e, { vocab: l.vocab, verbsByLemma: course.verbsByLemma }));
    expect(typed.length).toBeGreaterThan(100);
    expect(tappable.length / typed.length).toBeGreaterThan(0.9);
  });

  it('the right tiles are always accepted by the normal checker; decoys never are', () => {
    for (const { e, l } of typed) {
      const mode = tapModeFor(e, { vocab: l.vocab, verbsByLemma: course.verbsByLemma });
      if (!mode) continue;
      if (mode.kind === 'choice') {
        const ok = mode.options.filter((o) => checkAnswer(e, o, { strictDiacritics: true }).accepted);
        expect(ok, e.id).toEqual(mode.correct);
        expect(new Set(mode.options).size, e.id).toBe(mode.options.length);
      } else {
        // The answer's own words, in order, are the first tiles.
        const n = mode.tiles.length;
        let built = '';
        for (let k = 1; k <= n; k++) {
          built = mode.tiles.slice(0, k).join(' ');
          if (checkAnswer(e, built, { strictDiacritics: true }).accepted) break;
        }
        expect(checkAnswer(e, built, { strictDiacritics: true }).accepted, `${e.id}: ${built}`).toBe(true);
      }
    }
  });

  it('is the same every time for the same exercise', () => {
    const { e, l } = typed[0]!;
    expect(tapModeFor(e, { vocab: l.vocab })).toEqual(tapModeFor(e, { vocab: l.vocab }));
  });
});
