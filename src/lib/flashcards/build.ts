/**
 * End-of-lesson flashcard sets (round 6, PLAN §14.6). Every card is checked
 * objectively (you pick, hear or match the answer), so "100%" means something:
 *
 * - meaning: see the Czech, pick the English;
 * - reverse: see the English, pick the Czech;
 * - truefalse: does this Czech word mean this? Swipe right for yes, left for no
 *   (or the two buttons, or ← and →);
 * - listen: hear the Czech, pick the written word (only when a voice is available);
 * - match: pair up to five Czech words with their meanings.
 *
 * About 8–12 cards from the lesson's words. Built deterministically from the
 * set id, so the same set looks the same each time.
 */
import type { VocabItem } from '@/content/schema';
import { lensPlain } from '@/lib/lens';
import { normalize } from '@/lib/answers/check';
import { seedOf, shuffle } from '@/lib/exercises/tiles';

export interface Word {
  id: string;
  cs: string;
  en: string;
  pos?: string;
}

export type Flashcard =
  | { kind: 'meaning'; id: string; word: Word; options: string[]; answer: string }
  | { kind: 'reverse'; id: string; word: Word; options: string[]; answer: string }
  | { kind: 'truefalse'; id: string; word: Word; shown: string; isTrue: boolean }
  | { kind: 'listen'; id: string; word: Word; options: string[]; answer: string }
  | { kind: 'match'; id: string; pairs: Word[] };

export function toWord(v: Pick<VocabItem, 'id' | 'cs' | 'en'> & { pos?: string }): Word {
  return { id: v.id, cs: lensPlain(v.cs), en: v.en, pos: v.pos };
}

/** Distinct words only (same Czech or same English would make two right answers). */
function distinct(words: Word[]): Word[] {
  const cs = new Set<string>();
  const en = new Set<string>();
  return words.filter((w) => {
    const a = normalize(w.cs);
    const b = normalize(w.en);
    if (cs.has(a) || en.has(b)) return false;
    cs.add(a);
    en.add(b);
    return true;
  });
}

function options(word: Word, pool: Word[], side: 'cs' | 'en', seed: number): string[] {
  const right = word[side];
  // Same part of speech first: a noun among nouns is a real choice.
  const others = shuffle(pool.filter((w) => w.id !== word.id && normalize(w[side]) !== normalize(right)), seed);
  others.sort((a, b) => Number(b.pos === word.pos) - Number(a.pos === word.pos));
  return shuffle([right, ...others.slice(0, 3).map((w) => w[side])], seed + 1);
}

export interface BuildOptions {
  /** Include listening cards (a Czech voice or recordings are available). */
  listen?: boolean;
  /** Most single-word cards (the match card comes on top). */
  max?: number;
  /** Fewest cards: small lessons go round twice in other card kinds. */
  min?: number;
}

export function buildSet(setId: string, lessonWords: Word[], extraPool: Word[] = [], { listen = false, max = 10, min = 8 }: BuildOptions = {}): Flashcard[] {
  const seed = seedOf(setId);
  const words = distinct(lessonWords);
  if (words.length === 0) return [];
  const pool = distinct([...words, ...extraPool]);
  const kinds: Flashcard['kind'][] = listen ? ['meaning', 'reverse', 'truefalse', 'listen'] : ['meaning', 'reverse', 'truefalse'];
  const cards: Flashcard[] = [];
  const picked = shuffle(words, seed).slice(0, max);
  const hasMatch = picked.length >= 4;
  const target = Math.max(Math.min(min, picked.length * kinds.length) - (hasMatch ? 1 : 0), Math.min(picked.length, max));
  for (let round = 0; cards.length < target && round < kinds.length; round++) {
    picked.forEach((word, i) => {
      if (cards.length >= target) return;
      const kind = kinds[(i + round) % kinds.length]!;
      const id = `${kind}:${word.id}`;
      const s = seed + i * 31 + round;
      if (kind === 'meaning') cards.push({ kind, id, word, options: options(word, pool, 'en', s), answer: word.en });
      else if (kind === 'reverse' || kind === 'listen') cards.push({ kind, id, word, options: options(word, pool, 'cs', s), answer: word.cs });
      else {
        const other = shuffle(pool.filter((w) => w.id !== word.id), s)[0];
        const isTrue = !other || s % 2 === 0;
        cards.push({ kind: 'truefalse', id, word, shown: isTrue ? word.en : other!.en, isTrue });
      }
    });
  }
  const deck = shuffle(cards, seed + 7);
  if (hasMatch) deck.push({ kind: 'match', id: 'match', pairs: shuffle(picked, seed + 3).slice(0, 5) });
  return deck;
}
