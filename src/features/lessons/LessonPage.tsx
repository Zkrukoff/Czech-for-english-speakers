import { unitPath, unitCheckPath } from '@/lib/paths';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { course, type Lesson } from '@/content';
import { PageHeader } from '@/components/PageHeader';
import { NotFound } from '@/components/NotFound';
import { CourseMarkdown } from '@/components/CourseMarkdown';
import { ReviewStatusBadge } from '@/components/ReviewStatusBadge';
import { completeLesson, markLessonStep } from '@/db/progress';
import { ensureVocabCards } from '@/db/srs';
import { reviewableVocab } from '@/lib/srs/reviewItems';
import { ExerciseRunner, type ExerciseOutcome } from '@/features/exercises/ExerciseRunner';
import { VocabList } from './VocabList';
import { DialogueView } from './DialogueView';
import { PracticeSummary } from './PracticeSummary';
import { useLessonPractice } from './useLessonPractice';
import { useLessonAnswerHandler } from './useLessonAnswerHandler';
import { IconArrowLeft, IconArrowRight, IconBook, IconHacek } from '@/components/icons';
import { LineBadge } from '@/components/ui';
import { LessonContext } from '@/features/lens/LessonContext';
import { hasLens as hasLensMarkup } from '@/lib/lens';
import { FlashcardSet } from '@/features/flashcards/FlashcardSet';
import { gatedLessons, useGate } from '@/db/flashcards';
import { lessonSetId } from '@/lib/lessonGate';
import { toWord } from '@/lib/flashcards/build';
import { IconLock } from '@/components/icons';

const STEPS = [
  { id: 'explanation', label: 'Grammar' },
  { id: 'vocab', label: 'Vocabulary' },
  { id: 'dialogue', label: 'Dialogue' },
  { id: 'practice', label: 'Practice' },
  { id: 'flashcards', label: 'Flashcards' },
] as const;
type Step = (typeof STEPS)[number]['id'];

export function LessonPage() {
  const { lessonId = '' } = useParams();
  const lesson = course.lessonsById.get(lessonId);
  if (!lesson) return <NotFound what="lesson" />;
  return (
    <LessonContext.Provider value={lesson.id}>
      <LessonView key={lesson.id} lesson={lesson} />
    </LessonContext.Provider>
  );
}

