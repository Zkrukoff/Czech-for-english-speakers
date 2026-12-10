import { z } from 'zod';
import raw from '@content/cooking/recipes.json';
import type { Word } from '@/lib/flashcards/build';

/**
 * Vaříme česky (round 6): traditional dishes with the Czech for cooking.
 * Bundled only with the cooking pages (excluded from the main content glob).
 */
const Text = z.object({ cs: z.string().min(1), en: z.string().min(1), why: z.string().min(1) });

export const RecipeSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  cs: z.string().min(1),
  en: z.string().min(1),
  line: z.enum(['A', 'B', 'C']),
  occasion: z.string().min(1),
  serves: z.number().int().positive(),
  minutes: z.number().int().positive(),
  intro: z.string().min(1),
  ingredients: z.array(z.object({ cs: z.string().min(1), en: z.string().min(1), amount: z.string().min(1) })).min(3),
  /** Each step starts with a Czech imperative (verb), glossed in English (verbEn). */
  steps: z.array(z.object({ verb: z.string().min(1), verbEn: z.string().min(1), en: z.string().min(1) })).min(3),
  /** Every alcoholic drink has a non-alcoholic alternative, and each says why. */
  pairing: z.object({ drink: Text, alt: Text }),
  nativeReviewed: z.boolean(),
});
export type Recipe = z.infer<typeof RecipeSchema>;

export const recipes: Recipe[] = z.object({ recipes: z.array(RecipeSchema).min(1) }).parse(raw).recipes;
export const recipesById = new Map(recipes.map((r) => [r.id, r]));

const slug = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** A recipe's flashcard words: its ingredients and the verbs in its steps. */
export function recipeWords(r: Recipe): Word[] {
  const seen = new Set<string>();
  const out: Word[] = [];
  const add = (cs: string, en: string, pos: string) => {
    if (seen.has(cs)) return;
    seen.add(cs);
    out.push({ id: `${r.id}:${slug(cs)}`, cs, en: en.replace(/\s*\(.*?\)|,.*$/g, ''), pos });
  };
  for (const i of r.ingredients) add(i.cs, i.en, 'noun');
  for (const s of r.steps) add(s.verb, `${s.verbEn}!`, 'verb');
  return out;
}

export const recipeSetId = (id: string) => `recipe:${id}`;
