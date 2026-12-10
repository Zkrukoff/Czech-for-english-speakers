import type { LessonProgress } from '@/db/db';

/**
 * The 100% gate (round 6, PLAN §14.6). A Line A lesson opens when the
 * flashcard set of the lesson before it is passed. Safeguards:
 * - the first lesson is always open;
 * - a lesson the learner has already started or completed stays open;
 * - a lesson whose previous lesson was completed before the gate existed on
 *   this device (gateFrom) is open, so no earlier progress is locked away;
 * - passing a set never needs the lesson itself, so a learner can "test out".
 * Review, grammar, guides, cooking and the exam are never gated.
 */
export interface GateState {
  progress: Map<string, LessonProgress>;
  passed: Set<string>;
  /** When the gate started on this device (ms). Undefined: still loading, treat as open. */
  gateFrom?: number;
}

export const lessonSetId = (lessonId: string) => `lesson:${lessonId}`;

export function isLessonOpen(order: readonly { id: string }[], lessonId: string, s: GateState): boolean {
  const i = order.findIndex((l) => l.id === lessonId);
  if (i <= 0) return true; // First lesson, or not a gated lesson.
  if (s.gateFrom === undefined) return true;
  if (s.progress.has(lessonId)) return true;
  const prev = order[i - 1]!;
  if (s.passed.has(lessonSetId(prev.id))) return true;
  const done = s.progress.get(prev.id)?.completedAt;
  return done !== undefined && done < s.gateFrom;
}

/** The lesson before this one in the gated order, if any. */
export function previousLesson<T extends { id: string }>(order: readonly T[], lessonId: string): T | undefined {
  const i = order.findIndex((l) => l.id === lessonId);
  return i > 0 ? order[i - 1] : undefined;
}
