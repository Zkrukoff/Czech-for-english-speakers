import { useLiveQuery } from 'dexie-react-hooks';
import { course } from '@/content';
import { db, type FlashcardSetResult, type PrazakDB } from './db';
import { isLessonOpen, previousLesson, type GateState } from '@/lib/lessonGate';

const GATE_KEY = 'flashcardGateFrom';

/** Records when the flashcard gate started on this device (once). */
export async function ensureGateStart(database: PrazakDB = db, now = Date.now()): Promise<number> {
  const row = await database.meta.get(GATE_KEY);
  if (typeof row?.value === 'number') return row.value;
  await database.meta.put({ key: GATE_KEY, value: now });
  return now;
}

/** Saves a set finished at 100%. Returns the stored row. */
export async function recordSetPassed(setId: string, cards: number, wrong: number, database: PrazakDB = db, now = Date.now()): Promise<FlashcardSetResult> {
  return database.transaction('rw', database.flashcardSets, async () => {
    const old = await database.flashcardSets.get(setId);
    const row: FlashcardSetResult = { setId, passedAt: old?.passedAt ?? now, cards, wrong, runs: (old?.runs ?? 0) + 1 };
    await database.flashcardSets.put(row);
    return row;
  });
}

/** Line A's lessons in order: the gated sequence. */
export const gatedLessons = course.units.flatMap((u) => u.lessonList);

export function usePassedSets(): Set<string> | undefined {
  return useLiveQuery(async () => new Set((await db.flashcardSets.toArray()).map((r) => r.setId)), []);
}

const EMPTY: GateState = { progress: new Map(), passed: new Set() };

/** The gate for the current learner. While loading, every lesson counts as open (nothing flashes locked). */
export function useGate() {
  const state =
    useLiveQuery(async (): Promise<GateState> => {
      const [progress, sets, from] = await Promise.all([db.lessonProgress.toArray(), db.flashcardSets.toArray(), db.meta.get(GATE_KEY)]);
      return {
        progress: new Map(progress.map((p) => [p.lessonId, p])),
        passed: new Set(sets.map((r) => r.setId)),
        gateFrom: typeof from?.value === 'number' ? from.value : undefined,
      };
    }, []) ?? EMPTY;
  return {
    state,
    /** False until the learner's progress has loaded. */
    loaded: state !== EMPTY,
    isOpen: (lessonId: string) => isLessonOpen(gatedLessons, lessonId, state),
    previous: (lessonId: string) => previousLesson(gatedLessons, lessonId),
    passed: (setId: string) => state.passed.has(setId),
  };
}
