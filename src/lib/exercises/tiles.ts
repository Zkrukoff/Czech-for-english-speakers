/**
 * Tap instead of type (round 6, PLAN §14.6). For the typed exercise types this
 * builds a tap version from the exercise's own answers, so no content changes:
 *
 * - fillEnding → ending tiles: the right ending among a few wrong ones.
 *   You still build the form (káv + u), you don't just recognise a word.
 * - conjugate → form tiles: the right form among other forms of the same verb.
 * - translate, dialogueComplete → word tiles: put the words of the answer in
 *   order, with a couple of decoys from the lesson. One-word answers become a choice.
 *
 * Everything is checked by the normal answer checker, so a tile answer is
 * right exactly when the typed one would be. Typing stays one tap away.
 */
import type { Exercise, VocabItem, Verb } from '@/content/schema';
import { acceptedAnswers, normalize } from '@/lib/answers/check';
import { expandPattern } from '@/lib/answers/patterns';
import { lensPlain } from '@/lib/lens';

export type TapMode =
  | { kind: 'choice'; options: string[]; correct: string[]; lang: 'cs' | 'en'; ending?: boolean }
  | { kind: 'words'; tiles: string[]; lang: 'cs' | 'en' };

export interface TapContext {
  /** Words from the same lesson, for decoys. */
  vocab?: readonly VocabItem[];
  verbsByLemma?: Map<string, Verb>;
}

export const TAPPABLE = new Set<Exercise['type']>(['fillEnding', 'conjugate', 'translate', 'dialogueComplete']);

/** Common Czech endings, used as decoys next to the right one. */
const ENDINGS = ['a', 'u', 'y', 'e', 'ě', 'i', 'í', 'o', 'ou', 'em', 'em', 'ech', 'ům', 'ách', 'ami', 'ovi', 'é', 'ého', 'ému', 'ým', 'ých', 'ý', 'á'];

/** A stable number from a string, so the same exercise always gets the same decoys and order. */
export function seedOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Deterministic shuffle (mulberry32). */
export function shuffle<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  let a = seed || 1;
  const rand = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const strip = (w: string) => w.replace(/^[„“"'(«»]+|[.,!?;:…"“”'»)]+$/gu, '');
const words = (s: string) => lensPlain(s).split(/\s+/).map(strip).filter(Boolean);

/** Up to n distinct entries of pool that aren't right answers, in pool order (shuffled first when a seed is given). */
function decoys(pool: readonly string[], avoid: readonly string[], n: number, seed?: number): string[] {
  const bad = new Set(avoid.map(normalize));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of seed === undefined ? pool : shuffle(pool, seed)) {
    const k = normalize(p);
    if (!k || bad.has(k) || seen.has(k)) continue;
    seen.add(k);
    out.push(p);
    if (out.length === n) break;
  }
  return out;
}

function hintWrongs(ex: Exercise): string[] {
  return ex.hints.flatMap((h) => {
    try {
      return expandPattern(h.wrong).slice(0, 1);
    } catch {
      return [];
    }
  });
}

function choice(ex: Exercise, right: string, others: string[], lang: 'cs' | 'en', ending = false): TapMode | null {
  if (others.length < 2) return null;
  const options = shuffle([right, ...others.slice(0, 3)], seedOf(ex.id));
  return { kind: 'choice', options, correct: [right], lang, ending };
}

export function tapModeFor(ex: Exercise, ctx: TapContext = {}): TapMode | null {
  if (!TAPPABLE.has(ex.type)) return null;
  const accepted = acceptedAnswers(ex);
  const right = accepted[0];
  if (!right) return null;
  const seed = seedOf(ex.id);

  if (ex.type === 'fillEnding') {
    // Hint answers first: they're the mistakes the author expects.
    const others = decoys([...hintWrongs(ex).filter((e) => e.length <= 4), ...shuffle(ENDINGS, seed)], accepted, 3);
    return choice(ex, right, others, 'cs', true);
  }

  if (ex.type === 'conjugate') {
    const verb = ctx.verbsByLemma?.get(ex.verb);
    const table = verb ? (verb as unknown as Record<string, Record<string, string> | undefined>)[ex.tense] : undefined;
    const forms = table ? Object.values(table).flatMap((f) => f.split(/[/,]\s*/)) : [];
    const others = decoys([...hintWrongs(ex), ...shuffle(forms, seed)], accepted, 3);
    return choice(ex, right, others, 'cs');
  }

  // translate / dialogueComplete: build the answer from word tiles.
  const lang: 'cs' | 'en' = ex.type === 'translate' && ex.direction === 'cs-en' ? 'en' : 'cs';
  const tokens = words(right);
  if (tokens.length === 0) return null;
  const vocabWords = (ctx.vocab ?? []).flatMap((v) => words(lang === 'cs' ? v.cs : v.en.replace(/\(.*?\)/g, '')));
  if (tokens.length === 1) {
    return choice(ex, tokens[0]!, decoys(vocabWords, accepted.flatMap(words), 3, seed), lang);
  }
  // Decoys may not be words of any accepted answer (that would make two right orders).
  const extra = decoys(vocabWords, accepted.flatMap(words), tokens.length <= 3 ? 2 : 3, seed);
  return { kind: 'words', tiles: [...tokens, ...extra], lang };
}
