# Sound effects

Pražák's sound effects live in `public/sounds/`. `public/sounds/sounds.json` maps each event to a file.

| Event | When it plays | Switch |
|---|---|---|
| `click` | Any button or link | "Click on every button" (off by default) |
| `right`, `wrong` | After an answer is checked | "Sound effects on" |
| `flip` | Turning a flashcard | "Sound effects on" |
| `set-complete` | Finishing a practice or review set | "Sound effects on" |
| `lesson-complete` | Finishing a lesson | "Sound effects on" |
| `unlock` | A new station unlocks | "Sound effects on" |

The header speaker button mutes everything. Settings → Audio has the volume and the click switch. No sound is loaded or played before the first tap or key press.

## Swapping a sound

1. Put the new file in `public/sounds/` (MP3 is the safest across browsers).
2. In `sounds.json`, change that event's `file`, set `"placeholder": false`, and adjust `gain` (0–1) if it's too loud next to the others.
3. Keep sounds short: under 0.3 s for `click`, `right`, `wrong` and `flip`; under 2 s for the rest.
4. Only use sounds you made or have a licence for, and add the credit to `content/credits.json`.

To opt a button out of the click sound, give it `data-sound="none"`.

## Current set

All seven sounds are **placeholders**, made from scratch by `scripts/make-placeholder-sounds.py`. They contain no samples. They wait for the real set, after the "Farflung" click reference.
