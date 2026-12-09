"""Generates Pražák's PLACEHOLDER sound effects (round 6) into public/sounds/.

Original, procedurally made sounds: no samples, no licences involved. They are
stand-ins until the real sound set (after the "Farflung" reference) arrives.
To swap a sound, drop a new file into public/sounds/ and point its event at it
in public/sounds/sounds.json; this script is only for regenerating the
placeholders. Needs ffmpeg on the PATH. Run: python3 scripts/make-placeholder-sounds.py
"""
import math, os, random, struct, subprocess, tempfile, wave

RATE = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'sounds')
random.seed(7)  # Same output every time.


def env(t, attack, decay):
    """Fast attack, exponential decay."""
    return (t / attack if t < attack else math.exp(-(t - attack) / decay))


def tone(freq, dur, decay, harmonics=((1, 1.0), (2, .25), (3, .08)), attack=.004, glide=0.0):
    out = []
    for i in range(int(RATE * dur)):
        t = i / RATE
        f = freq * (1 + glide * math.exp(-t * 40))  # a quick downward pitch settle, like a struck object
        out.append(env(t, attack, decay) * sum(a * math.sin(2 * math.pi * f * h * t) for h, a in harmonics))
    return out


def noise(dur, decay, lowpass=.2, attack=.002, sweep=0.0):
    out, y = [], 0.0
    for i in range(int(RATE * dur)):
        t = i / RATE
        k = min(.95, lowpass + sweep * t / dur)  # one-pole filter; a sweep opens it up over time
        y += k * (random.uniform(-1, 1) - y)
        out.append(env(t, attack, decay) * y)
    return out


def mix(*parts):
    """parts: (start_seconds, samples, gain)."""
    n = max(int(s * RATE) + len(p) for s, p, _ in parts)
    buf = [0.0] * n
    for s, p, g in parts:
        o = int(s * RATE)
        for i, v in enumerate(p):
            buf[o + i] += v * g
    peak = max(1e-9, max(abs(v) for v in buf))
    return [v / peak * .8 for v in buf]


def save(name, samples):
    with tempfile.TemporaryDirectory() as d:
        wav = os.path.join(d, name + '.wav')
        with wave.open(wav, 'w') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
            w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v)) * 32767)) for v in samples))
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-ac', '1', '-b:a', '64k', os.path.join(OUT, name + '.mp3')], check=True)


NOTE = lambda n: 440 * 2 ** ((n - 69) / 12)  # MIDI note number → Hz
MARIMBA = ((1, 1.0), (4, .18), (10, .04))
BELL = ((1, 1.0), (2.76, .35), (5.4, .18), (8.9, .06))

os.makedirs(OUT, exist_ok=True)
# A short wooden tock: a pitched knock with a little noise for the contact.
save('click', mix((0, tone(1650, .06, .012, MARIMBA, glide=.15), 1), (0, noise(.02, .004, .5), .35)))
# Right: two bright marimba notes going up.
save('right', mix((0, tone(NOTE(88), .25, .09, MARIMBA), 1), (.07, tone(NOTE(93), .35, .12, MARIMBA), 1)))
# Not quite: two soft low notes going down. Gentle, never a buzzer.
save('wrong', mix((0, tone(NOTE(67), .22, .08, ((1, 1), (2, .1))), .9), (.09, tone(NOTE(64), .3, .1, ((1, 1), (2, .1))), .9)))
# Card flip: a short papery swish.
save('flip', mix((0, noise(.13, .045, .08, attack=.02, sweep=.5), 1)))
# Set complete: a rising marimba arpeggio.
save('set-complete', mix(*[(i * .085, tone(NOTE(n), .5, .16, MARIMBA), 1) for i, n in enumerate([72, 76, 79, 84])]))
# Lesson complete: an original four-note bell motif with a long tail.
save('lesson-complete', mix(*[(i * .16, tone(NOTE(n), 1.4, .45, BELL), .9) for i, n in enumerate([79, 76, 84, 91])]))
# Station unlocked: a train whoosh rising into a bell.
save('unlock', mix((0, noise(.7, .25, .04, attack=.25, sweep=.6), .7), (.45, tone(NOTE(84), 1.2, .4, BELL), 1)))
print('Wrote placeholder sounds to', os.path.abspath(OUT))
