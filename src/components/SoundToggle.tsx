import { useEffect } from 'react';
import { updateSettings, useSettings } from '@/db/settings';
import { prefsFromSettings, sound } from '@/lib/sound/sound';

/** Keeps the sound engine in step with the learner's settings. Mount once (AppShell). */
export function useSoundPrefs() {
  const s = useSettings();
  useEffect(() => {
    sound.setPrefs(prefsFromSettings(s));
  }, [s]);
}

/** The header's quick mute: a speaker that toggles every sound effect. */
export function SoundToggle({ className = 'inline-flex' }: { className?: string }) {
  const s = useSettings();
  const muted = s.soundMuted === true;
  return (
    <button
      type="button"
      aria-pressed={muted}
      aria-label="Mute sound effects"
      title={muted ? 'Sound effects are off' : 'Sound effects are on'}
      data-sound="none"
      onClick={() => void updateSettings({ soundMuted: !muted })}
      className={`h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-ink ${muted ? 'bg-paper-2 text-ink-3' : 'bg-line-b text-ink'} hover:shadow-offset-sm ${className}`}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
        {muted ? (
          <path d="M17 9l5 6M22 9l-5 6" />
        ) : (
          <>
            <path d="M16.5 8.5a5 5 0 0 1 0 7" />
            <path d="M19.5 5.5a9 9 0 0 1 0 13" />
          </>
        )}
      </svg>
    </button>
  );
}
