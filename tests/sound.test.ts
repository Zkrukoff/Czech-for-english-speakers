import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createSoundEngine, DEFAULT_SOUND_PREFS, installSound, prefsFromSettings, SOUND_EVENTS, type AudioContextLike, type SoundManifest } from '@/lib/sound/sound';

const dir = join(__dirname, '..', 'public', 'sounds');
const manifest = JSON.parse(readFileSync(join(dir, 'sounds.json'), 'utf8')) as SoundManifest;

function fakeEngine() {
  const started: number[] = [];
  let made = 0;
  const ctx: AudioContextLike = {
    state: 'suspended',
    currentTime: 0,
    destination: {},
    resume: async () => {},
    decodeAudioData: async () => ({}),
    createBufferSource: () => ({ buffer: null, connect: () => {}, start: () => void started.push(1) }),
    createGain: () => ({ gain: { value: 1 }, connect: () => {} }),
  };
  const engine = createSoundEngine({
    createContext: () => { made++; return ctx; },
    loadManifest: async () => manifest,
    loadFile: async () => new ArrayBuffer(8),
  });
  return { engine, started, made: () => made };
}

describe('sound bank', () => {
  it('maps every event to a file that exists', () => {
    for (const e of SOUND_EVENTS) {
      const entry = manifest.events[e];
      expect(entry, e).toBeDefined();
      expect(existsSync(join(dir, entry!.file)), entry!.file).toBe(true);
      expect(['click', 'feedback']).toContain(entry!.kind);
    }
  });

  it('only the plain click is a "click" sound', () => {
    expect(Object.entries(manifest.events).filter(([, v]) => v?.kind === 'click').map(([k]) => k)).toEqual(['click']);
  });
});

describe('sound engine', () => {
  it('makes no audio context and plays nothing before a gesture unlocks it', () => {
    const { engine, started, made } = fakeEngine();
    expect(engine.play('right')).toBe(false);
    expect(made()).toBe(0);
    expect(started).toHaveLength(0);
  });

  it('plays feedback after unlock; clicks only when click sounds are on', async () => {
    const { engine, started } = fakeEngine();
    await engine.unlock();
    expect(engine.play('right')).toBe(true);
    expect(engine.play('click')).toBe(false);
    engine.setPrefs({ clickSounds: true });
    expect(engine.play('click')).toBe(true);
    expect(started).toHaveLength(2);
  });

  it('is silent when muted or at zero volume', async () => {
    const { engine } = fakeEngine();
    await engine.unlock();
    engine.setPrefs({ muted: true });
    expect(engine.play('lesson-complete')).toBe(false);
    engine.setPrefs({ muted: false, volume: 0 });
    expect(engine.play('lesson-complete')).toBe(false);
  });

  it('unlocks on the first pointerdown or keydown, not on load', async () => {
    const { engine, made } = fakeEngine();
    const target = new EventTarget() as unknown as Window;
    const off = installSound(engine, target);
    expect(made()).toBe(0);
    target.dispatchEvent(new Event('keydown'));
    expect(made()).toBe(1);
    off();
  });

  it('defaults: feedback sounds on, clicks off; settings override', () => {
    expect(prefsFromSettings({})).toEqual(DEFAULT_SOUND_PREFS);
    expect(DEFAULT_SOUND_PREFS).toMatchObject({ muted: false, clickSounds: false });
    expect(prefsFromSettings({ soundMuted: true, soundVolume: 0.2, clickSounds: true })).toEqual({ muted: true, volume: 0.2, clickSounds: true });
  });
});
