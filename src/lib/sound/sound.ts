/**
 * Sound effects (round 6). A small Web Audio bank driven by public/sounds/sounds.json,
 * so sounds are swapped by replacing a file and editing that manifest, without code.
 *
 * Nothing is created, fetched or played before the learner's first tap or key
 * press: the AudioContext is made inside that gesture (browsers require it), and
 * play() before then does nothing. Two switches: "feedback" sounds (right, wrong,
 * flip, completions) play unless muted; "click" sounds also need clickSounds on.
 */

export type SoundEvent = 'click' | 'right' | 'wrong' | 'flip' | 'set-complete' | 'lesson-complete' | 'unlock';
export const SOUND_EVENTS: SoundEvent[] = ['click', 'right', 'wrong', 'flip', 'set-complete', 'lesson-complete', 'unlock'];

export interface SoundEntry {
  file: string;
  kind: 'click' | 'feedback';
  /** Per-sound level, 0–1, multiplied by the learner's volume. */
  gain?: number;
  placeholder?: boolean;
}
export interface SoundManifest {
  events: Partial<Record<SoundEvent, SoundEntry>>;
}

export interface SoundPrefs {
  muted: boolean;
  /** 0–1. */
  volume: number;
  clickSounds: boolean;
}
export const DEFAULT_SOUND_PREFS: SoundPrefs = { muted: false, volume: 0.6, clickSounds: false };

/** The slice of AudioContext the engine uses (so tests can fake it). */
export interface AudioContextLike {
  state: string;
  currentTime: number;
  destination: unknown;
  resume(): Promise<void>;
  decodeAudioData(data: ArrayBuffer): Promise<unknown>;
  createBufferSource(): { buffer: unknown; connect(n: unknown): unknown; start(when?: number): void };
  createGain(): { gain: { value: number }; connect(n: unknown): unknown };
}

export interface SoundDeps {
  createContext: () => AudioContextLike | null;
  loadManifest: () => Promise<SoundManifest>;
  loadFile: (file: string) => Promise<ArrayBuffer>;
}

export function createSoundEngine(deps: SoundDeps) {
  let ctx: AudioContextLike | null = null;
  let manifest: SoundManifest | null = null;
  const buffers = new Map<SoundEvent, unknown>();
  let prefs: SoundPrefs = { ...DEFAULT_SOUND_PREFS };
  let loading: Promise<void> | null = null;

  /** Call from inside a user gesture. Safe to call many times. */
  function unlock(): Promise<void> {
    if (!ctx) {
      ctx = deps.createContext();
      if (!ctx) return Promise.resolve();
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    loading ??= (async () => {
      try {
        manifest = await deps.loadManifest();
        await Promise.all(
          Object.entries(manifest.events).map(async ([event, entry]) => {
            if (!entry) return;
            try {
              buffers.set(event as SoundEvent, await ctx!.decodeAudioData(await deps.loadFile(entry.file)));
            } catch {
              /* A missing or broken file just stays silent. */
            }
          }),
        );
      } catch {
        loading = null; // Try again on the next gesture (e.g. offline before the cache filled).
      }
    })();
    return loading;
  }

  function shouldPlay(event: SoundEvent): boolean {
    const entry = manifest?.events[event];
    if (!ctx || !entry || prefs.muted || prefs.volume <= 0) return false;
    if (entry.kind === 'click' && !prefs.clickSounds) return false;
    return buffers.has(event);
  }

  function play(event: SoundEvent): boolean {
    if (!shouldPlay(event)) return false;
    const entry = manifest!.events[event]!;
    const source = ctx!.createBufferSource();
    source.buffer = buffers.get(event);
    const gain = ctx!.createGain();
    gain.gain.value = Math.max(0, Math.min(1, prefs.volume * (entry.gain ?? 1)));
    source.connect(gain);
    gain.connect(ctx!.destination);
    source.start();
    return true;
  }

  return {
    unlock,
    play,
    setPrefs(p: Partial<SoundPrefs>) {
      prefs = { ...prefs, ...p };
    },
    get prefs() {
      return prefs;
    },
    get unlocked() {
      return ctx !== null;
    },
  };
}

export type SoundEngine = ReturnType<typeof createSoundEngine>;

const base = () => (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';

export const sound: SoundEngine = createSoundEngine({
  createContext: () => {
    const Ctor = typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
    return Ctor ? (new Ctor() as unknown as AudioContextLike) : null;
  },
  loadManifest: async () => (await fetch(`${base()}sounds/sounds.json`)).json() as Promise<SoundManifest>,
  loadFile: async (file) => {
    const r = await fetch(`${base()}sounds/${file}`);
    if (!r.ok) throw new Error(`${file}: ${r.status}`);
    return r.arrayBuffer();
  },
});

/** Elements whose activation makes a click sound (when click sounds are on). */
const CLICKABLE = 'button, a[href], [role="button"], [role="radio"], [role="tab"], summary, input[type="checkbox"], input[type="radio"]';

/**
 * Wires the engine to the page: the first pointerdown or keydown unlocks audio,
 * and clicks on buttons and links make the click sound. Opt an element out with
 * data-sound="none". Returns a cleanup function.
 */
export function installSound(engine: SoundEngine = sound, target: Window = window): () => void {
  const onGesture = () => void engine.unlock();
  const onClick = (e: Event) => {
    const el = (e.target as Element | null)?.closest?.(CLICKABLE);
    if (!el || el.closest('[data-sound="none"]') || (el as HTMLButtonElement).disabled) return;
    engine.play('click');
  };
  target.addEventListener('pointerdown', onGesture, true);
  target.addEventListener('keydown', onGesture, true);
  target.addEventListener('click', onClick, true);
  return () => {
    target.removeEventListener('pointerdown', onGesture, true);
    target.removeEventListener('keydown', onGesture, true);
    target.removeEventListener('click', onClick, true);
  };
}

/** Learner settings → engine prefs (undefined fields fall back to the defaults). */
export function prefsFromSettings(s: { soundMuted?: boolean; soundVolume?: number; clickSounds?: boolean }): SoundPrefs {
  return {
    muted: s.soundMuted ?? DEFAULT_SOUND_PREFS.muted,
    volume: s.soundVolume ?? DEFAULT_SOUND_PREFS.volume,
    clickSounds: s.clickSounds ?? DEFAULT_SOUND_PREFS.clickSounds,
  };
}
