import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { IconDone } from '@/components/icons';
import { usePassedSets } from '@/db/flashcards';
import { recipes, recipeSetId, type Recipe } from './recipes';

/** Tile colours by metro line. Green and red use their deep shades so small text stays readable. */
export const LINE_TILE: Record<Recipe['line'], string> = {
  A: 'bg-line-a-deep text-on-fill-light',
  B: 'bg-line-b text-on-fill-dark',
  C: 'bg-line-c-deep text-on-fill-light',
};

const hours = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
export { hours };

/** Vaříme česky: the dishes, as station tiles. */
export function CookingPage() {
  const passed = usePassedSets();
  return (
    <>
      <PageHeader
        title="Cooking"
        cs="Vaříme česky"
        subtitle="Eight dishes Czechs actually grow up on, with the Czech you need in a kitchen: every step starts with the verb, every dish comes with a drink and the reason for it, and each ends with a short set of flashcards."
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {recipes.map((r, i) => (
          <li key={r.id}>
            <Link
              to={`/cooking/${r.id}`}
              className={`card-link group relative flex h-full min-h-48 flex-col rounded-md border-2 border-ink p-5 shadow-offset ${LINE_TILE[r.line]}`}
            >
              <span className="label-board flex items-center justify-between gap-2 opacity-90">
                <span>{String(i + 1).padStart(2, '0')} · {hours(r.minutes)}</span>
                {passed?.has(recipeSetId(r.id)) && (
                  <span className="inline-flex items-center gap-1"><IconDone size={16} /> <span lang="cs">umím</span></span>
                )}
              </span>
              <span lang="cs" className="poster mt-4 text-3xl leading-[0.95] [overflow-wrap:anywhere]">{r.cs}</span>
              <span className="mt-2 font-semibold">{r.en}</span>
              <span className="mt-auto pt-4 text-sm opacity-90">{r.occasion}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 max-w-2xl text-sm text-ink-2">
        Recipes follow standard home versions and serve four (the vánočka makes one loaf). The Czech hasn't been checked by a native speaker yet. Cooking isn't part of the lesson gate: open any dish, any time.
      </p>
    </>
  );
}
