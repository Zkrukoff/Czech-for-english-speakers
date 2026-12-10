import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { IconArrowRight, IconSpeaker } from '@/components/icons';
import { useSettings } from '@/db/settings';
import { recordSetPassed } from '@/db/flashcards';
import { speech } from '@/lib/audio/speech';
import { useHasCzechVoice } from '@/lib/audio/useCzechVoice';
import { buildSet, type Flashcard, type Word } from '@/lib/flashcards/build';
import { sound } from '@/lib/sound/sound';
import { normalize } from '@/lib/answers/check';
import { UnlockTrain } from './UnlockTrain';

interface Props {
  setId: string;
  words: Word[];
  /** Extra words for wrong options when the set's own are few. */
  pool?: Word[];
  /** What passing opens (the next lesson), for the train and the button. */
  unlocks?: { to: string; label: string; station?: string; wasLocked: boolean };
  /** Where to go after the set when it unlocks nothing. */
  done?: { to: string; label: string };
}

type Verdict = { right: boolean; answer?: string } | null;

/**
 * A flashcard set that must be finished at 100%: a wrong card goes to the back
 * of the deck and comes round again until it's right (PLAN §14.6).
 */
export function FlashcardSet({ setId, words, pool = [], unlocks, done }: Props) {
  const hasVoice = useHasCzechVoice();
  const deck0 = useMemo(() => buildSet(setId, words, pool, { listen: hasVoice }), [setId, words, pool, hasVoice]);
  const [queue, setQueue] = useState<Flashcard[]>(deck0);
  const [pos, setPos] = useState(0);
  const [verdict, setVerdict] = useState<Verdict>(null);
  const [rightIds, setRightIds] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState(0);
  /** Misses, including wrong pairs in the match card (which corrects itself). Read at the end. */
  const wrongRef = useRef(0);
  const [finished, setFinished] = useState(false);
  const [run, setRun] = useState(0);
  const next = useRef<HTMLButtonElement>(null);
  const started = useRef(false);
  const finishing = useRef(false);
  const lastRun = useRef(run);

  // Start over on "go through again". A deck change (the Czech voice turned up
  // late, adding listening cards) only applies if nothing has been answered yet.
  useEffect(() => {
    if (started.current && lastRun.current === run) return;
    lastRun.current = run;
    started.current = false;
    finishing.current = false;
    setQueue(deck0);
    setPos(0);
    setVerdict(null);
    setRightIds(new Set());
    setWrong(0);
    wrongRef.current = 0;
    setFinished(false);
  }, [deck0, run]);

  const card = queue[pos];
  const total = deck0.length;

  function answer(right: boolean, shown?: string) {
    if (verdict || !card) return;
    started.current = true;
    setVerdict({ right, answer: shown });
    sound.play(right ? 'right' : 'wrong');
    if (right) {
      setRightIds((s) => new Set(s).add(card.id));
      // A right card moves on by itself; a wrong one waits so the answer can be read.
      window.setTimeout(advance, 700);
    } else {
      setWrong((w) => w + 1);
      wrongRef.current++;
      setQueue((q) => [...q, card]); // Back of the deck.
      requestAnimationFrame(() => next.current?.focus());
    }
  }

  // Called from the render that showed the verdict: for a wrong card that
  // render already has the card re-queued at the back.
  function advance() {
    setVerdict(null);
    if (pos + 1 >= queue.length) {
      void finish();
      return;
    }
    sound.play('flip');
    setPos(pos + 1);
  }

  async function finish() {
    if (finishing.current) return;
    finishing.current = true;
    setFinished(true);
    setWrong(wrongRef.current);
    await recordSetPassed(setId, total, wrongRef.current);
    sound.play(unlocks?.wasLocked ? 'unlock' : 'set-complete');
  }

  if (total === 0) return null;

  if (finished) {
    return (
      <section aria-labelledby="fc-done" className="card p-6 sm:p-8">
        <p className="label-board text-ink-3" lang="cs">Hotovo · 100 %</p>
        <h2 id="fc-done" className="poster mt-2 text-3xl sm:text-4xl">All {total} cards right</h2>
        <p className="mt-2 text-ink-2">{wrong === 0 ? 'First time through, no misses.' : `${wrong} ${wrong === 1 ? 'card' : 'cards'} came round again before you got ${wrong === 1 ? 'it' : 'them'}. That's how they stick.`}</p>
        {unlocks?.wasLocked && <UnlockTrain station={unlocks.station ?? unlocks.label} />}
        <div className="mt-6 flex flex-wrap gap-3">
          {unlocks ? (
            <Link to={unlocks.to} className="btn btn-primary">{unlocks.label} <IconArrowRight size={18} /></Link>
          ) : done ? (
            <Link to={done.to} className="btn btn-primary">{done.label} <IconArrowRight size={18} /></Link>
          ) : null}
          <button type="button" onClick={() => setRun((r) => r + 1)} className="btn btn-secondary">Go through again</button>
        </div>
      </section>
    );
  }
  if (!card) return null;

  return (
    <section aria-label="Flashcards" className="space-y-5">
      <div className="flex items-center gap-4">
        <span className="label-board shrink-0 text-ink-3" aria-live="polite">
          {rightIds.size} / {total} <span lang="cs">správně</span>
        </span>
        <span className="relative h-3 flex-1 overflow-hidden rounded-full border-2 border-ink bg-surface" aria-hidden>
          <span className="absolute inset-y-0 left-0 bg-line-a transition-[width] duration-300" style={{ width: `${(rightIds.size / total) * 100}%` }} />
        </span>
      </div>

      <div key={`${card.id}-${pos}`} className="card animate-flip-in p-5 sm:p-7">
        {card.kind === 'match' ? (
          <MatchCard card={card} onDone={(mistakes) => { wrongRef.current += mistakes; answer(true); }} />
        ) : card.kind === 'truefalse' ? (
          <SwipeCard card={card} verdict={verdict} onAnswer={(yes) => answer(yes === card.isTrue)} />
        ) : (
          <ChoiceCard card={card} verdict={verdict} onPick={(o) => answer(normalize(o) === normalize(card.answer), o)} />
        )}
      </div>

      {verdict && (
        <div role="status" className={`flex flex-wrap items-center justify-between gap-3 rounded-md border-2 border-ink px-4 py-3 ${verdict.right ? 'bg-line-a text-on-fill-light' : 'bg-paper-2'}`}>
          <p className="font-semibold">
            {verdict.right ? (
              <span lang="cs">Správně!</span>
            ) : (
              <>
                <span lang="cs">Ještě jednou</span> · this card comes round again.{' '}
                {card.kind !== 'match' && (
                  <span className="font-normal">
                    <span lang="cs" className="font-semibold">{card.word.cs}</span> = {card.word.en}
                  </span>
                )}
              </>
            )}
          </p>
          {!verdict.right && (
            <button ref={next} type="button" onClick={advance} className="btn btn-primary">
              Next card
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function ListenOnce({ text }: { text: string }) {
  const s = useSettings();
  const [busy, setBusy] = useState(false);
  const play = async () => {
    setBusy(true);
    await speech.speak(text, { rate: s.speechRate, voiceURI: s.voiceURI });
    setBusy(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={play} disabled={busy} className="btn btn-secondary" data-sound="none">
        <IconSpeaker size={20} /> Poslechnout · Listen
      </button>
      <span className="label-board text-2xs text-ink-3">computer voice</span>
    </div>
  );
}

function ChoiceCard({ card, verdict, onPick }: { card: Extract<Flashcard, { options: string[] }>; verdict: Verdict; onPick: (o: string) => void }) {
  const czechOptions = card.kind !== 'meaning';
  return (
    <>
      <p className="label-board text-ink-3">
        {card.kind === 'meaning' ? 'What does it mean?' : card.kind === 'reverse' ? 'How do you say it in Czech?' : 'Which word do you hear?'}
      </p>
      <div className="mt-3 mb-5">
        {card.kind === 'meaning' && <p lang="cs" className="poster text-4xl sm:text-5xl [overflow-wrap:anywhere]">{card.word.cs}</p>}
        {card.kind === 'reverse' && <p className="font-display text-3xl font-extrabold sm:text-4xl">{card.word.en}</p>}
        {card.kind === 'listen' && <ListenOnce text={card.word.cs} />}
      </div>
      <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Choose one">
        {card.options.map((o) => {
          const isRight = verdict && normalize(o) === normalize(card.answer);
          const isChosen = verdict && verdict.answer === o;
          return (
            <button
              key={o}
              type="button"
              lang={czechOptions ? 'cs' : 'en'}
              disabled={!!verdict}
              onClick={() => onPick(o)}
              className={`min-h-12 rounded-md border-2 px-4 py-3 text-left text-lg transition-transform active:translate-y-0.5 ${
                isRight ? 'border-ink bg-line-b font-semibold text-on-fill-dark' : isChosen ? 'animate-shake border-ink bg-surface line-through decoration-2' : 'border-rule-strong bg-surface hover:border-ink'
              }`}
            >
              {o}
              {isRight && <span className="sr-only"> (right answer)</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Yes/no card. Swipe right for "yes", left for "no"; the buttons and ←/→ do the same. */
function SwipeCard({ card, verdict, onAnswer }: { card: Extract<Flashcard, { kind: 'truefalse' }>; verdict: Verdict; onAnswer: (yes: boolean) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; id: number } | null>(null);
  const [dx, setDx] = useState(0);

  useEffect(() => {
    if (verdict) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as Element)?.closest?.('input, textarea, select')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); onAnswer(true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); onAnswer(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [verdict, onAnswer]);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (verdict) return;
    start.current = { x: e.clientX, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current) setDx(e.clientX - start.current.x);
  };
  const up = () => {
    if (!start.current) return;
    start.current = null;
    const w = el.current?.offsetWidth ?? 300;
    if (Math.abs(dx) > Math.min(90, w * 0.25)) onAnswer(dx > 0);
    setDx(0);
  };
  const lean = Math.max(-1, Math.min(1, dx / 120));

  return (
    <>
      <p className="label-board text-ink-3">Does it mean this? Swipe right for yes, left for no.</p>
      <div
        ref={el}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="relative mt-4 touch-pan-y select-none rounded-md border-2 border-ink bg-paper px-5 py-8 text-center shadow-offset-sm"
        style={{ transform: dx ? `translateX(${dx}px) rotate(${lean * 6}deg)` : undefined, transition: dx ? 'none' : 'transform 200ms' }}
      >
        <p lang="cs" className="poster text-4xl sm:text-5xl [overflow-wrap:anywhere]">{card.word.cs}</p>
        <p className="mt-3 text-sm text-ink-3">means</p>
        <p className="mt-1 font-display text-2xl font-extrabold">{card.shown}</p>
        {lean !== 0 && (
          <span aria-hidden className={`label-board absolute top-3 ${lean > 0 ? 'right-3 text-line-a' : 'left-3 text-line-c'}`} style={{ opacity: Math.abs(lean) }}>
            {lean > 0 ? 'Ano ✓' : 'Ne ✕'}
          </span>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" disabled={!!verdict} onClick={() => onAnswer(false)} className="btn btn-secondary min-h-14 text-base">
          ← <span lang="cs">Ne</span> · no
        </button>
        <button type="button" disabled={!!verdict} onClick={() => onAnswer(true)} className="btn btn-primary min-h-14 text-base">
          <span lang="cs">Ano</span> · yes →
        </button>
      </div>
    </>
  );
}

/** Pair each Czech word with its meaning: pick one, then its partner. A wrong pair shakes and you try again. */
function MatchCard({ card, onDone }: { card: Extract<Flashcard, { kind: 'match' }>; onDone: (mistakes: number) => void }) {
  const [left] = useState(() => card.pairs);
  const [right] = useState(() => [...card.pairs].sort((a, b) => a.en.localeCompare(b.en)));
  const [picked, setPicked] = useState<{ side: 'cs' | 'en'; id: string } | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [miss, setMiss] = useState<string | null>(null);
  const mistakes = useRef(0);

  function pick(side: 'cs' | 'en', id: string) {
    if (matched.has(id)) return;
    if (!picked || picked.side === side) {
      setPicked({ side, id });
      return;
    }
    if (picked.id === id) {
      const m = new Set(matched).add(id);
      setMatched(m);
      setPicked(null);
      sound.play('flip');
      if (m.size === card.pairs.length) window.setTimeout(() => onDone(mistakes.current), 250);
    } else {
      mistakes.current++;
      setMiss(id);
      setPicked(null);
      window.setTimeout(() => setMiss(null), 350);
    }
  }

  const btn = (side: 'cs' | 'en', w: Word) => {
    const isPicked = picked?.side === side && picked.id === w.id;
    const isDone = matched.has(w.id);
    return (
      <button
        key={w.id}
        type="button"
        lang={side}
        aria-pressed={isPicked}
        disabled={isDone}
        onClick={() => pick(side, w.id)}
        className={`min-h-12 w-full rounded-md border-2 px-3 py-2 text-left ${side === 'cs' ? 'text-lg font-semibold' : ''} ${
          isDone ? 'border-rule bg-paper-2 text-ink-3 line-through decoration-line-a decoration-2' : isPicked ? 'border-ink bg-line-b text-on-fill-dark shadow-offset-sm' : miss === w.id ? 'animate-shake border-line-c bg-surface' : 'border-rule-strong bg-surface hover:border-ink'
        }`}
      >
        {side === 'cs' ? w.cs : w.en}
        {isDone && <span className="sr-only"> (matched)</span>}
      </button>
    );
  };

  return (
    <>
      <p className="label-board text-ink-3">Match the pairs: pick a word, then its meaning.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="space-y-2" role="group" aria-label="Czech">{left.map((w) => btn('cs', w))}</div>
        <div className="space-y-2" role="group" aria-label="English">{right.map((w) => btn('en', w))}</div>
      </div>
      <p className="sr-only" aria-live="polite">{matched.size} of {card.pairs.length} matched</p>
    </>
  );
}