function LessonView({ lesson }: { lesson: Lesson }) {
  const unit = course.unitsById.get(lesson.unitId)!;
  // The step lives in the URL (?step=flashcards), so links can open a step directly.
  const [params, setParams] = useSearchParams();
  const fromUrl = params.get('step');
  const step: Step = STEPS.some((s) => s.id === fromUrl) ? (fromUrl as Step) : 'explanation';
  const setStep = (s: Step) => setParams(s === 'explanation' ? {} : { step: s }, { replace: true });
  const gate = useGate();
  const setId = lessonSetId(lesson.id);
  const following = gatedLessons[gatedLessons.findIndex((l) => l.id === lesson.id) + 1];
  // Was the next lesson locked when this page opened? (It opens the moment the set is passed.)
  const nextWasLocked = useRef<boolean | null>(null);
  if (nextWasLocked.current === null && gate.state.gateFrom !== undefined && following) nextWasLocked.current = !gate.isOpen(following.id);
  const [outcomes, setOutcomes] = useState<ExerciseOutcome[] | null>(null);
  const [run, setRun] = useState(0);
  const onAnswer = useLessonAnswerHandler();
  // P4: a couple of items from earlier lessons, mixed in.
  const practice = useLessonPractice(lesson, run);
  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const nextLesson = unit.lessonList[lesson.number];

  const open = gate.isOpen(lesson.id);
  const words = useMemo(() => lesson.vocab.map(toWord), [lesson]);
  const pool = useMemo(() => unit.lessonList.flatMap((l) => (l.id === lesson.id ? [] : l.vocab.map(toWord))), [unit, lesson.id]);
  const afterSet = nextLesson ? { to: `/lessons/${nextLesson.id}`, label: `Next: ${nextLesson.title}` } : { to: unitCheckPath(unit.id), label: 'Unit check: what can you do now?' };

  useEffect(() => {
    window.scrollTo(0, 0);
    // Only once the gate has loaded: marking a step counts as starting the lesson, which keeps it open.
    if (step !== 'practice' && step !== 'flashcards' && open && gate.loaded) void markLessonStep(lesson.id, step);
  }, [step, lesson.id, open, gate.loaded]);

  const stop = course.stopByUnit.get(unit.id);
  const guideLinks = course.guideLinksByLesson.get(lesson.id) ?? [];
  const hasLens =
    lesson.dialogue.lines.some((l) => hasLensMarkup(l.cs)) || lesson.exercises.some((e) => course.lensKeysByExercise.has(e.id));

  const grammarLinks = [...lesson.grammarRefs, ...lesson.grammarPreview]
    .map((r) => course.grammarBySkill.get(r))
    .filter((p) => p !== undefined);

  if (!open) {
    const prev = gate.previous(lesson.id);
    return (
      <>
        <PageHeader eyebrow={`Lekce ${lesson.number} / ${unit.lessonList.length}`} title={lesson.title} />
        <section className="card max-w-2xl p-6 sm:p-8" aria-labelledby="locked-h">
          <p className="label-board flex items-center gap-2 text-ink-3"><IconLock size={16} /> <span lang="cs">Zatím zavřeno</span> · not open yet</p>
          <h2 id="locked-h" className="mt-2 font-display text-2xl font-extrabold">Pass the flashcards for “{prev?.title}” first</h2>
          <p className="mt-2 text-ink-2">
            Each lesson opens when you get every card of the lesson before it right. Wrong cards just come round again, so it's a few minutes, not a test you can fail.
          </p>
          <p className="mt-2 text-ink-2">Already know it? You can go straight to the flashcards without doing that lesson.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {prev && <Link to={`/lessons/${prev.id}?step=flashcards`} className="btn btn-primary">Flashcards: {prev.title} <IconArrowRight size={18} /></Link>}
            <Link to={unitPath(unit.id)} className="btn btn-secondary">Back to the station</Link>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <Link to={unitPath(unit.id)} className="inline-flex min-h-11 items-center gap-2 text-sm text-vltava hover:underline">
        <IconArrowLeft size={16} />
        {stop && <LineBadge line={stop.line} size={22} />}
        <span lang="cs">{stop?.stationInfo.name}</span>
        <span className="hidden sm:inline">· {unit.title}</span>
      </Link>
      <PageHeader eyebrow={`Lekce ${lesson.number} / ${unit.lessonList.length}`} title={lesson.title}>
        <div className="mt-3"><ReviewStatusBadge reviewed={lesson.nativeReviewed} /></div>
      </PageHeader>

      <nav aria-label="Lesson steps" className="mb-8 -mx-4 overflow-x-auto px-4">
        <ol className="flex min-w-max gap-2">
          {STEPS.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setStep(s.id)}
                aria-current={s.id === step ? 'step' : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-sm border-2 px-3 text-sm font-semibold ${
                  s.id === step ? 'border-ink bg-ink text-paper' : 'border-rule-strong bg-surface text-ink-2 hover:border-ink hover:text-ink'
                }`}
              >
                <span className="font-mono text-xs">{String(i + 1).padStart(2, '0')}</span>
                {s.label}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {hasLens && (step === 'dialogue' || step === 'practice') && (
        <p className="mb-5 flex items-start gap-2 rounded-sm border-l-4 border-vltava bg-vltava-tint px-3 py-2 text-sm text-ink">
          <IconHacek size={18} className="mt-0.5 shrink-0" />
          <span>Underlined endings are tappable: the case, why it's used, and the pattern it follows. The colour always comes with the case number.</span>
        </p>
      )}

      {step === 'explanation' && (
        <>
          <CourseMarkdown>{lesson.explanationMd}</CourseMarkdown>
          {grammarLinks.length > 0 && (
            <p className="mt-6 text-sm text-ink-2">
              More detail:{' '}
              {grammarLinks.map((p, i) => (
                <span key={p.id}>
                  {i > 0 && ', '}
                  <Link className="text-vltava underline" to={p.section === 'verbs' ? `/verbs/${p.id}` : `/grammar/${p.id}`}>{p.title}</Link>
                </span>
              ))}
            </p>
          )}
        </>
      )}
      {step === 'vocab' && <VocabList items={lesson.vocab} />}
      {step === 'dialogue' && <DialogueView dialogue={lesson.dialogue} lessonId={lesson.id} />}
      {step === 'practice' &&
        (outcomes ? (
          <PracticeSummary
            outcomes={outcomes}
            onAgain={() => { setOutcomes(null); setRun((r) => r + 1); }}
            decks={course.decks.filter((d) => d.units.includes(unit.id))}
            next={gate.passed(setId) ? afterSet : { to: `/lessons/${lesson.id}?step=flashcards`, label: nextLesson ? 'Next: flashcards (they open the next lesson)' : 'Next: the flashcards' }}
          />
        ) : (
          practice && <ExerciseRunner
            key={run}
            exercises={practice.exercises}
            fromBefore={practice.fromBefore}
            context="lesson"
            retryMissed
            finishSound="lesson-complete"
            typeLast={2}
            onAnswer={onAnswer}
            onFinish={async (o) => {
              await completeLesson(lesson.id);
              // The lesson's words join the review queue from now on.
              await ensureVocabCards(reviewableVocab(lesson.vocab).map((v) => v.id));
              setOutcomes(o);
            }}
          />
        ))}

      {step === 'flashcards' && (
        <>
          <p className="mb-5 max-w-2xl text-ink-2">
            {words.length} words from this lesson. Get every card right to finish: a miss goes to the back and comes round again.
            {following && nextWasLocked.current ? ' Finishing opens the next lesson.' : ''}
          </p>
          <FlashcardSet
            setId={setId}
            words={words}
            pool={pool}
            unlocks={following ? { to: `/lessons/${following.id}`, label: `Next: ${following.title}`, station: following.title, wasLocked: nextWasLocked.current === true } : undefined}
            done={afterSet}
          />
        </>
      )}

      {guideLinks.length > 0 && (step === 'explanation' || outcomes) && (
        <aside aria-labelledby="irl-heading" className="mt-10 border-t-2 border-ink pt-5">
          <h2 id="irl-heading" className="label-board text-ink-3">V reálu · where you'll use this</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {guideLinks.map((g) => (
              <li key={`${g.guideId}-${g.sectionId}`}>
                <Link to={`/guides/${g.guideId}?tab=${g.sectionId}`} className="chip min-h-11 hover:border-ink">
                  <IconBook size={16} /> {course.guidesById.get(g.guideId)?.title}: {g.title}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      )}

      {step !== 'practice' && step !== 'flashcards' && (
        <div className="mt-10 flex justify-between border-t border-rule pt-6">
          {stepIndex > 0 ? (
            <button type="button" onClick={() => setStep(STEPS[stepIndex - 1]!.id)} className="btn btn-quiet"><IconArrowLeft size={16} className="inline-block align-[-3px]" /> {STEPS[stepIndex - 1]!.label}</button>
          ) : <span />}
          <button type="button" onClick={() => setStep(STEPS[stepIndex + 1]!.id)} className="btn btn-primary">
            {STEPS[stepIndex + 1]!.label} <IconArrowRight size={16} className="inline-block align-[-3px]" />
          </button>
        </div>
      )}
    </>
  );
}
