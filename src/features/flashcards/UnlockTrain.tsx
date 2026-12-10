import { useLayoutEffect, useRef, useState } from 'react';

/**
 * The reward when a set opens the next lesson: a train runs along the line to
 * the next station, which lights up. Under reduced motion it simply shows the
 * end state (the global reduced-motion rule ends every animation at once).
 */
export function UnlockTrain({ station }: { station: string }) {
  const track = useRef<HTMLSpanElement>(null);
  const [dist, setDist] = useState<number | null>(null);
  // How far the train runs: the track's width less the train and the end station.
  useLayoutEffect(() => {
    const w = track.current?.clientWidth ?? 0;
    setDist(Math.max(0, w - 88 - 44));
  }, []);
  return (
    <div className="mt-6 rounded-md border-2 border-ink bg-board p-4 text-on-fill-light sm:p-5">
      <p className="label-board text-line-b" lang="cs">Otevřeno · next stop open</p>
      <div className="relative mt-4 h-14" aria-hidden>
        {/* The line. */}
        <span className="absolute inset-x-3 top-1/2 h-2 -translate-y-1/2 rounded-full bg-line-a" />
        {/* This station, done. */}
        <span className="absolute left-0 top-1/2 h-7 w-7 -translate-y-1/2 rounded-full border-[3px] border-paper bg-ink" />
        {/* The next station, lighting up when the train arrives. */}
        <span className="absolute right-0 top-1/2 h-9 w-9 -translate-y-1/2 animate-light-up rounded-full border-[3px] border-paper bg-board" />
        {/* The train: three carriages, metro-style. */}
        <span ref={track} className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-2">
          <span className={`flex w-[5.5rem] gap-0.5 ${dist === null ? 'invisible' : 'animate-train'}`} style={{ ['--train-to' as string]: `${dist ?? 0}px` }}>
            {[0, 1, 2].map((i) => (
              <span key={i} className={`h-5 flex-1 border-2 border-ink bg-paper ${i === 0 ? 'rounded-l-md' : i === 2 ? 'rounded-r-[10px]' : ''}`}>
                <span className="mx-auto mt-0.5 block h-1.5 w-3 rounded-sm bg-board" />
              </span>
            ))}
          </span>
        </span>
      </div>
      <p className="mt-3 font-display text-xl font-extrabold" lang="cs">{station}</p>
    </div>
  );
}
