import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { lensPlain } from '@/lib/lens';
import { seedOf, shuffle } from '@/lib/exercises/tiles';

interface Props {
  tiles: string[];
  disabled: boolean;
  onChange: (sentence: string) => void;
  /** Seeds the tile order (so it isn't the answer, and is stable per exercise). */
  seed?: string;
  lang?: 'cs' | 'en';
}

/**
 * Word tiles: tap a word to add it, tap a placed word to take it back. Placed
 * words can be dragged into a new order, or moved with the arrow keys
 * (Delete or Backspace takes one back), so nothing needs a mouse.
 */
export function BuildSentenceInput({ tiles, disabled, onChange, seed, lang = 'cs' }: Props) {
  const [pool] = useState(() => {
    const items = tiles.map((t, i) => ({ t: lensPlain(t), i }));
    return seed ? shuffle(items, seedOf(seed)) : items.sort((a, b) => ((a.i * 7919) % 13) - ((b.i * 7919) % 13));
  });
  const [placed, setPlaced] = useState<number[]>([]);
  const [status, setStatus] = useState('');
  const chips = useRef(new Map<number, HTMLButtonElement>());
  const drag = useRef<{ i: number; x: number; y: number; moved: boolean } | null>(null);
  const text = (i: number) => pool.find((p) => p.i === i)!.t;

  const update = (next: number[], focus?: number) => {
    setPlaced(next);
    onChange(next.map(text).join(' '));
    if (focus !== undefined) requestAnimationFrame(() => chips.current.get(focus)?.focus());
  };

  const move = (i: number, by: number) => {
    const from = placed.indexOf(i);
    const to = Math.max(0, Math.min(placed.length - 1, from + by));
    if (from === to) return;
    const next = [...placed];
    next.splice(from, 1);
    next.splice(to, 0, i);
    update(next, i);
    setStatus(`${text(i)}: position ${to + 1} of ${next.length}`);
  };

  const onKey = (i: number) => (e: KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(i, -1); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(i, 1); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); update(placed.filter((x) => x !== i)); setStatus(`${text(i)} taken back`); }
  };

  // Pointer drag to reorder placed words. A press without movement is a tap (take back).
  const onDown = (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return;
    drag.current = { i, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    d.moved = true;
    const el = chips.current.get(d.i);
    if (el) { el.style.translate = `${dx}px ${dy}px`; el.style.zIndex = '2'; }
  };
  const onUp = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const el = chips.current.get(d.i);
    if (el) { el.style.translate = ''; el.style.zIndex = ''; }
    if (d.moved) {
      // Drop where the pointer is nearest a word's centre (works across wrapped rows).
      let best = placed.indexOf(d.i);
      let bestDist = Infinity;
      placed.forEach((j, k) => {
        const r = chips.current.get(j)?.getBoundingClientRect();
        if (!r) return;
        const dist = Math.hypot(e.clientX - (r.left + r.width / 2), (e.clientY - (r.top + r.height / 2)) * 2);
        if (dist < bestDist) { bestDist = dist; best = k; }
      });
      const next = placed.filter((x) => x !== d.i);
      next.splice(best, 0, d.i);
      update(next);
      setTimeout(() => { drag.current = null; }, 0); // Swallow the click that follows a drag.
    } else {
      drag.current = null;
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex min-h-14 flex-wrap items-center gap-2 rounded-md border-2 border-dashed border-rule-strong bg-surface p-2" role="group" aria-label="Your answer" lang={lang}>
        {placed.length === 0 && <span className="px-2 text-ink-3">Tap the words in order</span>}
        {placed.map((i, k) => (
          <button
            key={i}
            ref={(el) => { if (el) chips.current.set(i, el); else chips.current.delete(i); }}
            type="button"
            disabled={disabled}
            aria-label={`${text(i)}, word ${k + 1} of ${placed.length}`}
            aria-description="Arrow keys move it; Delete takes it back"
            onClick={() => { if (!drag.current?.moved) update(placed.filter((x) => x !== i)); }}
            onKeyDown={onKey(i)}
            onPointerDown={onDown(i)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="chip relative touch-none select-none text-base"
          >
            {text(i)}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" lang={lang}>
        {pool.map(({ t, i }) => (
          <button
            key={i}
            type="button"
            disabled={disabled || placed.includes(i)}
            onClick={() => update([...placed, i])}
            className="min-h-11 rounded-md border-2 border-ink bg-paper px-3 text-lg shadow-offset-sm transition-transform active:translate-y-0.5 disabled:border-rule disabled:text-ink-3 disabled:shadow-none"
          >
            {t}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{status}</p>
    </div>
  );
}
