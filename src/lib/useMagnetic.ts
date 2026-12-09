import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';

/**
 * "Magnetic" metro stops (round 6): a stop's dot leans a few pixels towards the
 * mouse pointer while it hovers nearby, and springs back when it leaves.
 *
 * Only for a precise pointer that can hover (a mouse or trackpad), never for
 * touch, and off when the device asks for reduced motion. Only the dot moves:
 * the label, the link's hit area and the keyboard focus ring stay put.
 */
export interface MagnetOptions {
  /** How much of the pointer's offset the dot follows (0–1). */
  strength?: number;
  /** Most the dot ever moves, in px. */
  max?: number;
  /** Beyond this distance from the dot's centre there is no pull, in px. */
  radius?: number;
}

export function magnetOffset(dx: number, dy: number, { strength = 0.3, max = 6, radius = 60 }: MagnetOptions = {}): [number, number] {
  const d = Math.hypot(dx, dy);
  if (d === 0 || d > radius) return [0, 0];
  // Strongest close in, fading to nothing at the edge of the radius.
  const pull = Math.min(max, d * strength * (1 - d / radius) * 2);
  return [(dx / d) * pull, (dy / d) * pull];
}

const QUERY = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

function enabled(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.(QUERY).matches;
}

/**
 * One hook for a whole list of stops. Spread the returned handlers on the list;
 * mark each stop's hover area with `data-magnet-zone` and the dot inside it with
 * `data-magnet`. Uses the CSS `translate` property, so it combines with
 * Tailwind's scale on hover. No re-renders.
 */
export function useMagnetic(options?: MagnetOptions) {
  const on = useRef(false);
  const active = useRef<HTMLElement | null>(null);
  useEffect(() => {
    on.current = enabled();
    const mq = window.matchMedia?.(QUERY);
    if (!mq) return;
    const update = () => {
      on.current = mq.matches;
      if (!mq.matches) release();
    };
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  function release() {
    if (active.current) active.current.style.translate = '';
    active.current = null;
  }

  const onPointerMove = useCallback(
    (e: ReactPointerEvent) => {
      if (!on.current || e.pointerType !== 'mouse') return;
      const zone = (e.target as Element).closest?.('[data-magnet-zone]');
      const dot = (zone?.querySelector('[data-magnet]') ?? null) as HTMLElement | null;
      if (dot !== active.current) release();
      if (!dot) return;
      active.current = dot;
      const r = dot.getBoundingClientRect();
      // Measure from the dot's resting place: take back the offset already applied.
      const [px = 0, py = 0] = (dot.style.translate || '0px 0px').split(' ').map((v) => parseFloat(v) || 0);
      const [x, y] = magnetOffset(e.clientX - (r.left + r.width / 2 - px), e.clientY - (r.top + r.height / 2 - py), options);
      dot.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    },
    [options],
  );

  const onPointerLeave = useCallback(() => release(), []);

  return { onPointerMove, onPointerLeave };
}
