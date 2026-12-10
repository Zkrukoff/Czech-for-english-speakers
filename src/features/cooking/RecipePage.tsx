import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { NotFound } from '@/components/NotFound';
import { ReviewStatusBadge } from '@/components/ReviewStatusBadge';
import { IconArrowLeft } from '@/components/icons';
import { FlashcardSet } from '@/features/flashcards/FlashcardSet';
import { recipes, recipesById, recipeSetId, recipeWords } from './recipes';
import { hours, LINE_TILE } from './CookingPage';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function RecipePage() {
  const { recipeId = '' } = useParams();
  const r = recipesById.get(recipeId);
  const words = useMemo(() => (r ? recipeWords(r) : []), [r]);
  const pool = useMemo(() => recipes.filter((x) => x.id !== recipeId).flatMap(recipeWords), [recipeId]);
  if (!r) return <NotFound what="recipe" />;
  const i = recipes.indexOf(r);
  const next = recipes[(i + 1) % recipes.length]!;

  return (
    <>
      <Link to="/cooking" className="inline-flex min-h-11 items-center gap-2 text-sm text-vltava hover:underline">
        <IconArrowLeft size={16} /> <span lang="cs">Vaříme česky</span> · all dishes
      </Link>
      <PageHeader eyebrow={`Recept ${i + 1} / ${recipes.length}`} title={<span lang="cs">{r.cs}</span>}>
        <p className="mt-1 font-display text-2xl font-bold text-ink-3">{r.en}</p>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">{r.intro}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className={`label-board rounded-sm border-2 border-ink px-2 py-1 ${LINE_TILE[r.line]}`}>{hours(r.minutes)}</span>
          <span className="label-board rounded-sm border-2 border-ink bg-surface px-2 py-1">{r.serves === 10 ? '1 loaf' : `${r.serves} people`}</span>
          <ReviewStatusBadge reviewed={r.nativeReviewed} />
        </div>
        <p className="mt-4 max-w-2xl text-ink-2"><span className="font-semibold text-ink">When:</span> {r.occasion}</p>
      </PageHeader>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
        <section aria-labelledby="ing-h" className="card p-5 lg:sticky lg:top-28">
          <h2 id="ing-h" className="label-board text-ink-3"><span lang="cs">Suroviny</span> · ingredients</h2>
          <ul className="mt-3 divide-y-2 divide-dashed divide-rule">
            {r.ingredients.map((g) => (
              <li key={g.cs + g.amount} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-2">
                <span>
                  <span lang="cs" className="font-semibold">{g.cs}</span>
                  <span className="block text-sm text-ink-2">{g.en}</span>
                </span>
                <span className="text-right font-mono text-sm tabular-nums text-ink-2">{g.amount}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-10">
          <section aria-labelledby="steps-h">
            <h2 id="steps-h" className="label-board text-ink-3"><span lang="cs">Postup</span> · method</h2>
            <p className="mt-1 text-sm text-ink-2">Each step starts with the Czech command, as a Czech recipe would say it to you.</p>
            <ol className="mt-4 space-y-4">
              {r.steps.map((s, k) => (
                <li key={k} className="flex gap-4">
                  <span aria-hidden className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[3px] border-ink font-mono font-bold ${LINE_TILE[r.line]}`}>{k + 1}</span>
                  <p className="pt-1.5 text-lg leading-snug">
                    <span lang="cs" className="mr-1 rounded-sm bg-line-b px-1.5 font-bold text-on-fill-dark">{cap(s.verb)}</span>
                    <span className="sr-only">(</span><span className="text-sm text-ink-3">{s.verbEn}</span><span className="sr-only">)</span>{' '}
                    {s.en}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="drink-h" className="board rounded-md border-2 border-ink p-5 sm:p-6">
            <h2 id="drink-h" className="label-board text-line-b"><span lang="cs">K tomu</span> · to drink with it</h2>
            <div className="mt-4 grid gap-6 sm:grid-cols-2">
              {[
                { label: 'The pairing', d: r.pairing.drink },
                { label: 'Or, without alcohol', d: r.pairing.alt },
              ].map(({ label, d }) => (
                <div key={label}>
                  <p className="text-sm text-on-fill-light/80">{label}</p>
                  <p lang="cs" className="mt-1 font-display text-2xl font-extrabold text-line-b">{d.cs}</p>
                  <p className="font-semibold text-on-fill-light">{d.en}</p>
                  <p className="mt-2 text-on-fill-light/90"><span className="font-semibold">Why:</span> {d.why}</p>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="fc-h">
            <h2 id="fc-h" className="label-board text-ink-3"><span lang="cs">Slovíčka z kuchyně</span> · kitchen words</h2>
            <p className="mb-4 mt-1 text-sm text-ink-2">The ingredients and commands from this dish. Get every card right to finish; a miss comes round again.</p>
            <FlashcardSet setId={recipeSetId(r.id)} words={words} pool={pool} done={{ to: `/cooking/${next.id}`, label: `Next dish: ${next.cs}` }} />
          </section>
        </div>
      </div>
    </>
  );
}
