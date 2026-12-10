import { describe, expect, it } from 'vitest';
import { recipes, recipeWords } from '@/features/cooking/recipes';
import { buildSet } from '@/lib/flashcards/build';
import { normalize } from '@/lib/answers/check';

describe('Vaříme česky', () => {
  it('has the eight planned dishes, none native-reviewed yet', () => {
    expect(recipes.map((r) => r.id)).toEqual(['svickova', 'gulas', 'bramboraky', 'kulajda', 'cesnecka', 'smazeny-syr', 'ovocne-knedliky', 'vanocka']);
    expect(recipes.every((r) => r.nativeReviewed === false)).toBe(true);
  });

  it('every dish has a drink and an alternative, each with a reason', () => {
    for (const r of recipes) {
      expect(r.pairing.drink.why.length, r.id).toBeGreaterThan(20);
      expect(r.pairing.alt.why.length, r.id).toBeGreaterThan(20);
      expect(normalize(r.pairing.alt.cs), r.id).not.toBe(normalize(r.pairing.drink.cs));
    }
  });

  it('every step starts with a lower-case Czech imperative and its gloss', () => {
    for (const r of recipes) for (const s of r.steps) {
      expect(s.verb, r.id).toMatch(/^\p{Ll}+$/u);
      expect(s.en.length, r.id).toBeGreaterThan(5);
    }
  });

  it('oven temperatures and times stay in a sane range', () => {
    for (const r of recipes) for (const s of r.steps) {
      for (const m of s.en.matchAll(/(\d+) °C/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(150), expect(Number(m[1])).toBeLessThanOrEqual(200);
    }
  });

  it('each dish has a flashcard set of 8–12 cards with one right answer per card', () => {
    const pool = recipes.flatMap(recipeWords);
    for (const r of recipes) {
      const set = buildSet(`recipe:${r.id}`, recipeWords(r), pool);
      expect(set.length, r.id).toBeGreaterThanOrEqual(8);
      expect(set.length, r.id).toBeLessThanOrEqual(12);
      for (const c of set) {
        if (c.kind === 'match' || c.kind === 'truefalse') continue;
        expect(c.options.filter((o) => normalize(o) === normalize(c.answer)), `${r.id} ${c.id}`).toHaveLength(1);
      }
    }
  });
});
