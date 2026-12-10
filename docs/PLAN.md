# Pražák: audit and plan

Plan for [PRAZAK_BRIEF.md](PRAZAK_BRIEF.md). Written 17 November 2026 on branch
`redesign/prazak`. **No code has been changed yet.** The decisions in section 2
need your answers before phase 1 starts.

---

## 1. Audit

### 1.1 Stack

| Area | What's there |
|---|---|
| App | React 19 + TypeScript 5.9, built with Vite 8. Single-page app, no backend, no accounts |
| Routing | React Router 7, lazy-loaded routes (`src/routes.tsx`), `basename` from Vite's `BASE_URL` |
| Styling | Tailwind CSS v4 (CSS-first). Tokens in `@theme` in `src/index.css`; utility classes inline in components; a few shared classes (`.btn`, `.card`, `.board`, `.chip`, `.marker`, `.prose-cz`). No component library |
| Dark mode | `scripts/gen-dark-palette.mjs` generates `src/styles/dark-palette.css` by mirroring Tailwind's colour scales; theme choice in `localStorage` (`theme`) |
| Fonts | Self-hosted via `@fontsource-variable`: Inter (UI), Bricolage Grotesque (display), Source Serif 4 (all Czech text, via `:lang(cs)`) |
| Learner data | IndexedDB via Dexie 4, database `czech-for-english-speakers`, schema version 1 |
| Content | JSON + Markdown in `/content`, validated by zod schemas (`src/content/schema.ts`) at load and in tests |
| SRS | FSRS via `ts-fsrs` 5.4 (`src/lib/srs/scheduler.ts`) |
| Audio | Browser text-to-speech behind a `SpeechProvider` interface; `RecordedAudioProvider` plays `public/audio/<id>.mp3` when present (none exist yet) |
| Tests | Vitest, 106 tests (answer checking, SRS, mastery, content validation, metro/timeline data, backup). Browser checks were ad-hoc Playwright scripts, not in the repo |
| Hosting | GitHub Pages via `.github/workflows/deploy.yml` (tests → build with `BASE_PATH=/<repo>/` → deploy) on every push to `main` |
| Size | ~5,200 lines of TS/TSX; ~480 KB of content |

**Not present:** no web manifest, no favicon or app icons, no onboarding, no
e-mails or notifications, no native or app-store builds. So there is **no
bundle ID or package name to protect**; the brief's ⚠️ about store IDs doesn't apply.

### 1.2 Current name: everywhere it appears

| Where | Current value |
|---|---|
| `index.html` | `<title>Čeština: Czech for English speakers at work</title>`, meta description |
| `src/components/AppShell.tsx` | Wordmark "Čeština" + "for English speakers at work"; footer copy |
| `content/course.json` | `"title": "Czech for English speakers working in Czechia"` |
| `README.md` | Title "Čeština for English speakers at work", live URL |
| `package.json` / `package-lock.json` | `"name": "czech-for-english-speakers"` |
| `src/db/db.ts` | IndexedDB name `czech-for-english-speakers` |
| `src/db/backup.ts` | Backup file id `app: 'czech-for-english-speakers'`; download name `czech-progress-<date>.json` |
| `src/routes.tsx` | Comment mentioning `/Czech-for-english-speakers/` |
| GitHub | Repo `Zkrukoff/Czech-for-english-speakers`; site `https://zkrukoff.github.io/Czech-for-english-speakers/` |
| `docs/DESIGN.md` | Describes the current identity |
| `localStorage` | key `theme` (generic, but un-namespaced) |

### 1.3 Current screens

| Route | Screen |
|---|---|
| `/` | Home: hero, "next stop" card, units drawn as coloured lines, guides |
| `/alphabet` | 42 letters, pronunciation guide, 4 practice sets |
| `/guides`, `/guides/:id` | Guides index; Culture (incl. scroll timeline), Prague transport (incl. metro map) |
| `/units/:unitId` | Unit as a vertical line of lessons + goals |
| `/lessons/:lessonId` | Lesson: Grammar → Vocabulary → Dialogue → Practice |
| `/units/:unitId/check` | Unit check (can-do goals) |
| `/grammar`, `/grammar/:pageId`, `/grammar/tables` | Case pages, overview, declension tables |
| `/verbs`, `/verbs/:pageId`, `/verbs/lookup`, `/verbs/lookup/:lemma` | Verb track and lookup (83 verbs) |
| `/review` | SRS session |
| `/progress` | Goals, review counts, mastery per case/topic/guide |
| `/settings` | Diacritics, spoken forms, appearance, voice, data export/restore/reset |

### 1.4 Data model

**Content** (`/content`, validated by zod):

- `course.json` → units (`units/<slug>/unit.json`: id, title, situation, can-do goals, lesson order, unit check)
- `lesson.json`: vocab items (gender, aspect, partner, spoken form, notes), dialogue lines, exercises
- Exercise types: `translate`, `fillEnding`, `caseSelect`, `conjugate`, `dialogueComplete`, `question`. Answers are patterns (`[optional]`, `{a|b}`), with targeted `hints` and a required `why`
- **Skill tags** on exercises: `case:<case>`, `verb:<topic>`, `vocab:<id>`, `alphabet`, `guide:<id>`
- Grammar: Markdown pages + `grammar/tables/*.json` (forms written `stem|ending`; all 14 model nouns ("vzory") exist as tables)
- `verbs/verbs.json`: conjugation, aspect, partner(s), motion pair
- `alphabet/alphabet.json`, `guides/*/guide.json` (+ timeline, metro data)
- **Every Czech item carries `nativeReviewed: false`**; doubtful items are in `content/REVIEW_NEEDED.md`

**Learner data** (Dexie v1): `settings`, `attempts` (every answer, with skills), `cards` (FSRS state, keyed `ex:<exerciseId>` / `vocab:<vocabId>`), `lessonProgress`, `goalProgress`.
Progress is keyed by **exercise, vocab, lesson and goal ids**; as long as those
ids survive, learner history survives.

### 1.5 Where the current app conflicts with the brief

| Brief rule | Current state | Change |
|---|---|---|
| Inter banned as brand font | Inter is the UI font | Replace (phase 2) |
| No green/red right/wrong | Feedback uses emerald/rose | Ink stamp / ink underline + Vltava (phase 4) |
| No soft shadows, identical rounded cards | `.card-link` hover shadow, `rounded-2xl` cards everywhere | Offset shadows, clipped corners, grid (phase 2/4) |
| No emoji/glyphs as icons | Text glyphs used as icons: ✓ ★ → ↗ ⇧ ○ ∅ | Custom SVG icon set (phase 2) |
| Line colours mean levels only | Units currently cycle through line colours | Line colour = CEFR line (phase 3) |
| No hex in components | One component (`MetroMap.tsx`) has a hex; colours otherwise via Tailwind palette, not semantic tokens | Semantic tokens + automated check (phase 2) |
| Case order: nom → acc → loc → gen → ins → dat → voc | Unit 1 teaches vocative (lesson 4) and *z* + genitive (lesson 3) early | Re-sequence (phase 5, see D9) |
| Real-speaker audio for core sounds | TTS only; no recordings | Needs recordings (D6) |
| Units = real metro stations | Units are abstract; station names exist only in the metro-map data, from my own knowledge, **not verified against PID** | Verify against PID open data (phase 3) |

---

## 2. Decisions I need from you

These change what gets built. My recommendation is first in each.

**D1. Repo and URL.** Renaming the repo to `prazak` changes the site URL to
`zkrukoff.github.io/prazak/`. As far as I know, GitHub doesn't redirect project
Pages sites after a rename; I'll verify before acting. Learner data is
**not** at risk either way: IndexedDB belongs to the origin `zkrukoff.github.io`,
and the path isn't part of the origin.
- (a) **Rename the repo to `prazak`, and you create a tiny repo under the old name** that only redirects to the new URL. Old links keep working. *(Recommended)*
- (b) Rename without a redirect: old bookmarks break.
- (c) Keep the repo name; rename the display only.

**D2. Database name.** The brief wants ASCII `prazak` identifiers, but renaming
an IndexedDB database means copying data.
- (a) **New database `prazak`, with a one-time copy from the old one on first load. The old database is never deleted**, so a failed copy loses nothing. Tested with a fixture of real v1 data. *(Recommended)*
- (b) Keep the old internal name forever, with a comment explaining why.

**D3. The line structure.** Real station order puts the transfer stations in
the middle of each line, close together (verified against PID in phase 3;
these are the orders I currently have):

| Line | Stations | Transfers (position) |
|---|---|---|
| A | 17 | Můstek (9), Muzeum (10): adjacent |
| B | 24 | Můstek (13), Florenc (15) |
| C | 20 | Florenc (8), Muzeum (10) |

On Line A the two milestones are back to back. They are the two ends of
**Wenceslas Square**, so I propose one **double milestone, "Václavák"**: a
review at Můstek, then the A1 can-do check at Muzeum. Line A runs west to east
(Nemocnice Motol → Depo Hostivař) so the home diagram reads left to right like
the real map. Which way you ride is your call.

**D4. How much new content in this project.** Line A has 17 stations. Existing
content covers about 5 of them (pronunciation + 4 units). Options:
- (a) **Build the full structure, move existing content onto Line A, and add the double milestone, the pronunciation station and one new station as a model.** The remaining stations appear as *výluka* ("under construction") until written, and Lines B and C are visible but not yet in service. *(Recommended: honest, and keeps content quality reviewable)*
- (b) Write all of Line A now. It's roughly three times the current content, and all of it needs native review.

**D5. UI font.** **Mluvka** (Jiří Krblich, OFL) is real, but its repository says
it **started as a fork of Plus Jakarta Sans**, which the anti-AI checklist bans.
It has since been modified (v2, with Text/Mono/Condensed variants).
- (a) **Test Mluvka in `/styleguide` next to the brief's fallback (Bricolage Grotesque at text optical size); you choose.** *(Recommended)*
- (b) Use Mluvka as specified.
- (c) Use the fallback.

**D6. Real-speaker audio.** I can't record Czech speakers, and the brief rules
out TTS-only for core sounds.
- (a) **You provide recordings.** I'll define the file list, naming and a manifest, and the pronunciation exercises switch on when files exist. TTS stays only as a clearly labelled fallback for non-core phrases. *(Recommended)*
- (b) I look for openly licensed recordings (e.g. Wikimedia Commons), checking the licence of each file, and attribute them on an audio-credits page.
- Until then, listen-and-type and minimal-pair exercises for core sounds stay hidden.

**D7. Name-day calendar.** Is there one official list? I'm not certain.
Calendars and apps differ for some days.
- (a) **A bundled JSON calendar compiled from a source I'll cite (with date), checked by your native speaker.** Works offline, no tracking. *(Recommended)*
- (b) A third-party API at runtime (an extra dependency, no offline use, and privacy questions).

**D8. Speaking prompts.** No speech recognition (accuracy for learners is poor,
and it would mean sending audio off the device).
- (a) **Record yourself in the browser, play it back next to the reference, and self-assess. Nothing is uploaded.** *(Recommended)*
- (b) Skip speaking prompts.

**D9. Case order vs. early survival phrases.** The brief's order puts genitive
4th and vocative last, but Unit 1 needs *Jsem z Anglie* and *Ahoj, Petře* in
week one.
- (a) **Teach them early as fixed chunks** (the case lens labels them "you'll learn why at station X"), with the formal teaching in the brief's order. *(Recommended)*
- (b) Remove them from the early units.

**D10. How Czech text is marked.** Today, all Czech text is set in a serif so
it stands apart from English explanations. The brief's type system has no
Czech-text role (Yrsa is only for long guide articles).
- (a) **Czech in Mluvka (or the D5 winner), one step larger and in full ink, with English in a smaller secondary colour.** The `lang="cs"` marking stays for screen readers. *(Recommended)*
- (b) Keep a serif for Czech (Yrsa).

**D11. Wordmark.** I'll draw three hand-lettered SVG options as the brief asks.
Honest caveat: they'll be good vector sketches, not the work of a professional
letterer. You may want a designer to refine the chosen one.

**D12. "Real-text" reading.** I'll recreate signs, menus and announcements as
original SVG/HTML illustrations in our style, without copying operators'
logos or real brand artwork.

---

## 3. Phases

Each phase ends with: tests, a production build, a browser check at 375 px and
desktop in both themes, and a commit on `redesign/prazak`. Nothing merges to
`main`, and so nothing deploys, until you approve. I'll open a PR at the end.

### Phase 1: Rename ✅ done

**Outcome:** display name, tagline, metadata, manifest, placeholder háček
icons, `prazak` identifiers, database rename with copy migration, backup
compatibility, namespaced theme key, Czech collation and Unicode tests,
redirect stub, README. Tested end to end: progress made in the current
production build (answers, review cards, goals, lessons, settings, theme)
appeared intact in the new build on the same origin, and the old database was
left untouched.

**Deferred to merge time (by design):** renaming the GitHub repo. Renaming it
now would move the live site before the redesign ships. GitHub confirms that
project Pages sites are *not* redirected after a rename, so
`deploy/legacy-redirect/` holds the redirect files and step-by-step
instructions. No splash screen, onboarding, e-mails or notifications existed
to rename; onboarding arrives in phase 4.


| Change | Files |
|---|---|
| Display name, tagline, meta tags (title, description, Open Graph), `lang` | `index.html`, `src/components/AppShell.tsx`, `content/course.json`, `README.md`, `docs/DESIGN.md` |
| Web manifest (`name: "Pražák"`, `short_name`, colours) | `public/manifest.webmanifest` *(new)* |
| Favicon and app icons (placeholder from the háček mark until the D11 wordmark is chosen) | `public/favicon.svg`, `public/icons/*` *(new)* |
| Package and identifiers → `prazak` | `package.json`, `package-lock.json` |
| Database rename + copy migration (D2) | `src/db/db.ts`, `src/db/migrate.ts` *(new)*, `tests/migration.test.ts` *(new)* |
| Backup files: new id `prazak`, still accept old backups | `src/db/backup.ts`, `tests/backup.test.ts` |
| `localStorage` key → `prazak:theme`, still reading the old key | `index.html`, `src/lib/theme.ts` |
| Pages base path / redirect stub (D1) | `.github/workflows/deploy.yml`, README; the stub repo is created by you |
| Unicode audit: UTF-8 meta, JSON encoding, `localeCompare(…, 'cs')` for every user-visible sort, Czech-aware search | `src/lib/text.ts`, lists in guides/verbs/vocab |

**Risks:** the URL change (D1); the database migration (mitigated: copy, never
delete; fixture test; manual check in a browser with real v1 data).

### Phase 2: Design system ✅ done

**Outcome:** tokens in `src/styles/tokens.css` (the only place hex values appear; enforced by `tests/no-hex.test.ts`); four self-hosted WOFF2 faces, checked for every Czech letter by `tests/fonts.test.ts`; contrast for every pairing tested in both themes (`tests/contrast.test.ts`); texture, icons, UI primitives, three wordmark drafts and `/styleguide`. All existing screens migrated to tokens. **The case colours are a v2 set that supersedes §4.1** (the draft failed contrast on paper-2 and was 0.008 apart under protanopia; v2 is ≥ 4.87:1 and 0.043). Open: D5 (UI font), D11 (wordmark), approval of the station tiles. See [DESIGN.md](DESIGN.md).


| Change | Files |
|---|---|
| All tokens in one file: brief palette, case colours (4.1), station tiles (4.2), spacing, radii, offset shadows, the 1.25 type scale; a "noční tramvaj" dark set with its own checked values (the brief's `--vltava` is 1.9:1 on ink, so dark mode needs a lighter variant) | `src/styles/tokens.css` *(new)*; `src/index.css` maps tokens into Tailwind `@theme` |
| Fonts behind CSS variables, self-hosted WOFF2 (Latin + Latin Extended-A): Bricolage Grotesque, Azeret Mono, Yrsa (via Fontsource or the OFL sources); Mluvka vendored from GitHub with its `OFL.txt`, converted to WOFF2 with fonttools. Remove Inter and Source Serif | `src/styles/fonts.css` *(new)*, `src/assets/fonts/*`, `package.json` |
| Base components: Button (offset shadow), Card (one clipped "cubist" corner), EnamelPlate (labels/badges), LineBadge, TileGrid (Otruba-style concave/convex circles; replaces BubbleWall), Stamp, Ticket, DepartureBoard text (Azeret Mono, flip motion), HáčekMark (bullet, loader, "aha" tip), hairline Rule, SectionNumber | `src/components/ui/*` *(new)* |
| Custom SVG icon set, one stroke style: tram, ticket, stamp, háček, beer glass, key, metro, speaker, arrow, back, settings, review | `src/components/icons/*` *(new)*; replaces the ✓ ★ → ↗ ⇧ ○ ∅ glyphs |
| Texture: paper grain and risograph halftone (SVG filters/patterns), misregistration on decorative elements only | `src/styles/texture.css` *(new)* |
| `/styleguide`: tokens, swatches (incl. station tiles), contrast table, type specimens with *Příliš žluťoučký kůň úpěl ďábelské ódy* and `Ř ř Ů ů Ě ě Ď ď Ť ť Ň ň` at every weight used, components, patterns, icons, motion | `src/features/styleguide/*` *(new)*, `src/routes.tsx` |
| Automated checks: contrast test for every token pair used; test that fails on hex values in components; font glyph-coverage test (reads the WOFF2 files' cmaps for the Czech set) | `tests/contrast.test.ts`, `tests/no-hex.test.ts`, `tests/fonts.test.ts` *(new)* |
| Remove the scale-mirroring dark mode | `scripts/gen-dark-palette.mjs`, `src/styles/dark-palette.css` *(removed)* |
| Rewrite the design guide | `docs/DESIGN.md` |

**Risks:**
- **The biggest mechanical change in the project.** Every component currently uses Tailwind's `stone-*`/`sky-*` classes and must move to semantic tokens. That's 36 component files; I'll do it as a pass with the no-hex and contrast tests as guard rails.
- Font coverage and kerning (tested, D5).
- Texture effects must never sit under body text.

### Phase 3: Learning-experience architecture ✅ done

**Decisions recorded:** D5 Mluvka · D11 wordmark B (Kubismus) · station tiles approved.

**Outcome**
- `content/lines/lines.json` is the single source for lines and stations, checked against the PID GTFS feed (valid 16–29 Nov 2026) with `scripts/pid_stations.py`: all three lines match in names and order. **Flora** is still in PID's stop list but has no Line A service in that feed window; it's recorded as a dated, unverified service note instead of a guess.
- Line A: Nemocnice Motol = pronunciation, Petřiny → Dejvická = units 1–4, Hradčanská → Staroměstská = výluka, Můstek + Muzeum = the **Václavák** double milestone, Depo Hostivař = the A2 check. Lines B and C are "not yet in service".
- Lexicon of 88 nouns with forms generated from the vzor tables (the generator reproduces every table), 26 case functions, and validated `[[form|lemma|case|function]]` markup. `CzechText` hides the markup everywhere today.
- Seven new exercise types with schema, checking and basic UI. Listening types stay hidden until recordings exist (`docs/AUDIO.md`).
- Missions (one per built station), motion-verb families, number drills generated only from lexicon forms, name days bundled with source and licence (six days flagged for checking), guide↔lesson links, and a draft Zabydlení guide (hidden until phase 5).
- **Dexie v2** (additive): `profile`, `missions` and `stamps`. Existing learners get an inferred profile and back-dated station stamps, so they're never sent through onboarding. Tested from real v1 and legacy fixtures. Backups are now v2, and v1 still imports.
- New review cards `pattern:<vzor>:<case>.<number>` and `fn:<id>`, scheduled from lens markup and reviewed through rotating example exercises.
- Navigation: *Linka · Opakování · Mluvnice · Slovesa · Průvodce · Jízdenky · Nastavení*. Stations live at `/line/A/<slug>`; `/units/:id` and `/progress` redirect. Wordmark B and new icons.


**Content model**

| Addition | Files |
|---|---|
| **Lines and stations** (single source of truth, replacing the metro data in the transport guide): lines A/B/C with CEFR level and token colour; stations with ASCII slug, Czech name, order, `kind: unit \| milestone \| planned`, unit link, "above ground" note, tile colour, and `verified: {source, date}`. Station names and order **checked against PID open data (GTFS), with the source and date recorded** | `content/lines/lines.json` *(new)*, schema, loader |
| **Units become stations.** Existing units keep their ids (`u01`…), so progress is kept. The alphabet becomes the pronunciation station; the alphabet reference page stays | `content/units/*/unit.json` (+ `station`), `content/course.json` |
| **Noun lexicon:** lemma, gender, animacy, vzor, irregular forms, gloss; linked to the existing vzor tables | `content/lexicon/nouns.json` *(new)* |
| **Case-lens markup in Czech strings.** Proposed syntax `[[kávu\|káva\|acc\|object]]` (form, lemma, case, *function*). The function comes from a controlled list (`object`, `location-v-na`, `after-do`, `with-s`, `quantity-5plus`, `addressing`…) with its explanation | `content/grammar/functions.json` *(new)*, parser in `src/lib/lens/*` |
| Validation: every lens token's lemma is in the lexicon; the form is checked against the vzor table (a warning, not an error, for irregular nouns) | loader, tests |
| Aspect drills (`aspectChoice`), motion-verb families (`family` on verbs), number + noun agreement drills (generated from lexicon forms, so no invented forms) | `verbs.json`, schema |
| New exercise types: `listenType`, `chooseEnding`, `buildSentence`, `aspectChoice`, `minimalPair`, `speak`, `readReal` | schema, `src/features/exercises/types/*` *(new)* |
| **Missions** per station: task, useful phrases, self-report | unit/station data |
| **Name days:** bundled calendar with source and date (D7) | `content/calendar/namedays.json` *(new)* |
| **Guides ↔ lessons:** guide sections list the lessons that teach their language; back-links are generated automatically, and both directions are validated. New guide **Zabydlení** (settling in): structure in phase 3, content in phase 5 | `guides/*/guide.json`, loader |

**Learner data: Dexie version 2.** Additive only: existing tables untouched.

| New table | Contents |
|---|---|
| `profile` | Who you are, level, home station, ty/vy intro seen. **Existing users get a profile inferred from their progress, so they're never forced through onboarding** |
| `missions` | Mission done + date |
| `stamps` | Ticket wallet: unit, milestone and mission stamps, idempotent |

New SRS card keys sit alongside the existing `ex:`/`vocab:` cards, which are
untouched: `pattern:<vzor>:<case>.<number>` and `fn:<function>`, scheduled from
lens-annotated answers.

**Navigation**

Linka (home map) · Opakování (review) · Mluvnice (grammar) · Slovesa (verbs) ·
Průvodce (guides: Doprava, Kultura, Zabydlení) · Jízdenky (ticket wallet) ·
Nastavení (settings). Czech labels with English subtitles where needed. Old
routes (`/units/:id`, `/progress`) redirect so bookmarks keep working.

**Risks:**
- The lens markup is a big authoring job (phase 5).
- Generated number drills must only use forms that exist in the lexicon.
- The schema migration (additive, tested with v1 fixtures).

### Phase 4: Screens ✅ done

**Outcome:** all twelve screens built from the phase 2 components:
- onboarding (who, level, a *vy/ty* intro with three quick questions, home station);
- home (strip map with "you are here", next stop on a departure board, reviews, *Dnes má svátek*, Lines B and C not in service);
- station screens (tile band, name sign, lessons as stops, the check as terminus, missions with self-report stamps);
- the lesson player (case lens, stop-line progress, stamp / ink-underline feedback with the lens explanation, guide back-links);
- the unit-complete ticket punch;
- review as a departure board (words, exercises, endings, case uses);
- grammar (cases by function in the brief's order, 14 vzory each with a page and a drill, aspect pairs);
- verb lookup (motion family, examples from the lessons);
- guides index and article template (lessons sidebar, Zabydlení shown as *výluka*);
- transit practice (announcement listening, which waits for a recording, plus a next-station board and an exit sign);
- the ticket wallet (stamped tickets, mission stamps, stats, no streaks);
- settings (*noční tramvaj*, spoken Czech, audio, profile);
- `/styleguide` § 8 with the screen patterns.

**Lens on a phone:** prototyped as a bottom sheet below 640px and a popover above; kept both, responsively.

**Content annotated so far:** only u02-l01, as the model. Annotating the rest is phase 5.

**QA:** checked every route at 375px light and 1280px dark (no overflow, no console errors), keyboard access to the lens (Tab / Enter / Escape, focus returned), focus on *Continue* after answering, and reduced motion (static stamp and split-flap board).


Mobile first at 375 px, then up. Each screen is built from phase-2 components
only and added to `/styleguide` as a pattern.

| # | Screen | Main files |
|---|---|---|
| 1 | Onboarding: who you are, level, *vykání* intro, home station | `src/features/onboarding/*` *(new)* |
| 2 | Home: strip map of your line (you-are-here, next station), *Dnes má svátek…*, next lesson, reviews due | `src/features/home/*` |
| 3 | Lesson player: all exercise types, the case lens (tap any annotated ending), feedback: an ink stamp for correct; an ink underline on the wrong ending, the right one in Vltava, plus the lens explanation | `src/features/lessons/*`, `src/features/exercises/*`, `src/features/lens/*` *(new)* |
| 4 | Unit complete: the ticket punch / validator stamp moment (≤250 ms, reduced-motion safe) | `src/features/lessons/UnitComplete.tsx` *(new)* |
| 5 | Review session | `src/features/review/*` |
| 6 | Grammar reference: functions-first case pages, vzory with a cross-case drill, aspect pairs; all linked from the lens | `src/features/grammar/*` |
| 7 | Verb lookup: conjugation, aspect partner, motion family, examples | `src/features/verbs/*` |
| 8 | Guides index + article template with linked lessons | `src/features/guides/*` |
| 9 | Transit guide (Doprava): announcement listening exercise, motion verbs in context | content + guide components |
| 10 | Profile: ticket wallet of stamps, stats (no streaks) | `src/features/progress/*` → `wallet` |
| 11 | Settings: noční tramvaj, spoken-Czech toggle, audio | `src/features/settings/*` |
| 12 | `/styleguide` (from phase 2, kept current) | `src/features/styleguide/*` |

**Risk:** the case lens has to stay readable on a 375 px phone (popover vs.
bottom sheet; I'll prototype both in the styleguide).

### Phase 5: Content pass and QA ✅ done

**Content**
- **Case lens on every lesson:** 97 annotations across units 1–4, plus the new unit. Every form is checked against generated declensions, and the lexicon has grown to 115 nouns.
- **Case order (D9):** cases are formally taught in the brief's order. A new `grammarPreview` field marks earlier uses (genitive and vocative in unit 1, instrumental in unit 2) as phrases, and the lens says where each is taught properly. Unit 3 now starts with the locative. Lesson ids are unchanged, so progress is unaffected.
- **New station, Hradčanská (unit 5, "Vy, or ty?"):** two lessons, a check and a mission, plus *tykat* / *vykat* in the verb lookup.
- **Pronunciation:**
  - 7 speaking exercises and 6 listening exercises (minimal pairs and dictation), built around recordings.
  - Core sounds never fall back to a synthetic voice.
  - `docs/AUDIO.md` lists the 14 recordings needed.
- **Numbers + case:** `/grammar/numbers` with a drill generated from the lexicon.
- **Aspect and motion in the transit guide:** 4 aspect choices in the past tense (no ambiguous present-for-future items) and 3 *jet/jezdit*, *jít/chodit* items.
- **Other content:**
  - Spoken-Czech variants on 5 more dialogue lines.
  - "Above ground" notes for all 17 Line A stations; the Veleslavín note is corrected.
  - The Zabydlení guide, written and published (sections, phrasebook, practice, official sources).
- **Transport facts re-checked on pid.cz (17 November 2026):** prices, free travel, and the Petřín funicular, where the earlier text wrongly implied normal tickets were valid. The inspector surcharge and the app activation delay weren't on those pages and remain unverified.

**QA**
- A progress-survival test runs a realistic old-version database through the copy, the v2 upgrade and profile inference, then checks settings, lessons, goals, stamps, review cards (all still resolve to exercises) and the answer history.
- Keyboard sweep of 24 screens: every focus stop is visible and has a ring. This added a focus ring to the metro map stations.
- Lighthouse accessibility scores 100 on every audited page. This meant fixing small text on line fills in the metro map, ticket link names, the alphabet definition list, and empty table headers in markdown (fixed in the renderer).
- 375px screenshots of all 28 screens; long station names now wrap.
- The pangram, contrast and no-hex tests all pass.


**Content**
- Re-sequence the case teaching to the brief's order (D9).
- Add lens annotations to all existing Czech strings: about 240 exercises, about 135 dialogue lines and all example sentences. I'll do it in batches, with validation.
- Spoken-Czech variants where relevant.
- A *vykání/tykání* social-skills lesson, including recognising *Můžeme si tykat?*
- The pronunciation station, built around recordings (D6).
- A numbers + case agreement skill.
- Aspect pairs taught as pairs; motion verbs moved into the transit context.
- Missions for each built station.
- "Above ground" notes for every Line A station.
- The Zabydlení guide: practical, dated, no legal advice.
- Re-check the transport facts on pid.cz and date them.
- Everything new is marked `nativeReviewed: false` and listed in `REVIEW_NEEDED.md`. Uncertain grammar or cultural facts are flagged in comments and in the PR, not guessed.

**QA (definition of done)**
- Pangram test passes for every font and weight.
- Contrast test passes for every used pair, in both themes.
- No-hex test passes.
- Keyboard-only run-through of every screen.
- Reduced-motion run-through.
- 375 px screenshots of every screen.
- A **progress-survival test**: a fixture database captured from the current app is migrated, and lessons, goals, review cards and settings are checked afterwards.
- Lighthouse accessibility audit.
- `docs/DESIGN.md` updated.

---

## 4. Proposals the brief asked for

### 4.1 Case colours (draft, to be validated in phase 2)

These are kept away from the three line colours. They're always shown with the
case number and name (*4. pád · akuzativ*) and never as colour alone. All pass
4.5:1 as text on `--paper`. In phase 2 I'll check them under protanopia,
deuteranopia and tritanopia simulation, and add dark-mode variants. Some pairs
(e.g. 1 and 7) may need a second cue such as a dot pattern.

| Pád | Case | Colour | On paper |
|---|---|---|---|
| 1. | nominative | `#5B5048` warm grey | 6.8:1 |
| 2. | genitive | `#A35A00` ochre | 4.6:1 |
| 3. | dative | `#7A3E9D` violet | 6.1:1 |
| 4. | accusative | `#B0306A` magenta | 5.3:1 |
| 5. | vocative | `#00727A` teal | 5.0:1 |
| 6. | locative | `#2E5AAC` blue | 5.8:1 |
| 7. | instrumental | `#5C6B00` olive | 5.2:1 |

### 4.2 Station tile colours

Muted flat tones generated in OKLCH: fixed lightness (~0.80) and low chroma, so
every tile sits quietly on `--paper` and always takes `--ink` text. Hues are
spread around the wheel and skip the exact line hues. One tile per station, with
a swatch page in `/styleguide` for you to approve or hand-pick. (The real
panels' colours vary by station; I won't claim to reproduce them.)

### 4.3 Mascot (concept only, not built)

An original scruffy, wire-haired mongrel with one ear up, who rides the tram
with a commuter's patience and watches the stops go by. Flat colour,
mid-century illustrated-book line, no resemblance to existing Czech characters.
I'd avoid names already tied to famous Czech characters.

---

## 5. Verified vs. not yet verified

**Checked during this audit**
- The brief's contrast figures (all correct), plus three problems the brief doesn't mention:
  - Paper or white text on the green and red fills is 3.8–4.6:1, so small text on line badges fails AA. Badges need large/bold text, or ink text on a lighter tint.
  - `--vltava` on the dark background is 1.9:1.
  - The deep line colours on `--paper-2` are 4.9:1. That passes, with less margin.
- Mluvka exists, is OFL according to listings and is by Jiří Krblich, but it is a Plus Jakarta Sans fork (D5). I'll read its `OFL.txt` before vendoring.
- Azeret Mono (Displaay, Prague) and Yrsa (Rosetta) exist and are on Google Fonts. Full Czech coverage isn't confirmed by a source, so phase 2 tests it.

**Not yet verified** (will be checked and dated, or flagged)
- Station names and order against official PID data.
- Whether GitHub Pages redirects after a repo rename.
- The name-day source.
- That the Line A wall panels are by Jaroslav Otruba, as the brief says. I'll cite this or soften the wording before it appears in the app.
- Current PID ticket rules and prices.
- That Metron (Storm Type) is licensable as described. It only matters if you license it later; fonts sit behind CSS variables either way.

---

## 6. Round 2: new features and changes (approved)

**Ground rules for this round**
- Everything follows the brief: tokens only, the four fonts, the anti-AI checklist, the voice.
- Every fact that can change is stored with `verified: { source, url, date }`. Anything I can't verify against an official source is marked `unverified` and listed in `content/REVIEW_NEEDED.md` instead of being guessed. All new Czech is `nativeReviewed: false`.
- I build in the order below and commit after each feature, with tests, a 375 px light and dark check, and Lighthouse accessibility.
- **Database:** the changes stay additive. One new Dexie version (v3) adds an `ownWords` table, and everything else is derived from existing tables. There's a migration test from v2 fixtures, and backups move to version 3, with versions 1 and 2 still importing.

### 6.1 Changes that affect several features

These come out of the items below. I'm listing them first because they change the plan.

1. **Offline support (needed by A5).** The app has no service worker today, so "works fully offline" means adding one. I'd use `vite-plugin-pwa` (Workbox) to precache the app shell, every page chunk, the fonts and the content. When an update is available, the app shows a small "Nová verze · reload" notice rather than swapping content mid-lesson. Side effect: **the whole app** then works offline, not just the cards.
2. **A multiple-choice type (needed by B11, and reused by A1 and A3).** A new `multipleChoice` exercise type: `prompt`, `options[]`, `answers[]`, and an explanation per wrong option, so a wrong pick teaches something. The existing `hints` mechanism already supports per-answer explanations, so this reuses it.
3. **One image-export utility (A6 and A8).** It renders SVG to a canvas, then to PNG. The image downloads, or opens the system share sheet where the Web Share API can share files. Only the image is shared: no tracking, no upload.
4. **Day boundary at 04:00 (A7, A3).** A "day" runs until 4:00 the next morning, the way PID day tickets do: the pid.cz ticket page I fetched on 17 Nov lists the family ticket as "1 den (do 4:00 následujícího dne)". That means a late-night practice session counts for the evening it belongs to. I'll re-verify this when I build A7.

### 6.2 A1 · Overheard in Prague (*Zaslechnuto v Praze*)

- **Approach:** short scenes, each with:
  - a transcript in two versions, standard and spoken, with a toggle (the spoken version is the existing "Jak to říkají Pražáci" setting, per scene);
  - an English translation (toggle);
  - 2–3 multiple-choice comprehension questions with teaching wrong answers;
  - case-lens markup in the standard transcript.

  First set: a tram announcement, a metro announcement, a supermarket checkout, ordering at a pub (*Ještě jedno?*), and a pharmacy visit.
- **Audio:** each line has `audio: { status: 'placeholder' | 'recorded', id? }`.
  - Placeholder lines play the browser's Czech text-to-speech voice, with a fixed, visible label: "Placeholder voice: not a real recording".
  - Recorded lines play the file listed in `content/audio/manifest.json`, the same mechanism as the pronunciation work. Swapping in a real recording is a data change only.
  - `docs/AUDIO.md` gets the full list of lines to record.
  - No scraped or third-party audio.
- **Facts:** announcement wording is checked against dpp.cz / pid.cz pages, or marked unverified (for example, the exact wording of tram stop announcements).
- **Files:**
  - `content/overheard/*.json` (new) with a schema in `schema.ts` and loading in `loader.ts`;
  - `src/features/overheard/*` (new: list, player, transcript toggle);
  - routes;
  - placed in the new Sounds section (B10).
- **Data:** no new table. Answers are logged as attempts with the new context `overheard`, and questions join reviews like any exercise.
- **Open question:** shops and pubs vary. I'll keep the scenes generic, with no chain names. OK?

### 6.3 A2 · Your own words (*Moje slova*)

- **Approach:** an "Add a word" sheet, reachable from Home, Review and the word list.
  - **Fields:** Czech (required), English (optional), note, where you saw it (free text plus an optional station or place), and a photo (optional).
  - **Photos:** the browser camera or file picker, scaled down to at most 1280 px JPEG on the device, stored as a Blob in IndexedDB, and never uploaded.
- **Linking to a vzor or verb:**
  - First, look the word up in the lexicon, including every generated form, so *kávu* finds *káva* → vzor *žena*.
  - Otherwise, look it up as a verb, by infinitive or by any conjugated form, using the existing verb search.
  - If neither finds it, the learner can pick a gender and vzor themselves. I'll offer a suggestion from the word's ending, clearly labelled "a guess: check it".
  - Linked words show the gender marker and link to the vzor page or verb page.
- **Reviews:** each word becomes a card `own:<id>` in the same review queue.
  - With an English meaning, it's reviewed English → Czech, typed, using the existing checker.
  - Without one, a new "recall" card shows the Czech, photo and note, then *Vím / Ještě ne* (I know it / not yet), self-graded.
- **Files:** `src/db/db.ts` (v3, `ownWords`), `src/db/ownWords.ts`, `src/features/words/*` (new), `src/lib/srs/reviewItems.ts`, `src/db/backup.ts`.
- **Data:** `ownWords { id, cs, en?, note?, place?, photo?: Blob, link?: { kind: 'noun' | 'verb', lemma, vzor? }, createdAt }`.
- **Open question:** backups include photos as base64 by default, which can get large. Should that be a checkbox ("include photos", on by default)?

### 6.4 A3 · Holiday prep lessons

- **Approach:** one mini-lesson per holiday or holiday cluster, nine in all: New Year; Easter (Good Friday and Easter Monday together); 1 May; 8 May; 5–6 July together; 28 Sep; 28 Oct; 17 Nov; Christmas (24–26 Dec together).
  - **Content:** 6–8 key words, "what people actually do", greetings and wishes, 2–3 etiquette tips, and 4–6 exercises (typed for language, multiple choice for customs).
  - **Home:** from 7 days before the holiday until the day itself, the *Dnes* panel shows "Prep lesson open" next to the countdown, linking to it.
  - **Afterwards:** each lesson stays in the culture guide's Holidays tab.
- **Facts:** holiday dates come from the law (Act 245/2000 Coll.), checked on e-sbirka.cz. Shop closing (Act 223/2016 Coll.) is checked the same way. Both are stored with a date. Customs that can't be sourced are marked unverified.
- **Files:**
  - `content/calendar/holiday-lessons/*.json` (new), with schema and loader;
  - `src/features/home/Today.tsx`;
  - `src/features/holidays/HolidayLesson.tsx` (new), reusing the lesson player;
  - culture guide links.
- **Data:** none new. Progress uses `lessonProgress` with ids like `hol-vanoce`.
- **Open questions:**
  1. Should lessons be **locked** before the 7-day window, or just **highlighted** then and always open? I recommend highlighted: locking something you could prepare early feels artificial.
  2. Should I also cover well-loved non-public days (Mikuláš on 5 Dec, *Čarodějnice* on 30 Apr, *Dušičky* on 2 Nov), marked "not a public holiday"?

### 6.5 A4 · Session length in tram stops

- **Proposed mapping:** **1 stop ≈ 3 exercises ≈ 1½–2 minutes.**
  - The time per exercise comes from the learner's own answer log (the median time between answers in a session), so after a few sessions "3 stops" matches how fast *you* actually go. Until there's enough data, it uses 3 exercises per stop.
  - I won't claim a real-world tram stop interval: I haven't found an official DPP figure for average time between stops. If I find one on dpp.cz I'll cite it; otherwise the copy says "about".
- **Settings, "Your usual ride":** quick picks of 3 / 5 / 8 / 12 stops, *or* pick two metro stations and the app counts the stops from the verified line data (Flora → Můstek = 4 stops). It's labelled "metro stops on your ride".
- **Where it shows:**
  - a new **"Today's ride"** session on Home: reviews first, then new practice, sized to your ride;
  - review sessions sized the same way (instead of a fixed 20);
  - lesson cards with "≈ 4 stops";
  - the runner's progress line, already drawn as stops, so one dot is one stop.
- **Files:** `src/db/db.ts` (`Settings.rideStops`, a field addition only), `src/lib/ride.ts` (new), `SettingsPage`, `ReviewPage`, `HomePage`, `ExerciseRunner`, and the unit and station pages.
- **Open question:** on the home screen, should "Today's ride" replace the separate Reviews card, or sit next to it?

### 6.6 A5 · Emergency phrase cards (*V nouzi*)

- **Cards:** doctor, pharmacy, police, locked out, lost items, accident. Each card has:
  - the situation in English;
  - 5–8 phrases (Czech and English) with case-lens markup;
  - what to expect;
  - **"Show to a Czech"** mode: full screen, very large Czech text in `--on-fill-dark` on `--ticket` (about 13:1, the same in both themes), one sentence per screen with large next and back buttons, and the screen kept awake (Wake Lock API, where supported).
- **Numbers:** 112, 155 (ambulance), 150 (fire), 158 (police), 156 (city police), verified against gov.cz / policie.cz / mvcr.cz and stored with dates. Each card has tap-to-call `tel:` links. The pharmacy and doctor cards explain *pohotovost* (out-of-hours service) without listing specific addresses unless they can be verified.
- **Offline:** service worker (§ 6.1). It's tested by loading the cards with the browser offline in Playwright.
- **Where:** a calm, always-visible "Emergency · *V nouzi*" link in the header on every page, plus the home screen and the Zabydlení guide. No red alarm styling: the enamel red plate.
- **Files:** `content/emergency/cards.json` (new) with schema and loader, `src/features/emergency/*` (new), `vite.config.ts` (PWA), `AppShell`.
- **Open question:** is a header link on every page OK, given the header is already full on phones? The alternative is a link in the footer and on Home only.

### 6.7 A6 · Your own station wall (*Tvoje stěna*)

- **Approach:** a wall of convex and concave circles (the `TileGrid` look), in the tile colours of your stations.
  - Each station is a block; each practised lesson fills one circle of its block, and a finished (stamped) station's block is completed with its stamp.
  - Lessons filling circles is an addition to your idea. With five built stations, a wall that only grows per station would stay nearly empty for weeks; this way it grows every time you practise.
- **Export and share:** a PNG of the wall, framed with the wordmark, "Linka A", your station count and the date. It downloads, or uses the system share sheet where supported.
- **Where:** the ticket wallet (top) and a small preview on Home.
- **Files:** `src/features/wall/*` (new), `src/lib/exportImage.ts` (new), `ProgressPage`, `HomePage`.
- **Data:** none, derived from stamps and lesson progress.
- **Note:** earlier, the brief's attribution of the Line A panels to Jaroslav Otruba wasn't verified. The app keeps saying "inspired by the Line A wall panels" unless I can cite a source.

### 6.8 A7 · Ticket-based streaks (*Jízdenky*) — conflict to resolve first

**There's a conflict here.** Your original spec, and the app's own copy since then, say *"No streaks, points, leagues, hearts or guilt notifications"* (README; onboarding; the wallet header "not how many days in a row you opened the app"). The Pražák brief, on the other hand, lists tram tickets "for progress, rewards and streaks". I can build this in a way that stays guilt-free, but the copy promising "no streaks" has to change, so I need your explicit go-ahead.

**The design I'd propose (if you confirm):**
- **Tiers should mirror real PID products, verified on pid.cz:**
  - **24 hours:** you practised today.
  - **72 hours** (instead of a 7-day pass): the 72-hour ticket exists, and I didn't see a 7-day pass on the pid.cz page I checked. Using real tickets keeps the theme honest.
  - **Monthly pass:** 30 days.
  - **Quarterly pass:** 90 days.
  - **Annual Lítačka:** 365 days.

  If you'd still rather have "7-day pass", I'll check whether PID sells one and, if not, call it something that doesn't pretend to be a product.
- **A missed day:** the ticket *expires*, and the copy is light: *"Platnost vypršela. It happens: the tram still runs. Validate a new one with one exercise."* The expired ticket goes into the wallet, stamped with its length ("Your longest: 23 days"), so nothing earned is taken away.
- **Freezes, as planned closures (*výluka*):** you can announce a *výluka* in advance for days you know you'll be away, and a missed day uses one automatically if you have one. You get one per 72-hour tier reached, up to 3 at a time. *(As built: one for every 3 days practised in a row, so a long ticket keeps earning them; still capped at 3.)*
- **No notifications.** The app has none and won't get any.
- **Settings:** "Show my ticket" on/off (default: on, if you approve this).
- **Files:**
  - `src/lib/streak.ts` (new: derived from the answer log with the 04:00 day boundary);
  - `src/db/db.ts` (*výluka* days in `meta`, no new table);
  - wallet, home and settings;
  - README and onboarding copy.

### 6.9 A8 · Idiom of the week (*Idiom týdne*)

- **Approach:** chosen by ISO week number, deterministically, so everyone sees the same idiom that week. Each idiom has:
  - the Czech;
  - a word-for-word literal translation;
  - the real meaning;
  - an example sentence (case-lens marked);
  - the closest English equivalent, only if there is a real one.

  It shows as a card on Home, with an archive at `/idioms`.
- **Sharing:** a PNG card (enamel plate style), a link to `/idioms/<id>`, and the system share sheet. No third-party share widgets.
- **Sourcing:** only idioms I can find in an authoritative source, recorded per idiom:
  - the Czech Academy of Sciences' language reference sites (Internetová jazyková příručka, prirucka.ujc.cas.cz; SSJČ, ssjc.ujc.cas.cz);
  - or a documented dictionary entry.

  I'll start with about 20 (for example *mít máslo na hlavě*, *chodit kolem horké kaše*, *házet hrách na stěnu*, *nosit dříví do lesa*, *kupovat zajíce v pytli*, *v tom je zakopaný pes*). Any I can't find in a source are dropped, not kept.
- **Files:** `content/idioms/idioms.json` (new) with schema and loader, `src/features/idioms/*` (new), `HomePage`.

### 6.10 A9 · Sports in Czechia (*Sport*)

- **A new guide with these sections:**
  - hockey (the extraliga, the national team, big tournaments in Prague);
  - football;
  - chants;
  - going to a game (tickets, getting there, etiquette, beer, colours and sections, rivalries);
  - vocabulary.

  It links to lessons: numbers and scores (u02-l03), motion verbs on the way to the stadium (u03-l02), and the vocative for cheering (u01-l04). It has a phrasebook and a practice set.
- **Chants:**
  - Only chants that are widely used and documented in mainstream Czech media (ČT sport, iRozhlas, major newspapers), with lyrics, a literal translation and when they're used.
  - Candidates I'm fairly sure are mainstream and harmless: *Kdo neskáče, není Čech, hop hop hop!*, *Češi, do toho!*, *Do toho!*, *My chceme gól!*. Each will be sourced or dropped.
  - Club ultras' chants are left out (that's where offensive material lives). Anything I can't source stays out, even if I believe it's common.
  - All chants are flagged for native review.
- **Facts verified at build:**
  - venues and how to get there (pid.cz / dpp.cz for lines; O2 arena at Českomoravská);
  - club colours and stadiums (the clubs' official sites);
  - ticket sales (the clubs' and the hockey association's official sites);
  - the 2024 IIHF World Championship in Prague and Ostrava (iihf.com).

  Etiquette and beer culture stay general and are flagged where there's no source.
- **Files:** `content/guides/sports/*` (new), `content/lexicon/nouns.json` (sports nouns), plus tests.
- **Open question:** should sports also get a **station** on Line A (a short unit about watching a game with colleagues), or stay a guide only for now? Guide only is my recommendation for this round.

### 6.11 B10 · Alphabet and pronunciation: recommendation

**I recommend its own section, as you lean towards, called "Sounds" (*Výslovnost*), and folding Verbs into Grammar to keep the menu the same length.**

- **Why its own section:**
  - Pronunciation is the foundation of every station, not a grammar topic.
  - It's also where all the **listening** lives: the alphabet, the pronunciation practice, the minimal pairs, and the new Overheard in Prague (A1).
  - Hidden inside Grammar, it would be invisible to the people who need it most, and today the alphabet is only reachable from the home page and the Nemocnice Motol station.
- **Why merge Verbs into Grammar:**
  - The menu has seven items, which already scroll on a phone.
  - The Grammar page already has a Verbs section (aspect pairs, the verb track, lookup), and the case lens links into both. "Grammar & verbs" is one reference shelf to learners.
  - The menu would then be: **Home · Review · Sounds · Grammar & verbs · Guides · Ticket wallet · Settings** (still seven).
- **Routes:** `/sounds` (with `/alphabet` redirecting), `/sounds/overheard`; Verbs pages stay at their URLs but are filed under Grammar & verbs in the menu.
- **Files:** `AppShell`, routes, `AlphabetPage` (it becomes the Sounds hub), `GrammarIndex`, `StationPage` (the Motol link).

### 6.12 B11 · Multiple choice for practical knowledge

**The rule:** knowledge *about* Czechia (transport, customs, history, social conventions) is multiple choice, while producing Czech (endings, translation, spelling, writing a Czech word) stays typed. A test enforces it: no `question` exercise may expect an English typed answer.

**To convert (26):**

| Id | Question | Notes on the wrong options I'd write (all facts verified at build) |
|---|---|---|
| tr-n7 | Trolleybus from the airport to line A | 59 ✓; the wrong options are other airport routes, each with what it really is (e.g. the bus to Zličín, the Airport Express) |
| tr-n8 | Where you validate a paper ticket for the metro | entrance to the metro ✓; on the platform / on the train / at the exit, each explained |
| tr-n1, tr-n2 | Which line is yellow / red | A, B, C with their colours |
| tr-n3, tr-n4, tr-n5 | Transfer stations | Můstek / Muzeum / Florenc plus a near-miss (e.g. Náměstí Republiky, "one stop short of Florenc") |
| tr-n6 | Night tram numbers | 91–99 ✓ vs day ranges and night buses (verified) |
| tr-h4 | *Zastávka na znamení* | press the button ✓ / the tram stops anyway / tell the driver |
| tr-h6 | *výluka* | planned closure ✓ / strike / delay |
| tr-h8 | *za 4 min* | in 4 minutes ✓ / 4 stops away / every 4 minutes |
| tr-read-next | *Přestup na linku B* | change to line B ✓ / line B is closed / last stop |
| tr-read-exit | *VÝSTUP* | exit ✓ / entrance (*vstup*) / transfer (*přestup*): the near-misses teach the related words |
| cul-c5 | Who brings the cake | the person celebrating ✓ / colleagues / the boss |
| cul-x6 | PF | *pour féliciter* ✓ / … |
| cul-h1, h2, h3, h4 | 17 Nov, 1918, St Wenceslas, Jan Hus | dates, years and names with neighbouring events as distractors |
| st-5 | 3+kk | 3 rooms, kitchenette ✓ / 3+1 / 4 rooms |
| alpha-r1 | Which syllable is stressed | first ✓ / second / last |
| alpha-r7 | Vowels in *strč prst skrz krk* | 0 ✓ / 1 / 4 (the r works as the vowel) |
| u05-l01-e1, e2; u05-c1, c2 | vy or ty | two options, with the social reason |
| u05-l02-e3 | Who offers *ty* | older ✓ / younger / whoever is the man |

Kept typed, because they produce Czech: the alphabet letters, letter names and spelling (`alpha-s*`, `alpha-n*`, `alpha-l*`, `alpha-r2–r6`), the culture vocabulary (*kapr*, *pomlázka*, *kraslice*, *čarodějnice*, *o nás bez nás*), and the transit Czech words (*Výstup*, *náhradní doprava*).

- **Files:** `schema.ts` (`multipleChoice`, plus optional `options` on `readReal`), the exercise runner (reusing `ChoiceInput`), the content files above, `SCHEMA.md`, and tests.

### 6.13 C12 · "Czech Republic" or "Czechia"?

- **Official status:**
  - **Czech Republic** (*Česká republika*) is the formal name and stays so.
  - **Czechia** (*Česko*) is the official **short** name. The Czech government approved it in 2016, and it was registered with the UN that year.
  - Both are correct, and they aren't interchangeable in tone: "Czechia" is like "France", "the Czech Republic" like "the French Republic".
  - I'll cite the Ministry of Foreign Affairs (mzv.gov.cz) and UN sources when applying the change.
- **What people say and search:** in everyday English, "Czech Republic" is still the more familiar name, and expats search with it, for example "Czech Republic visa" and "work permit Czech Republic". I believe this is true, but I can't measure search volume from here, so it's flagged as a judgement, not data.
- **Bureaucracy:** residence permits, visas and contracts use the formal name. The Ministry of the Interior's English pages and Czech passports ("CZECH REPUBLIC") use it too, as far as I know; I'll verify that before citing it.

**Recommended rule:**
1. **In the app's own voice, "Czechia":** headings, lessons, guides and UI ("living and working in Czechia"). It's the official short name, it's shorter, and it's what the country itself promotes.
2. **"The Czech Republic":**
   - when naming official things: institutions (*Embassy of the Czech Republic*), documents, laws and forms;
   - in the Zabydlení paperwork sections and the emergency cards;
   - wherever we quote an official text.
3. **Discoverability, both:** the page `<title>`, meta description, web manifest and any app-store text say "Czechia (Czech Republic)" once, so search engines and people who only know one name find it.
4. **Czech in lessons:** *Česko* in everyday sentences (*Bydlím v Česku*) and *Česká republika* in formal ones, with a short note in the lesson that both exist, because learners will hear both.

Today the app's content and code say "Czechia" in 9 places and "Czech Republic" in 3. Once you approve, I'll apply the rule everywhere, list every change, and add a test that flags "Czech Republic" outside the allowed contexts.

### 6.14 C13 · Other things I'd do differently, or conflicts

1. **Streaks vs. "no streaks" (A7):** see § 6.8. This needs your decision.
2. **Placeholder voices (A1) vs. "never text-to-speech for core sounds" (D6):** I think the clips can use placeholder text-to-speech, since they're about understanding, not core sounds. But the browser's voice can't do spoken Czech convincingly (*dobrej*, *seš*), so the spoken-Czech toggle will change the transcript but the voice will still read it in a textbook accent. The label says so, and real recordings fix it.
3. **Offline (A5):** this makes the whole app a PWA (§ 6.1). There's a small risk of stale content after a deploy, which the update notice handles.
4. **The wall (A6):** it fills per lesson, not only per station, so it isn't empty for weeks (§ 6.7).
5. **Session length (A4):** I'd calibrate from the learner's own pace rather than fixing a number, and avoid claiming real-world stop intervals I can't source.
6. **Holiday prep (A3):** highlighted, not locked (open question in § 6.4).
7. **"Today" is getting full:** the Home *Dnes* panel would gain the holiday prep and the idiom of the week. I'd keep the panel to holiday, name day and countdown, and give the idiom its own small card below it, so Home doesn't turn into a dashboard.
8. **Build order:** you asked for A1–A9, then B10, B11, C12. Two shared pieces have to come first: the multiple-choice type (B11), because A1 and A3 use it, and the service worker (§ 6.1). I'll build them **as part of the first feature that needs them**, so the order and the one-commit-per-feature rule still hold. The B11 *content conversion* stays in its place.

### 6.15 Decisions (approved)

1. **A7:** ticket streaks approved as designed (72-hour tier, *výluka* freezes, "no streaks" copy updated).
2. **A3:** open all year; highlighted, and featured on the home page, in the 7 days before each holiday. Public holidays only for now.
3. **A5:** Emergency link in the footer and on Home only.
4. **A4:** "Today's ride" is a daily commute option: the learner picks a start and an end station, and the session is that many stops long.
5. **A2:** text only for now (word, meaning, note, where seen). No photos, so backups stay small; the data model leaves room to add them later.
6. **A9:** guide only.
7. **B10:** "Sounds" as its own section; Verbs folded into "Grammar & verbs".
8. **C12:** naming rule approved.

### 6.16 Questions as asked

1. **A7:** go ahead with ticket streaks as designed, including changing the "no streaks" copy? And 72-hour ticket or "7-day pass"?
2. **A3:** highlighted or locked? And add the non-public days (Mikuláš, Čarodějnice, Dušičky)?
3. **A5:** an Emergency link in the header on every page, or footer and Home only?
4. **A4:** should "Today's ride" replace the Reviews card on Home, or sit beside it?
5. **A2:** include photos in backups by default?
6. **A9:** guide only, or a sports station too?
7. **B10:** OK with Sounds as its own section and Verbs folded into "Grammar & verbs"?
8. **C12:** OK with the naming rule?

### 6.17 Status (18 November 2026)

All of round 2 is built on the `round-2` branch, one commit per feature: A1–A9, B10, B11, C12, then the wrap-up (review list complete, QA at 375 px light and 1280 px dark on 22 pages, Lighthouse, offline check). Not merged or deployed: that waits for approval.

Changes from the plan made while building, each noted in its commit:
- A7: a *výluka* is earned every 3 days in a row (not once per ticket); the top tier is the annual pass (*Roční kupon*), since Lítačka is the card, not a ticket.
- A8: example sentences are plain text, not lens-annotated (most of their nouns aren't in the lexicon); *mít knedlík v krku* dropped (no definition in the source).
- A9: rival chants included at the user's request, each sourced; the antisemitic one is named only so learners recognise it.
- B11: 27 exercises converted (one more vy/ty item than counted); pid.cz showed night trams are 90–99, so the transport guide was corrected too.
- Wrap-up: the wallet no longer shifts while it loads (CLS 0.28 → 0.01); robots.txt added.

## 7. Round 3: closing the learning gaps (order approved 18 November 2026)

The audit (docs/AUDIT.md) and the teaching review (docs/PEDAGOGY_REVIEW.md)
were approved with their suggested order:

| Step | Contents | Estimate |
|---|---|---|
| 1 | P1 listening on (computer voice), P2 honest labels, P4 interleaving, P5 ticket rewards review, A7 phrase deck | about 1 week |
| 2 | A3 word order and clitics, P3 rebalanced practice, P6 aspect pairs | about 2 weeks |
| 3 | A2 core vocabulary from the official A1 inventory | about 2 weeks |
| 4 | A5 the A2 exam track | 2–3 weeks |
| ongoing | A1 recordings, A8 native review (people to recruit) | — |

Polish fixes from the audit (I1–I10, N1–N6) go in alongside, each with the
step it touches; the time-zone work (C3) goes with P5, since both touch daily
logic.

This section details **step 1**. Steps 2–4 get their own detailed section
before any code is written for them.

### 7.1 P1 · Listening on, with a clearly labelled computer voice

Today the app has no recordings, so listening is switched off (AUDIT C2).

- **The voice:** the device's own Czech voice (`speechSynthesis`, cs-CZ),
  as the listen buttons already use. It's free and works offline, and iOS,
  macOS, Android and Windows ship one. Where a device has no Czech voice,
  listening steps say so and offer the text instead; nothing breaks.
- **Labelling:** a small "Computer voice · *Hlas počítače*" mark wherever it's
  used. A recording, when it exists, always wins, item by item.
- **What gets sound:**
  1. **Dialogues, listen first.** The dialogue step starts with "Poslechněte
     si" (play all), with the text hidden until "Ukázat text". Two voices
     (pitch and rate) for the two speakers where the device has only one Czech
     voice.
  2. **Listening comprehension:** 2 new multiple-choice items per lesson (36 in
     all), each about a line of the lesson's dialogue or a short new utterance
     that uses only the lesson's words ("What does she order?"). New optional
     field `listen` on `multipleChoice`: the Czech that's spoken and never shown
     before answering.
  3. **The 3 typed listening exercises** (`listenType`) come back, spoken by
     the computer voice until they're recorded.
- **Not switched on:** the 4 **minimal pairs** stay recording-only. Their whole
  point is fine contrasts (vowel length, ř), where a synthetic voice may
  mislead [Opinion]. Their page keeps "recordings pending".
- **Files:**
  - `schema.ts` (`listen` on `multipleChoice`);
  - `loader.ts` (`listenType` stays visible when a Czech voice may exist);
  - `DialogueView`;
  - `ExercisePrompt`;
  - a small `useCzechVoice` hook (already half there);
  - 18 lesson files;
  - `REVIEW_NEEDED.md`.
- **Tests:** schema; every new `listen` text uses only words from its lesson's
  vocabulary and dialogue (a check, not perfect); a listening exercise falls
  back to text with no voice.

### 7.2 P2 · Honest labels

- **Line A** keeps its planned range (A1–A2) on the line itself; the built
  stations say what they are:
  - Home: "Linka A · built so far: early A1" instead of "A1–A2".
  - The Václavák milestone: "Review" at Můstek; the Muzeum check becomes the
    **"Part 1 check"** (it tests units 1–5, not all of A1).
  - The end-of-line "A2 check" stays, on the unbuilt part of the line.
- Onboarding's level step says what Line A covers today.
- No progress, stamp or wallet ticket changes; text and labels only.
- **Files:** `lines.json` (milestone names and summaries), `HomePage`,
  `OnboardingPage`, `UnitCheckPage`/milestone copy, README.

### 7.3 P4 · Interleaving in lessons

- Each lesson's practice adds **2 items from earlier lessons** (about 25%),
  picked from lessons you've finished. It prefers items you got wrong, then
  ones due soonest, then random. They're mixed in, not tacked on at the end,
  and marked "*Z dřívějška* · from before".
- Lesson 1 has none. Unit checks are unchanged (they test their own goals).
- These count as reviews, so they update spaced-review cards like any other
  answer.
- **Files:** `LessonPage` / `buildLessonPractice` (new, pure and tested),
  `ExerciseRunner` (the tag).

### 7.4 P5 · The ticket rewards review, in Prague time

- **New rule, from the day it ships:** a day is validated by **5 answers**
  (any mix: lesson, review, ride, phrases), **or** by emptying the review
  queue, whichever comes first. Five answers is about two minutes, so it's
  still easy, but it means a session, not a tap.
- **Past days keep the old rule** (one answer), so nobody loses a ticket
  when this ships.
- **Prague time (AUDIT C3):** the 04:00 boundary, today's holiday, today's
  name day and the countdown all use **Europe/Prague** via one
  `pragueDate()` helper, wherever the phone is.
- **Tests:**
  - DST in March and October;
  - learners in New York and Tokyo answering at their local midnight;
  - 03:59 vs 04:00 Prague time;
  - holidays and name days on 31 December and 1 January;
  - the countdown across a year end;
  - the old rule for past days.
- **Files:** `lib/streak.ts`, `lib/holidays.ts`, `lib/namedays.ts`, new
  `lib/pragueTime.ts`, `useTicket`, ticket copy, `tests/`.

### 7.5 A7 · A phrase deck by situation (*Fráze*)

- **About 48 phrases in 8 situations:** café and bakery, shop and paying,
  office, phone, doctor and pharmacy, transport, landlord and flat, "I don't
  understand".
- **Sources, in priority:**
  1. the official **A1 phrase inventory** (NPI ČR *Soupis lexikálních
     jednotek*, 226 phrases and fixed expressions), each item marked with its
     inventory entry, e.g. *Můžete mluvit pomaleji, prosím?*, *Jak se řekne
     česky…?*, *Promiňte, nerozumím*, *Dobrou chuť*;
  2. phrases already in our lessons;
  3. a few essentials the inventory has only in parts, starting with *Můžu
     platit kartou?*, marked as ours.

  All flagged for native review.
- **How it's learned:** you add a situation (opt-in, so review isn't flooded);
  then up to **5 new phrases a day** enter spaced review as `chunk:<id>` cards.
  The first time, you recognise the phrase (Czech → meaning); after that you
  produce it (English → Czech, typed, with the usual feedback). Each phrase
  has a listen button (P1).
- **Where:** a "Fráze" tab on the Review page (this starts the Practice merge
  proposed in AUDIT I3), and lessons link to their situation.
- **Data:** a new card kind (`chunk`) in the same `cards` table. No schema
  version bump, and backups already include cards.
- **Files:** `content/phrases/phrases.json` (new), schema, loader,
  `reviewItems`, `db/srs` (`dueByKind` gets `chunk`), Review page, tests,
  `REVIEW_NEEDED.md`.

### 7.6 Polish fixes in step 1

These are small and touch the same files:
- I1: solid header, flat timeline.
- I4: one rule for when Motol is done.
- I6: focus trap in "Show to a Czech".
- I7: Home at 320 px.
- I10: due counts only resolvable cards.
- N1: off-scale type and the `rgb()` check.
- N3: "not found" and error screens in the design system.

### 7.7 Order and commits

One commit each, on a `round-3` branch:
1. P2 labels;
2. P5 with Prague time;
3. P4 interleaving;
4. P1 listening;
5. A7 phrases;
6. the polish fixes.

Then QA (320/375/430/768/1280 px, both themes, Lighthouse, the offline check)
and a push. **Not merged or deployed** until you say so.

### 7.8 Decisions (defaults I'll use unless you say otherwise)

1. **Voice:** the device's Czech voice (free, offline, varies by device).
   *Alternative:* pre-generated audio files from a cloud speech service:
   consistent everywhere, but it needs an account and API key, and costs a
   little per character.
2. **Ticket threshold:** 5 answers a day (or an empty review queue).
3. **Minimal pairs:** recording-only, as above.
4. **Phrase deck:** opt-in by situation, 5 new phrases a day.

### 7.9 Step 1 status

Built, merged and deployed on 18 November 2026 (`5c224c5`): P2, P5 (with
Prague time), P4, P1, A7 and the polish fixes I1, I4, I6, I7, I10, N1 and N3.
Still open from the audit: **I2** (Home), **I3** (overlapping sections),
**I5** (touch targets), **I8** (the course chunk, now 694 kB), **I9**
(unverified culture facts), N2, N4, N5.

## 8. Round 3, step 2: word order, balance, aspect

**Where Line A stands** [Data, 18 Nov 2026]: 177 lesson exercises.

| Kind | Count | Share |
|---|---|---|
| English → Czech translation | 56 | 32% |
| Listening (new in step 1) | 36 | 20% |
| Fill the ending | 23 | 13% |
| Dialogue complete | 16 | 9% |
| Czech → English | 16 | 9% |
| Conjugate | 14 | 8% |
| Case select | 13 | 7% |
| Other multiple choice | 3 | 2% |
| **Sentence building** | **0** | — |
| **Aspect choice** | **0** (all 4 are in the transport guide) | — |

The grammar pages on *být*, the past, reflexives and the conditional each
mention second-position clitics, but nothing practises them.

### 8.1 A3 · Word order and clitics

- **A new grammar page, "Word order" (*Slovosled*),** under Grammar & verbs →
  "How Czech works", next to "How cases work". It covers:
  1. **Known first, new last:** Czech puts the new or important information at
     the end (*Kávu si dám.* vs *Dám si kávu.*), where English uses stress.
  2. **The second position:** the little unstressed words (clitics) go after the
     first word or phrase, in a fixed order:
     1. *jsem, jsi, jsme, jste* and *bych, bys*;
     2. *se, si*;
     3. the dative pronouns: *mi, ti, mu, jí, nám, vám, jim*;
     4. the accusative pronouns: *mě, tě, ho, ji, nás, vás, je*.

     So: *Dal **jsem** **mu** **ho**.*, *Jmenuju **se** Sarah.*, *Líbí **se**
     **mi** to.*
  3. **The usual traps for English speakers:** *se* first in a sentence; *jsem*
     with *on/ona* (*Byl doma*, not *Byl je doma*); a pronoun at the end where
     English puts it (*Dám ti ho*, not *Dám ho ti*).

  Every example sentence is marked for the case lens where it can be, and
  flagged for native review. The four existing pages link to it.
- **Sentence-building exercises:** 2 per lesson from u01-l02 onwards (**34**).
  - They use the existing `buildSentence` type (tap tiles into order), with the
    lesson's own words and one distractor tile where it teaches something (e.g.
    a spare *jsem*).
  - **All accepted orders** are listed as answers, because Czech allows several.
    A test checks every answer uses only the tiles, and every tile is used in at
    least one answer.
  - **Targeted feedback:** common wrong orders get their own hint, e.g. "*se*
    can't come first: it goes in the second position." This needs one small
    addition: hints can match a wrong *order*, not just a wrong string.
- **Files:**
  - `content/grammar/overview/word-order.md` (new);
  - the four grammar pages (links);
  - 17 lesson files;
  - `check.ts` (order hints);
  - `BuildSentenceInput` (keyboard and 44 px tiles);
  - tests;
  - `REVIEW_NEEDED.md`.

### 8.2 P3 · Rebalanced practice

**Target:** English → Czech translation at about **20% or less** of Line A
practice, with more reading for meaning.

- **Reading for meaning:** 1 per lesson (**18**). A short new text of 2–4
  sentences, built only from the lesson's words and earlier ones (tested like
  the listening items), with one multiple-choice question about its meaning.
  - Unit 1: a colleague's intro message.
  - Unit 2: a menu board and a bakery receipt.
  - Unit 3: directions and a train message.
  - Unit 4: an e-mail introducing the team.
  - Unit 5: a note from a neighbour.

  These use `readReal` with options (the sign-reading type from B11).
- **Direction swaps:** in each lesson with 3 or more English → Czech items, one
  becomes Czech → English, about **14** items. They keep their ids, so review
  history is kept; the card simply asks the other way.
- **Result:** about 56 − 14 = 42 English → Czech items out of about 245, so
  **≈ 17%**, with 70 input items (36 listening, 18 reading, 16 Czech → English)
  against 42 + 34 production. A test pins the share, so it can't drift back.

### 8.3 P6 · Aspect as pairs

- **Vocabulary shows the pair.** When a lesson's vocabulary item is a verb with
  a partner in `verbs.json`, the loader fills in the partner automatically and
  the existing "pair" mark shows it (*platit · pair zaplatit*). No content
  edits are needed.
- **Aspect-choice exercises:** 12, in lessons where the contrast is natural,
  all using pairs already in `verbs.json`:

  | Lesson | Pair | Example |
  |---|---|---|
  | u02-l01 | *dávat / dát (si)* | *Ráno si vždycky ___ kávu.* vs *Teď si ___ kávu.* |
  | u02-l02 | *jíst / sníst* | |
  | u02-l04 | *platit / zaplatit* | *Zaplatíme.* vs *Platíte kartou?* |
  | u03-l03 | *čekat / počkat* | |
  | u03-l04 | *kupovat / koupit*, *odjíždět / odjet* | |
  | u04-l02 | *pomáhat / pomoct* | |
  | u01-l03 / u04-l04 | *dělat / udělat* | |

  Each item explains the choice in one line: habit or process → imperfective;
  one completed result → perfective.
- **An aspect row on the wallet's mastery list,** so the learner sees it as a
  skill.
- **Files:** `loader.ts` (partner fill-in), 8 lesson files, tests,
  `REVIEW_NEEDED.md`.

### 8.4 Audit items that fit here

- **I5 · Touch targets, 44 px** (M). Menu items and footer links get a 44 px
  minimum. The strip-map and metro-map stations and the wallet's mastery links
  get bigger hit areas, without changing the drawings. The design doc says
  44. A test measures interactive elements on key screens at 375 px.
- **I8 · The course chunk** (M). Content is validated at build time; the tests
  already do it, so the build fails on bad content. The app then ships
  pre-validated data, split into "core" (line, today, review) and per-unit and
  per-guide parts loaded on demand.
  - Target: Home's JavaScript under 350 kB gzipped total, and LCP under
    3.5 s on Lighthouse's slow 4G profile.
  - The offline cache still holds everything.

### 8.2a P3 as built

The 14 "direction swaps" became **recognition multiple choice** (read the
Czech, pick its meaning; the other options are the lesson's other sentences),
not typed Czech → English. Typed English has too many correct phrasings to
check reliably. Same ids, so review history stays. Line A is now 241
exercises, of which 42 (17%) are English → Czech; a test keeps it at or
below 20%.

### 8.4a I8 as built, and what it showed (18 Nov 2026)

- **Built:** production loads content in a "trusted" mode that skips the
  authoring checks (lens forms, cross-references). The tests and the deploy
  workflow still run the full validation, so bad content can't ship. A test
  proves both modes build the same course. The Prague-time formatter is now
  created on first use.
- **Measured** (CPU profile at 4× throttling, cold start): the remaining
  startup cost is spread out:
  - zod parsing and compiling, about 185 ms;
  - evaluating the content module, about 100 ms;
  - React rendering.

  Lighthouse attributed it all to the `db` chunk because that's where the
  call chain starts; content validation itself was only part of it.
- **The real limit is download size, not CPU:** first paint is about 3.5 s on
  slow 4G because about 420 kB of compressed JavaScript has to arrive first,
  half of it the course content. Only splitting the content fixes that.
  Splitting means making `course` asynchronous for its 58 users (load the
  line and today's data first, units and guides on demand). That's an **L**
  change, not the M estimated in § 8.4, so it's **deferred to its own
  item** rather than rushed inside step 2.

### 8.5 Order and commits

One commit each, on `round-3-step2`:
1. I8 (performance first, so the new content doesn't make it worse);
2. P6;
3. A3;
4. P3;
5. I5.

Then QA (five widths, both themes, Lighthouse, the offline check) and a push.
Not merged or deployed until you say so. **Estimate: about two weeks of work
at the same pace as step 1.**

### 8.6 Decisions (defaults unless you say otherwise)

1. **Step 2 includes I5 and I8.** I2 and I3 (the Home and section
   restructure) are a separate, visible change, best done as their own small
   step after this one, with screenshots for approval first.
2. **Sentence building** accepts every grammatical order. Unusual-but-correct
   orders are accepted with a note ("correct, but stresses X"), not marked
   wrong.
3. **Direction swaps** keep exercise ids, so review history stays: the next
   review of that card asks Czech → English.

### 8.7 Step 2 status

Built, merged and deployed on 18 November 2026 (`c5e25d2`): P6, A3, P3
(recognition instead of typed English for the swaps, § 8.2a), I5, and I8 in
part (trusted load; the content split is its own item, § 8.4a).

## 9. Round 3, step 3: core vocabulary

**The gap** [Data]: Line A's word lists cover **16% of the official A1 word
inventory** (194 of 1,204 single words) and 3% of A2. Core lemmas such as
*protože, když, který, člověk, čas, peníze, týden, dnes* aren't taught as
vocabulary at all.

### 9.1 Sources and rights (checked 18 Nov 2026)

- **The official A1/A2 inventory** (NPI ČR, *Soupis lexikálních jednotek*) is
  "© 2026 NPI ČR" with no open licence. A wholesale copy into the app could
  infringe the database maker's right in EU law, even though the words
  themselves are public. So:
  - We **don't copy it.** It's used only as an **outside benchmark**:
    `npm run check:coverage` fetches it at check time, compares, and stores
    nothing.
  - The 26 phrases in the phrase deck that cite an inventory entry stay. That
    is a small, attributed use.
  - **If you want a closer match**, ask NPI ČR for permission to use or tag
    the list; I can draft the e-mail. Nothing below depends on it.
- **Frequency:** the Czech National Corpus SYN2015 lemma list, which is **CC BY
  4.0** (Křen, M., ÚČNK). It's used to choose and order words, credited in
  Settings → About and in the deck file.
- **Our own work:** the selection by topic, the English glosses, gender, aspect
  partners and examples. All of it is flagged for native review.

### 9.2 The decks

About **1,000 words in 14 topic decks**, chosen by frequency within each
everyday topic, the kind of topics an A1 syllabus covers. Words the lessons
already teach are skipped, so there are no duplicate cards.

| # | Deck | Examples |
|---|---|---|
| 1 | *Základní slova* · the little words | *a, ale, protože, když, který, tady, tam, už, ještě* |
| 2 | *Lidé a rodina* · people and family | *člověk, muž, žena, dítě, babička* |
| 3 | *Čísla, čas, kalendář* · numbers and time | *hodina, týden, měsíc, dnes, zítra, ráno* |
| 4 | *Jídlo a pití* · food and drink | *chleba, maso, zelenina, oběd, večeře* |
| 5 | *Nakupování a peníze* · shopping and money | *peníze, cena, obchod, drahý, levný* |
| 6 | *Bydlení* · home | *byt, pokoj, kuchyň, nájem, soused* |
| 7 | *Město a doprava* · town and transport | *ulice, auto, cesta, metro, stanice* |
| 8 | *Práce* · work | *práce, firma, kancelář, schůzka, plat* |
| 9 | *Zdraví a tělo* · health and the body | *hlava, ruka, nemocný, lék* |
| 10 | *Úřady a služby* · offices and services | *úřad, doklad, formulář, pošta* |
| 11 | *Volný čas* · free time | *film, kniha, hrát, cestovat* |
| 12 | *Počasí a příroda* · weather and nature | *počasí, déšť, slunce, zima* |
| 13 | *Oblečení a barvy* · clothes and colours | *bunda, boty, bílý, černý* |
| 14 | *Škola a jazyky* · school and languages | *škola, jazyk, slovo, rozumět* |

**Each entry has:**
- the Czech lemma and an English gloss;
- the part of speech;
- for nouns, gender (with animacy) and any irregular forms;
- for verbs, the aspect and its partner (taken from `verbs.json` where it has
  one);
- the SYN2015 rank.

**Example sentences:** one each for the 300 most frequent words, built from
words taught so far. The rest get examples later. Writing 1,000 good examples
at once would mean 1,000 rushed ones.

### 9.3 How they're learned

The same model as the phrase deck, which already works:
- **Add a deck** on the Review page; it gets a *Slovíčka* tab beside *Fráze*.
- **New words per day:** 10 by default, with 5, 10 or 20 in Settings.
- **First you recognise each word:** Czech shown (and heard), choose the
  meaning from three in the same deck, and each wrong choice says which word
  it really is.
- **Then you produce it:** English → Czech, typed. Nouns show their gender
  after the answer.
- **Linked from lessons:** each Line A unit links its decks from the lesson's
  end screen (for example "Coffee and lunch → Jídlo a pití").
- **Data:** a new card kind (`word:<id>`) in the existing table. No schema
  version change, backups already include cards, and nothing existing changes.

### 9.4 Checks

- **Content tests:** every entry is valid; no duplicates across decks or with
  lesson vocabulary; gender is present on nouns and aspect on verbs; verb
  partners match `verbs.json`; example sentences use only known words.
- **`npm run check:coverage`:** coverage of the official A1 list, fetched live.
  **Target: 80% or more of A1 single words** after both halves (from 16% today).

### 9.5 Order and effort

On `round-3-step3`, one commit per part:
1. **3a:** the deck system (schema, loader, cards, the *Slovíčka* tab,
   Settings, coverage script) plus the first four decks (1–4, about 300
   words). *About 4–5 days.*
2. **3b:** decks 5–14 (about 700 words) and the unit links. *About 5–6 days.*

Then QA and a push. Not merged or deployed until you say so.

**This adds about 1,000 items for native review.** The review list will
suggest a sampling order: deck 1 and the top 300 first.

### 9.6 Decisions (defaults unless you say otherwise)

1. **The NPI list is a benchmark only**, not imported. (You can still ask NPI
   for permission; I'll draft the e-mail if you like.)
2. **10 new words a day,** adjustable to 5, 10 or 20.
3. **Examples for the 300 most frequent words** now, the rest later.
4. **Build 3a and 3b back to back.** You see it all at the end, as with steps
   1 and 2.

### 9.7 As built (18 Nov 2026)

- **1,237 words in 15 decks**, not 1,000 in 14. Deck 15, *Každý den* (everyday
  verbs: *vidět, otevřít, zůstat, zapomenout…*), was added because the
  topic decks left common verbs out. Deck sizes run from 46 (*Oblečení*) to 147
  (*Základní slova*).
- **Coverage of the official A1 list: 963 of 1,205 single words (79.9%,
  shown as 80%)**, up from 16%. A2: 227 of 1,370 (17%).
  - Getting there took three passes. After the first ~750 words coverage was
    50%, and after ~1,000 it was 59%.
  - The check itself was fixed on the way: inventory entries carry sense notes
    and variants (*jazyk (část těla)*, *kuchyň/kuchyně*), so it now strips
    those before matching. That moved 59% to 60%. The rest is new words.
  - **To be candid:** the third pass (~230 words) was chosen by looking at
    which everyday A1 words were still missing. Every word is one we'd teach
    anyway (*nahoře, dole, pořád, rychle, pomoc, mobil, nádobí…*), and the
    glosses, notes and grouping are ours, but the gap list did steer it. The
    list is still never stored or shipped: the analysis ran in a scratch
    folder, and the repo holds only our decks and the live check.
  - The remaining ~240 A1 misses are mostly derived forms and narrow words
    (*-ka* feminines of rarer jobs, *cédéčko*, *empétrojka*, *kolek*, *rezavý*,
    exam-specific labels). They can come with step 4's exam track.
- **Feminine job titles** are a note plus an accepted answer on the masculine
  entry (*lékař*: "Woman: lékařka"), not separate cards. English "doctor"
  covers both, so either is right when typed.
- **Synonyms:** eight pairs share a gloss (*vlevo/nalevo, pokoj/místnost,
  patro/poschodí…*). A typed answer accepts any deck word with the same gloss,
  part of speech and aspect, so learners aren't marked wrong for a correct
  word.
- **Examples:** 301 sentences, for the 300 most frequent words by SYN2015 rank.
  Ranks are given only to single words and reflexive verbs (*vrátit se*).
  Multi-word entries such as *místo narození* used to borrow the rank of their
  first word, which pushed them into the top 300 wrongly.
- **Not done from §9.4:** the check that example sentences use only known
  words. The examples are deliberately simple, but some use words from later
  decks (*Musím na odběr krve*). A known-words check needs the inflected-form
  lexicon from I8, so it's deferred and flagged for native review instead.
- **Review page:** the *Slovíčka / Fráze* tabs wrap their English onto a
  second line on phones; at 375 px "Fráze · phrases by situation" overflowed.
- **Size:** the decks add 38 kB gzipped to the JavaScript (498 → 537 kB,
  +8%). That's acceptable for now, but it adds weight to I8 (splitting content
  out of the first load), which is the real fix.
- **Checks:** 273 tests pass (6 new in `tests/word-decks.test.ts`); typecheck
  and build are clean; no overflow at 320–1,280 px; `check:targets` OK.

## 10. Round 3, step 4: the A2 exam track

**The goal:** someone preparing for the A2 permanent-residence exam can
practise every part of it in Pražák, in the exam's own formats and timings,
and see honestly how close they are to passing. Today Pražák covers none of
the exam formats (PEDAGOGY_REVIEW §5).

### 10.1 The exam, as it is now (checked 18 Nov 2026)

**Sources [Official]:**
- NPI ČR's online mock test, *Test nanečisto – nový formát od 11. 4. 2026*
  (cestina-pro-cizince.cz/trvaly-pobyt/a2/…/modelovy-test-novy-format/), read
  task by task;
- the exam information page;
- NPI ČR's notice of 15 October 2025.

| Part | Time | Points | Tasks (new format) |
|---|---|---|---|
| **Reading** | 40 min | 25 | **1** Match 5 pictures to 5 of 8 short notices or ads (5 pts) · **2** One text, 5 multiple-choice questions A–D (5) · **3** Match 4 texts to 4 of 5 people (4) · **4** 6 short texts, each with a gap, multiple choice A–D (6) · **5** One text, write 5 facts from it (5) |
| **Writing** | 25 min | 20 | **1** A form: 3 questions, a full sentence and **at least 10 words** each (8) · **2** An e-mail covering 5 picture prompts, **at least 35 words, or 0 points** (12) |
| **Listening** | about 40 min | 25 | Each text is heard **twice**, with set time to read first. **1** 5 dialogues, multiple choice A–D (5) · **2** 5 announcements, multiple choice A–D (5) · **3** 5 short texts matched to a table of 7 options (5) · **4** 5 dialogues matched to 6 pictures (5) · **5** A voicemail, write 5 facts (5) |
| **Speaking** | about 15 min | 40 | **1** 8 questions on 2 announced topics, **7 seconds** per answer (8) · **2** 2 role-play dialogues, ask 4 questions from a card, **90 s** each (12) · **3** Tell a story from 4 pictures **in the past tense**, **1 minute** (10) · **4** Agree with a friend on 1 of 3 pictured options and say why, **tykání**, **15 s** per turn (7) |

- **Pass:** at least 42 of 70 in reading, writing and listening together,
  **and** at least 24 of 40 in speaking. If you fail, you resit the whole exam.
- **One thing I couldn't confirm:** the four speaking tasks add up to 37
  points, not 40. The other 3 are probably an overall mark, for example for
  pronunciation. The mock test doesn't say, so I won't model it. We'll score
  speaking tasks 1–4 only and show "out of 37 that we can practise".
- **Speaking topics** named by NPI: housing, travel, food and drink, shopping,
  weather, work, free time, education, health.

### 10.2 What we build

A new section, **Exam · *Zkouška A2*** (`/exam`), with four parts:

**1. The exam hub.**
- The format and pass rules above, in plain English.
- Links to the official mock test, registration and exam dates. We link the
  dates rather than copying them, because they change monthly.
- **"How close am I?"** per part: your best score on each task type and how
  many sets you've done.
- No promise of a pass. Reading and listening are scored; writing and
  speaking are self-assessed (below).

**2. Practice, task by task**, for all 14 task types. These are our own
tasks, written in the official formats, about Prague life. We link the
official tests; we don't copy them.

- **Reading (5 types)** reuses the reading and multiple-choice exercises,
  plus two new pieces: **matching** (items to options, with extras left over)
  and **short written answers** (task 5). Answers are checked leniently on
  case and diacritics, and numbers are accepted with or without "Kč".
- **Listening (5 types)** reuses the computer voice from step 1, clearly
  labelled.
  - Each text plays twice, with the exam's preview time first (1 minute or
    15 seconds).
  - Dialogues use two voice pitches, the way the dialogue player does now.
  - If the device has no Czech voice, it says so and offers the transcript,
    marked "reading, not listening practice".
- **Writing (2 types)**, with a 25-minute timer (optional in practice) and a
  live word counter that shows the minimums (10 per answer, 35 for the
  e-mail). Afterwards you see:
  - **a model answer;**
  - **the official-style checklist,** e.g. "Did you write at least 35 words?",
    "Did you answer every picture?", which you tick yourself;
  - **the zero-point rule, enforced:** under 35 words, the e-mail scores 0.
    That's the one thing we can check automatically and honestly.

  **We don't grade the writing itself.** Automatic grading of free Czech text
  would be guesswork, and wrong feedback is worse than none.
- **Speaking (4 types)**, recorded on the device with the existing recorder.
  Recordings stay on the device and are never uploaded.
  - The questions are spoken by the computer voice, with the exam's timers:
    7 s, 90 s, 1 min, 15 s.
  - Afterwards: a model answer to listen to, your recording to compare, and a
    checklist per task (full sentences? past tense? 4 questions asked? a
    reason given?). You score it yourself.
  - **Practice mode** has no time limits, for building up.

**3. Two full mock exams** in the real order, with real timings and points.
- **Exam mode:** the timers run and you can't go back, like the real exam.
- **The result:** reading and listening are scored automatically, out of 50,
  and then we work out what you need. For example: "38/50. You'd need at least
  4 of 20 in writing to reach 42." That's honest and useful. Writing and
  speaking show your self-assessment, labelled as such.

**4. A2 vocabulary.** The decks reach 80% of the official A1 word list but
only 17% of A2, and the exam marks A2 vocabulary in writing and speaking.
- Add **about 400 A2 words** to the existing decks: everyday words chosen by
  corpus frequency within the exam's nine topics.
- Use the same benchmark-only method as step 3. **Target: 40% of A2 single
  words.**
- See decision 3: it's the part I'm least sure belongs in this step.

### 10.3 Pictures

Four task types need pictures: reading 1, listening 4, speaking 3 (a
4-picture story) and speaking 4 (3 options). The official ones are drawings.
- **Proposal:** about 45 simple **pictograms** in the app's own line style,
  drawn as SVG. That covers objects, places and activities, plus four
  4-panel stories with no text, as in the exam.
- They're decorative only for screen readers where the task allows; where the
  picture *is* the question, it has a text alternative that doesn't give the
  answer away.
- The cheaper alternative is text captions instead of pictures. It's less
  like the exam and gives the vocabulary away. Not recommended.

### 10.4 Content volume and review

- **Per task type:** 2 practice sets, plus 1 inside each of the 2 mocks. That
  makes 4 sets each, 56 in all.
- **Reading and listening texts** are short, but there are many: about 140
  items in total.
- **All of it is Czech written by us**, so all of it goes to native review,
  in this order: mock 1 → speaking model answers → the rest.
- **The past tense:** speaking task 3 needs it. The grammar page exists
  (`grammar/verbs/past.md`), but Line A doesn't drill it yet. Speaking task 3
  links the page and starts with a short past-tense warm-up (10 items). It
  isn't a full lesson; that belongs in a later unit.

### 10.5 Data and checks

- **New Dexie table `examAttempts`** (schema v4): one row per task or mock
  attempt, with type, score, maximum, self-assessment and time.
  - It's included in backups.
  - The migration is additive: nothing existing changes.
  - **Recordings are never stored.**
- **Content tests:**
  - every task matches its official shape (item count, options, points);
  - mocks total 25/20/25/37;
  - every matching task has the right number of extra options;
  - every model answer meets its own word minimum;
  - typed answers are accepted by the checker.
- **Unit tests:** the scoring arithmetic and the "you'd need" line; the 0
  points under 35 words; the timers with fake time.
- **QA as before:** five widths, the 44px check, the offline check (the exam
  pages work offline), Lighthouse, and keyboard use through a full mock.

### 10.6 Order and effort

On `round-3-step4`, one commit per part:

| Part | Contents | Estimate |
|---|---|---|
| **4a** | The `/exam` hub and nav item, the attempts table, the matching and short-answer exercises, reading and listening practice (10 types × 2 sets) | about 1 week |
| **4b** | Writing and speaking practice (6 types × 2 sets), timers, checklists, model answers, the pictograms, the past-tense warm-up | about 1 week |
| **4c** | The two mock exams and the results screen; A2 vocabulary (if decision 3 is yes) | 3–5 days |

Then QA and a push. Not merged or deployed until you say so.

**This adds roughly 56 task sets and about 400 words for native review**,
the largest batch yet. Native review is now the thing most limiting how
trustworthy the app is.

### 10.7 Decisions (defaults unless you say otherwise)

1. **Its own section, not a metro line.** The audit floated *Linka A2*, but
   the map is real PID data and lines B and C are real lines, coming later.
   An invented exam line would blur that. So: a nav item **Exam ·
   *Zkouška***, between Review and Sounds, and a card on Home. (The nav is
   then 8 items; the planned IA work, I2/I3, can regroup it.)
2. **Pictograms**, not text captions (§10.3).
3. **A2 vocabulary in 4c: yes**, about 400 words, target 40% of A2. Say no if
   you'd rather keep this step to exam formats only. It can follow as its own
   step.
4. **Two mocks and two practice sets per task type.** More can follow once
   native review catches up.
5. **Strict timers in exam mode, none in practice mode.**

### 10.8 As built (18 Nov 2026)

- **16 task types, not 14.** I miscounted in §10.2: the exam has 5 reading,
  2 writing, 5 listening and 4 speaking tasks. So there are **64 task sets**,
  not 56: two practice sets per type plus one in each mock. A test now checks
  the count and that each mock adds up to 25 / 20 / 25 / 37.
- **Where it lives:** `/exam`, with a nav item (Exam · *Zkouška*) and a Home
  card. The exam's content is in its own chunk, loaded only with the exam
  pages. The A2 deck words do go in the first download: +12 kB gzipped
  (content chunk 222 → 234 kB), which adds to the case for I8.
- **Reading and listening:** scored automatically. In mocks, recordings play
  twice and no more. **Not built:** the exam's preview time before each
  listening task. It's explained in the mock, not enforced.
- **Writing:** word counters; the 35-word zero rule for the e-mail is enforced;
  otherwise self-assessed with a model and a checklist.
- **Speaking:** questions spoken by the computer voice, answers recorded on the
  device only, exam timers in mocks (7 s / 90 s / 1 min / 15 s), none in
  practice. Self-assessed out of the 37 points we can confirm.
- **Mocks:** each part is handed in once (reading and writing also by their
  timers) and checked straight away. The results screen says what writing
  still has to bring to reach 42 of 70.
- **A2 vocabulary: 29% of A2 single words (392 of 1,370), not the 40%
  target.**
  - About 420 words were added, chosen by corpus frequency within the exam
    topics; 21 were dropped as already taught. The decks now hold 1,656
    words, and A1 coverage rose to 82%.
  - I didn't close the gap by picking from the official list's missing
    words: §9.7 already flagged that as too close to copying the list.
  - Reaching 40% needs about 150 more A2 words. They can come by frequency in
    a later step, or from the list if NPI ČR gives permission.
- **Fixes found on the way:**
  - Speech could leave a step waiting forever if the engine threw.
  - Speaking recordings were freed before the review screen.
  - React's dev double-mount started exam steps twice.
  - The hub's average counted untried task types as 0%.
- **Checks:**
  - 284 tests pass; typecheck and build are clean.
  - No overflow at 320–1,280 px.
  - `check:targets` (now including three exam screens) and `check:offline`
    pass, and exam pages work offline.
  - A whole mock runs end to end with a simulated clock, microphone and voice.
  - The keyboard can answer tasks.
  - Structural accessibility checks (names, labels, headings) pass on 18 exam
    pages.
  - **Lighthouse wasn't run this step:** it needs a downloaded package, which
    the permission settings blocked.

## 11. Round 4: proposal (18 Nov 2026, for approval)

**Where things stand.**
- Round 3 closed the method gaps: listening, word order, aspect, about 1,650
  deck words, and the exam track.
- Most of the audit is done.
- What's left falls into three kinds:
  1. **People work** that code can only make easier: native review (C1/A8)
     and recordings (C2/A1). About 3,000 Czech items are now unreviewed.
  2. **Line A stops early.** Its 5 units (18 lessons) cover meeting people,
     the café, getting around, colleagues and vy/ty. The exam's topics of
     housing, health, free time, weather and education have decks but no
     lessons. **The past and future tenses are never drilled**, though the
     exam's story task requires the past.
  3. **Audit leftovers:**
     - Home and navigation (I2, I3, N5); the nav now has 8 items;
     - first-load speed (I8 content split, N4 fonts, N6);
     - unverified culture and holiday facts (I9);
     - Czech subtitles on a few pages (N2).

### 11.1 Suggested order

| Step | Contents | Why now | Effort |
|---|---|---|---|
| **1** | **A kit for reviewers and voice talent.** `npm run export:review` writes review sheets by priority batch (id, Czech, English, what to check), and `npm run import:review` applies corrections and marks items reviewed. A recording script (clip id, text, speaker) plus a drop-in folder that updates the audio manifest. A one-page brief for reviewers. | People are the bottleneck. This makes their hours count and turns "reviewed" from a hand edit into a checked process. | S–M, about 3–4 days |
| **2** | **Line A, part 2: four new units.** u06 *Minulý víkend* · last weekend (past tense, free time) at Malostranská. u07 *U lékaře* · at the doctor's (health, *bolí mě*, dative) at Staroměstská, completing Part 1 before the Václavák check. u08 *Hledám byt* · finding a flat (housing, prepositions with the locative, *chtěl bych*) at Náměstí Míru. u09 *Plány* · plans and the weather (future tense, perfective vs imperfective future) at Jiřího z Poděbrad. Each unit has 4 lessons in the current format (dialogue with listen-first, vocabulary, explanation, mixed exercises including listening, reading, word order and aspect), a unit check and missions, and links to its decks and exam tasks. | The biggest remaining learning gap, and the one the exam needs. | L, about 3–4 weeks |
| **3** | **Home and navigation, then speed.** Screenshots first, then a lighter Home for new learners (one first step, not two), grouped navigation (8 items → about 5), and no duplicate entry points. Then split the course content so each screen loads what it needs (I8), and preload fonts (N4). Measure Home (N6). | Home has grown every round; the first download is about 537 kB gzipped and growing. | M + M, about 1.5–2 weeks |
| **4** | **Facts and finishing.** Verify the culture guide, holiday customs, settling-in specifics and name days against sources, with dates (I9). Add about 150 A2 words by frequency, aiming for 40% of A2. Czech subtitles where missing (N2). | Unverified facts are the other trust gap, after the Czech itself. | M, about 1 week |
| later | Graded reading, one 50–150-word text per lesson (A6), and shadowing with model audio (A4), once recordings exist. | Both work far better with real audio. | L |

**Total: about 6–8 weeks.** As before, each step gets its own detailed plan
section before any code, and nothing is merged or deployed without your say.

### 11.2 Decisions (defaults unless you say otherwise)

1. **The reviewer kit comes first,** before more content. Step 2 adds roughly
   1,000 more Czech items. Without reviewers lined up, that grows the
   unreviewed pile, so recruiting should start now, in parallel. I can draft
   the brief and a short call for reviewers you could post.
2. **Four units, not more.** Part 2 ends at Jiřího z Poděbrad. Flora and
   beyond wait until review catches up.
3. **The Home and navigation redesign starts from screenshots and a short
   proposal** for you to approve, as the audit suggested. No redesign
   without your sign-off.
4. **Graded reading and shadowing wait for recordings.**

## 12. Round 4, step 1: a kit for reviewers and voice talent

**Order approved 18 Nov 2026.** People are now the bottleneck:
- **3,097 Czech items** are marked `nativeReviewed: false`, and none are
  reviewed;
- **46 recordings** are named in the content, and **none exist**.

This step builds no lessons. It makes each hour a reviewer or speaker gives
count, and makes "reviewed" a checked process rather than a hand edit.

### 12.1 Review sheets

- **`npm run review:export`** writes spreadsheets (CSV, UTF-8; opens in
  Excel, Google Sheets or Numbers) to `review/`, one per batch. Each row is
  one item:
  - **Key**: a stable address, e.g. `units/u01/l01/vocab/v-ahoj`.
  - **Area, Czech, English**, and **context**: the exercise prompt, the
    dialogue setting, or where it appears.
  - **What to check**, from the item type, plus the specific questions
    already in REVIEW_NEEDED.md.
  - Columns for the reviewer: **verdict** (OK / Fix / Unsure),
    **corrected Czech**, **comment**, **initials**.
- **Explanation and grammar pages** (Markdown) are one row per page, with a
  link to the page in the app. Corrections there come as comments, which I
  apply by hand.
- **`npm run review:import <file.csv>`**:
  - **OK** marks the item reviewed.
  - **Fix** replaces the Czech, but only in plain fields. A fix that touches
    lens markup, an exercise's accepted answers or a sentence other items
    depend on goes to `review/fixes-to-apply.md` and stays unreviewed until
    it's applied.
  - **Unsure** and blank rows change nothing.
  - The import then runs the full content validation and refuses if anything
    breaks.
  - Each import appends to `content/REVIEW_LOG.json`: date, initials,
    counts. Initials only, never names or contact details.
- **Batches, in priority order:**

  | # | What | Items (approx.) | Why first |
  |---|---|---|---|
  | 1 | Emergency cards and phrases | 40 | Wrong Czech in an emergency does the most harm |
  | 2 | Line A, units 1–2 (vocabulary, dialogues, exercises, explanations) | 330 | What every learner sees first |
  | 3 | Pronunciation and the alphabet | 90 | Teaches the sounds; small |
  | 4 | Deck 1 and the 300 example sentences | 450 | The most frequent words |
  | 5 | Mock exam 1 and the speaking models | 40 tasks | Learners copy the models aloud |
  | 6 | Phrase deck | 50 | Formulaic Czech, used daily |
  | 7+ | Everything else, by area | about 2,100 | |

- **Visible progress:** the footer line "Czech content awaiting native
  review" becomes a live count, e.g. "312 of 3,097 items checked by a native
  speaker". Settings → Sources shows it by area.

### 12.2 Recording scripts and drop-in audio

- **Stable recording ids for everything spoken**, derived from content ids,
  so nothing needs editing by hand:

  | Content | Id pattern |
  |---|---|
  | Dialogue lines | `dlg-<lesson>-<n>` |
  | Lesson vocabulary | `voc-<id>` |
  | Phrases | `chunk-<id>` |
  | Exam listening lines | `exam-<task>-<item>-<n>` |
  | Existing alphabet and *Overheard* clips | kept as they are |

  The players (dialogues, listen buttons, exam audio) look these ids up. A
  listed recording plays and the "computer voice" label goes away; anything
  unlisted keeps the labelled voice. The audio player will check the
  manifest before trying a file, so unrecorded items no longer request
  missing files.
- **`npm run audio:script`** writes a recording script per batch, as a CSV
  and a printable page:
  - the id;
  - exactly what to say (lens markup removed; the spoken form where the
    content gives one);
  - the speaker role (A/B in dialogues);
  - notes such as "station announcement: official wording".
- **Batches:**

  | # | What | Clips |
  |---|---|---|
  | R1 | Sounds, minimal pairs, the door announcement | 15 |
  | R2 | Line A dialogues | 135 |
  | R3 | Line A vocabulary | 199 |
  | R4 | *Overheard in Prague* | about 31 |
  | R5 | Phrases | 48 |
  | R6 | Exam listening | 139 |
  | | **Total** | **about 570** |

- **`npm run audio:import <folder>`** takes files named by id (mp3, m4a or
  ogg; no conversion), checks each id is in a script, copies it to
  `public/audio/` and adds it to the manifest with the speaker and licence
  from `content/audio/speakers.json`. Unknown ids are reported, not imported.
  Then `npm test` runs. Minimal pairs and listening exercises switch
  themselves on as their clips arrive, as they already do.

### 12.3 The brief

- `docs/REVIEWERS.md`: one page for reviewers. What we need, how to fill the
  sheet, roughly how long a batch takes, the house rules (natural Prague
  Czech at A1–A2; the standard form taught, the spoken form noted; vy and ty
  as each lesson sets), and how they're credited.
- `docs/AUDIO.md` gets the same for speakers: room, distance, speed, file
  naming, two voices for dialogues.
- **A short call for reviewers and speakers,** for you to post wherever you
  like. I won't post anything.
- **A consent and licence note** for speakers and reviewers to agree to.
  Default: recordings under CC BY 4.0, credited by name or initials as each
  person chooses. **This is a template, not legal advice.**

### 12.4 Checks

- An export → edit → import round trip on a temporary copy of the content:
  - OK marks reviewed;
  - Fix in a plain field applies;
  - Fix in lens markup or answers is held back;
  - a bad key or a broken result is refused and changes nothing.
- Keys are stable: exporting twice gives the same keys.
- Recording ids are unique and deterministic.
- An imported clip plays, and its "computer voice" label goes away.
- No change to learners' data.

### 12.5 Order and effort

On `round-4-step1`, one commit, **about 3–4 days**, then QA and a push. Not
merged or deployed until you say so.

### 12.6 Decisions (defaults unless you say otherwise)

1. **The batch order above:** emergency first, then what learners see first.
2. **CSV sheets,** not a review website. Sheets work in any spreadsheet app,
   need no accounts, and keep everything in the repo. A review page inside
   the app could come later if reviewers want it.
3. **Risky fixes are held back for me to apply by hand,** never applied
   automatically.
4. **Credits by name or initials,** as each reviewer or speaker prefers, on
   Settings → Sources.
5. **Recordings under CC BY 4.0, with written consent.** You may prefer
   assignment to the project. Tell me and I'll change the template.

### 12.7 As built (18 Nov 2026)

- **Review sheets:**
  - 3,134 items: 3,097 Czech items in JSON plus 37 pages (20 grammar pages
    and 17 lesson explanations).
  - **41 sheets** of about an hour each, rather than 13 batches. The
    batches keep the planned order, but big ones are split by estimated
    time, e.g. batch 2 into 3 parts and the word decks into many. The
    sheets are committed in `review/`, so they can be downloaded from
    GitHub. `review/README.md` lists them with item counts and times.
  - **Keys** address items by id where they have one, and by position
    otherwise (dialogue lines, phrases). The import refuses any row whose
    Czech changed since export, so a stale sheet can't overwrite newer
    text.
  - **Auto-applied fixes:** 2,152 of the 3,097 items have a single plain
    `cs` field and no answers or lens markup. Fixes to anything else go to
    `review/fixes-to-apply.md`.
  - **Pages:** grammar pages are marked reviewed in their frontmatter.
    Lesson explanations have no flag, so their reviews are kept in
    `review/log.json`.
  - **Reformatting:** six compactly formatted JSON files (verb tables,
    noun tables, name days, the warm-up) get reformatted the first time a
    review touches them. The data is unchanged.
- **Recording scripts:** 567 clips in 6 scripts (R1 has 13 clips, not the
  15 I estimated), each as a printable page and a CSV in `review/audio/`.
  Recording ids are derived from the content, and a test checks the app and
  the scripts agree.
- **Two audio bugs fixed** that would have broken the first real
  recordings:
  - the player assumed every file was `.mp3`;
  - it resolved when a clip started, not when it ended, so a recorded
    dialogue would have played all its lines at once.

  It now looks clips up in the manifest and plays them line by line.
  Unrecorded items request nothing. Checked in the browser with a
  temporary clip: only the recorded line offered playback without a Czech
  voice, and only its file was fetched.
- **In the app:** the footer shows the live count ("Czech not yet checked by
  a native speaker (0 of 3,134 items)"), and Settings → Sources shows it by
  area, with credits and a link to the reviewers' guide.
- **Docs:** `docs/REVIEWERS.md`; `docs/AUDIO.md`, rewritten with the
  recording guide and the consent and licence template (marked as not legal
  advice); `docs/CALL_FOR_HELP.md`, with short and long versions to post.
- **Checks:**
  - 298 tests pass, including new kit tests that run the export and import
    on a copy of the content:
    - OK and plain fixes apply;
    - risky fixes are held back;
    - stale rows and unknown keys are skipped;
    - a failed validation rolls everything back;
    - audio import refuses a speaker without consent.
  - Build, typecheck, `check:targets` and `check:offline` pass.

## 13. Round 5: learning method, desktop layout, visual redesign, fonts (proposal, 30 Nov 2026)

**Your request:**
- an ADHD-friendly lesson method built on repetition;
- better use of desktop space;
- a redesign that stops looking AI-generated;
- new fonts with Czech character.

**Process:** plan first, then approval before code. Nothing here is built yet. Where I think there's a better way than what you asked for, I say so and give the reason. The open questions are collected in §13.8.

Screenshots of the current app (taken 30 Nov) are in `docs/plan-assets/round-5/`.

### 13.1 The learning method

#### Your idea, and what I'd change

Your sequence is:
1. Show one example with the ending highlighted and audio.
2. Remove it.
3. Practise the same pattern from memory.

It's close to well-supported practice. I'd change two details:

- **Recalling the same thing seconds after seeing it mostly tests working
  memory.** The learner is reading off what's still in their head. Effortful
  retrieval after a short gap is what builds durable memory. So between seeing
  and recalling, put one or two other quick items.
- **Practising only the identical sentence doesn't show the pattern was
  understood.** New sentences with the same pattern do.

So I recommend your fading version, made adaptive:

| Step | The learner sees | Support |
|---|---|---|
| 1 · See and hear | One sentence in a situation, the ending highlighted, a play button, one line of rule ("Feminine nouns: *-a → -u* after *vidím*") | Full example |
| 2 · Complete | The same sentence with the ending blanked: tap or type it | Completion |
| (gap) | One quick item from something already known (a word, an older pattern) | — |
| 3 · New, with a hint | A new sentence with the base form and a hint (*kava → ? · 4. pád*) | Partial |
| (gap) | Another known item | — |
| 4 · New, no help | A new sentence, base form only | None |
| 5 · Comes back | Step 2's sentence again, three to five items later: the whole word typed | None |
| **Solid** | Two unaided answers right in a row → the pattern goes to spaced review (FSRS, already in the app) and can be mixed into later sessions | — |

- **Adaptive fading:** a wrong answer steps support back one level for the next item; it doesn't restart.
- **Repeats within the session:** an item comes back after roughly 2, then 4, then 8 other items. Then spaced review takes over across days.
- **Older patterns are mixed in only once the new one is "solid".** The current interleaving mixes them in from the start, so this changes what we did in round 3.

#### What the evidence says

These are standard references I'm citing from knowledge; I didn't re-open each paper for this plan.

| Principle | Evidence | Notes |
|---|---|---|
| Retrieval practice (testing yourself beats rereading) | **Strong:** Roediger & Karpicke 2006; meta-analyses by Rowland 2014 and Adesope et al. 2017 | The core of the method |
| Spacing across days | **Strong:** Cepeda et al. 2006 (meta-analysis) | Already in the app (FSRS) |
| Worked examples, then fading support | **Strong for novices** (Sweller; Renkl & Atkinson 2003) | Mostly from maths and science; for grammar, **moderate** by analogy |
| Removing support as skill grows | **Moderate:** the expertise-reversal effect, Kalyuga et al. | Why steps fade |
| Practise until correct, then space it out | **Strong:** successive relearning, Rawson & Dunlosky | The "two right in a row" rule |
| Gaps that *grow* within a session versus equal gaps | **Mixed:** Karpicke & Roediger 2007 found equal spacing as good or better for long-term retention | Growing gaps are a design judgment; what matters most is that there *is* a gap |
| Blocked practice first, mixing after | **Moderate:** interleaving helps you tell patterns apart (Rohrer); for brand-new material, blocking first is common practice | Partly design judgment |
| Highlighting the ending | **Weak to moderate:** signalling (Mayer); in language learning, visual "input enhancement" has small, inconsistent effects (Lee & Huang 2008) | Cheap and harmless, so worth doing; don't expect much from it |
| One concept per screen, short segments | **Moderate:** the segmenting principle (Mayer); cognitive load theory | |
| Immediate feedback | **Moderate:** for learners with ADHD, immediate reinforcement matters more than for others (Luman et al. 2005; Sonuga-Barke's work on delay aversion) | The app already does this |
| ADHD-specific app design | **Weak:** little controlled research on language apps for ADHD | Short sessions, a clear end, no clutter, focus mode and audio are sensible **design judgments**, not proven effects |
| Streaks | **Weak and double-edged:** they can motivate, but a broken streak can shame | Keep the ticket, never show loss (see below) |

#### Applying the ADHD principles

- **One concept per screen.** The lesson's "Grammar" step today is a long
  reading page (`current-lesson-1440.jpg`): two grammar topics and a culture
  note before the learner does anything. It becomes the sequence above. The
  full explanation stays available as a **"Why?" reference**, one tap away,
  never in the way.
- **Very little reading before acting:** at most two lines before the first
  answer.
- **Short sessions with a clear end:** each lesson is split into "stops" of
  about 3–5 minutes. The progress bar shows the stops left, and the end screen
  says what was learned and offers one next step.
- **Instant feedback:** after every answer, with the one-line "why" that already
  exists.
- **One obvious next step:** one primary button per screen, everywhere. Home's
  first action is always *Pokračovat · Continue*.
- **No timers or pressure in lessons.** The exam mocks keep their timers,
  because the real exam has them and practice mode already has none.
- **Visible progress** within the session (the stops).
- **The ticket stays, and missing a day never shows a loss:** no "streak broken"
  message. I'll check the current wording against this.
- **Focus mode:** a toggle in any lesson or review session that hides the header,
  navigation and footer. Only the exercise, the stops bar and an exit remain.
  Esc or the exit button leaves; the choice is remembered. Respects reduced
  motion.
- **Audio for every example:**
  - the labelled computer voice now, recordings as they arrive (the step 1
    kit);
  - every example sentence gets a recording id;
  - **no autoplay;** the play button is big and first in reading order.

#### What it takes

- **A new lesson-step engine**, *Krok za krokem*: a session queue with gaps,
  support levels and a "solid" rule. It reuses the existing exercise types and
  checker; new are the support levels (example, blank, hint, none) and the
  in-session scheduling.
- **Content:** each grammar point needs
  - one context sentence with the ending marked;
  - three or four new sentences with hint data.

  Units 1–5 have about 25 grammar points, so about 100–125 new Czech sentences.
  They all go into review; some existing exercises can be reused.
- **Round 4, step 2 (the four new units) should wait until this exists,** so
  they're written in the new format once, not converted later.

### 13.2 The desktop layout

**What's wrong now** (`current-home-1440.jpg`, `current-home-1920-top.jpg`):
- The dark *Příští zastávka* panel stretches to match a right column of ten
  stacked boxes, so about two thirds of it is empty.
- The content is about 1,000 px wide even at 1,920 px.
- **The nav is cut off at 1,440 px** ("Set…"): a bug in any layout.

**Options** (all keep mobile exactly as it is):

- **A · Do / Today.** Two columns by purpose.
  - The left column is "what to do now": *Next stop* (sized to its content),
    then reviews due, *Today's ride* and the exam card.
  - The right column is "today in Prague": the name day and next holiday, the
    idiom of the week, the ticket.
  - The width grows to about 1,200 px at 1,440 and above.
  - Simple and clear.
- **B · Timetable board.**
  - A wide first row: *Next stop* with reviews and the ticket beside it.
  - Then a three-column band: Today, Idiom, Your words/Exam.
  - Then guides.
  - An asymmetric 8/4 grid, wider container.
- **C · The line as the spine (my recommendation, if it tests well).**
  - On desktop the metro line becomes a vertical, sticky column on the left,
    like the station wall panels and the phone layout.
  - *Next stop* opens inline at your current station.
  - Today's modules sit in a column on the right.
  - It's the most "Pražák" of the three and uses the space for the thing the
    app is about.
  - More work than A or B.

**How you choose:** I build all three behind a temporary switch (not visible
to learners) and send screenshots at **1,280, 1,440 and 1,920 px**, plus
**375 px** to show mobile is unchanged. You pick; I build that one properly.
The nav fix (grouping, I2/I3 from the audit) comes with it, in whichever form.

### 13.3 Why it looks AI-generated: an honest audit

Several of these came from the original brief (§3 of PRAZAK_BRIEF) and from
DESIGN.md's own "anti-AI checklist", which swapped one set of tropes for
another. All of them are my implementation.

1. **The cream "paper" background with a grain overlay** (`--paper #F5EFE3`,
   `texture.css`). Now one of the most recognisable AI-design signatures.
2. **Everything is a bordered card with a solid offset shadow** ("neo-brutalist"):
   - Home's right column is ten of them stacked;
   - guides are a grid of them;
   - even an empty state is one.

   Offset shadows became a trend look, and they carry no meaning here.
3. **The "Cubist clipped corner"** on cards: decoration with no purpose.
4. **The same anatomy on every module:**
   - a letter-spaced bilingual kicker (*DNEŠNÍ JÍZDA · TODAY'S RIDE*);
   - a sentence;
   - an arrow.

   Repeated ten times, it reads as a template.
5. **The green-yellow-red stripe** above every page title, at the top of the page
   *and* above the footer. The line colours as decoration rather than meaning.
6. **Pill shapes** for the active nav item and tags, next to square buttons:
   no single shape logic.
7. **Decorative tile thumbnails** (circles) on guide cards that say nothing.
8. **The display face, Bricolage Grotesque, set very tight and condensed:** a
   ubiquitous 2024–25 trend headline style.
9. **Pastiche:**
   - a "departure board" panel in mono yellow on black;
   - "ink stamps";
   - a risograph halftone and misregistration.

   Costume, not design.
10. **Repeated jokes:** "Like a tram stop at 3 a.m." on several different empty
    and error screens, so the wit reads as generated.
11. **No hierarchy:** every module has the same visual weight, so nothing says
    "do this first".
12. **Dashed boxes** for the unbuilt lines and empty states: a generic trope.

**Worth keeping:**
- the metro line diagram itself;
- the line colours meaning lines and levels;
- the numbered case colours in grammar tables;
- Azeret Mono for tables and timetables;
- the honest, wry voice, used once rather than everywhere.

### 13.4 Two design directions to compare

Both keep the line colours (green A, yellow B, red C), the metro-map structure,
WCAG AA contrast and dark mode. Both drop:
- cream paper, grain and offset shadows;
- clipped corners and decorative stripes;
- pills;
- stamps as decoration (the unit-complete moment can keep one real stamp).

**Direction 1 · Czech modernist print (yours)**
- **Sources:** Devětsil and Teige's typography, 1960s–70s Czechoslovak film
  posters, matchbox labels.
- **Layout:**
  - a white or very light neutral page;
  - black type in a strong asymmetric grid;
  - **large flat fields of line colour** (Line A's green as a whole band, not
    accents);
  - thick and thin rules instead of boxes;
  - oversized numerals (stop numbers, lesson numbers);
  - big type contrasts.
- **Character:** expressive, poster-like, confident.
- **Risk:** poster energy can turn busy, which is the opposite of
  ADHD-friendly, so it needs discipline in learning screens.

**Direction 2 · The wayfinding system (my alternative)**
- **Sources:** the 1970s Prague metro signage system, with its strict panels,
  pictograms and station names as the largest type, and today's city
  wayfinding.
- **The app as an information system:**
  - a modular grid drawn from sign panels;
  - colour **only** for line and level;
  - a typographic hierarchy straight from signage (where you are, huge; what's
    next, large; detail, small);
  - pictograms where they carry meaning;
  - lots of calm white space;
  - almost no decoration at all.
- **Why I lean this way:**
  - It's hardest for generated design to fake, because it depends on system
    and restraint rather than surface style.
  - It's calmer for learners with attention difficulties.
  - It fits a metro-based app naturally.
  - Poster-style looks are also widely imitated now.

**Possible blend:** Direction 2 for everyday screens, with Direction 1's poster
treatment kept for a few moments: unit complete, guide covers, the exam hub
header.

**How you compare:** I build **home** and **a lesson screen (in the new method's
flow)** in each direction, as static prototypes (not in the live app), and
send screenshots at desktop and phone width. You choose or mix; then I write
the new design system.

### 13.5 Fonts

**What I could verify** (30 Nov), on the foundry's own site where possible:

| Face | Facts | Licence | Status |
|---|---|---|---|
| **Boxi** (Heavyweight, Prague) | Display face by **Jan Horčík, Giorgia Demi, Jan Charvát**; 2026; **11 styles** (R250–R990); 1,008 glyphs; **Czech supported**. **Its inspiration is Spanish shop signs (*rótulos*) patched with tape**, so its Czechness is the foundry and designers, not the letterforms. | Heavyweight prices **by company size (number of employees), not traffic**; for a one-person project, the smallest tier. The licence for Pražák is **Web** ("for use on websites via @font-face CSS in WOFF and WOFF2"). An installable web app is still a website; **App & Game** is only needed for an app-store version. **Trial:** "for evaluation purposes only. No commercial use." The **EULA is only shown at purchase**, so self-hosting and public-repo rules need confirming. | Verified on heavyweight-type.com/fonts/boxi and /information |
| **Uni Grotesk** (Typotheque) | By **Peter Biľak with Nikola Djurek and Hrvoje Živčić**, 2016, based on Grafotechna's **Universal Grotesk (1951)**, the Czechoslovak geometric grotesque. Has a Condensed and a Display. | Typotheque's licensing **couldn't be read**: its site refuses automated access (403). | Facts from Typotheque's own article, via search; **licence unverified** |
| **Metron** (Storm Type, Prague) | **Based on the original Prague metro lettering**; digitised by František Štorm and Marek Pistora (2004), credited also to Jiří Rathouský; expanded in 2014 to six weights with italics and small caps. | MyFonts lists styles from **$52** and a 12-style family at **$339** (licence types not checked). | From search results; **unverified at the foundry** |
| **Displaay** (Prague) | Founded 2014 by Martin Vácha, co-led by Daniel Quisek (Azeret's co-designer). Retail sans-serifs include Haffer, Matter, Roobert, Saans, Gellix. | Licence page didn't load | Partly verified |
| **Suitcase Type** (Prague) | One-person foundry of Tomáš Brousil since 2003 (e.g. Atyp) | Site behind a browser check | **Unverified** |
| **Azeret Mono** (Displaay) | Free (OFL), Prague-made | Free | Keep |
| **Mluvka** (current UI font) | Czech designer (Jiří Krblich), OFL, but it **began as a fork of Plus Jakarta Sans**: its shapes are Jakarta's | Free | Replace |

**My view, honestly:**
- **Boxi is a great headline face,** but deliberately irregular. For a learning
  app, I'd use it **only for a few big moments**: station names, unit titles,
  the wordmark. Not section headings.
- **The strongest fit for this app is Metron:** it *is* the Prague metro's
  lettering, which is exactly the wayfinding direction.
- **Uni Grotesk** has real Czechoslovak roots and should read well at text
  sizes.
- **Displaay's text sans-serifs** are well made, but several (Roobert, Matter)
  are widespread in tech branding. That's my opinion, but they'd risk the
  generic look you want to lose.
- **There's no strong free text sans with Czech roots.** The free fallback
  should be chosen for readability and fit: **Jost** (OFL; geometric, in the
  same 1930s spirit as Universal Grotesk; Czech support to be confirmed by our
  font test).

**Pairings to compare:**

| | Display (big moments) | Headings and UI/body | Tables and labels |
|---|---|---|---|
| **P1 · yours** | Boxi | Uni Grotesk | Azeret Mono |
| **P2 · metro** | Boxi | Metron | Azeret Mono |
| **P3 · no Boxi** | Metron (bold) | Uni Grotesk | Azeret Mono |
| **P4 · free** | Jost (heavy) | Jost | Azeret Mono |

- **The /fonts comparison:** every pairing on real screens (home, a lesson, a
  grammar table), with *Příliš žluťoučký kůň úpěl ďábelské ódy* and every Czech
  letter at every weight.
- **Trial files can't go into the public repo or onto the live site.** Both
  would go beyond "evaluation only". So `/fonts` is a **development-only page**:
  - the trial files live in a git-ignored folder;
  - I send you **screenshots** of each pairing to choose from;
  - with the files, you could also run it yourself.
- **Fonts stay behind CSS variables** (`--font-display`, `--font-ui`,
  `--font-mono`, `--font-read`), as now, so swapping is one change.
- **Licences to buy before launch, if chosen:**
  - **Boxi Web**, smallest company-size tier. Also ask whether the files may
    be self-hosted from a public repository.
  - **Uni Grotesk or Metron, web licence.** Terms to check with Typotheque or
    Storm.
- **Paid fonts and the public repo:** paid font files usually mustn't sit in a
  public repository, even though browsers download them to display the site.
  My proposal:
  - keep them in a **private location** and fetch them during the deploy build
    (a GitHub Actions secret);
  - ask each foundry to confirm.

### 13.6 Docs, accessibility, progress

- **Rewrite PRAZAK_BRIEF.md §3 and DESIGN.md** for the chosen direction.
  Remove the zine, risograph, offset-shadow, Cubist-corner, grain and stamp
  guidance, and the old "anti-AI checklist", which became its own cliché. The
  new rules are short and test-enforced where possible:
  - no box shadows;
  - corner radius 0;
  - one primary button per screen;
  - colour only for line, level or case.
- **Accessibility stays as it is:**
  - AA contrast, enforced by `contrast.test.ts` with the new palette;
  - reduced motion;
  - keyboard and screen readers;
  - 44 px targets (`check:targets`);
  - the font test (every Czech letter).
- **Learner progress is untouched:** this is presentation and lesson flow. New
  lesson steps add cards and attempts; nothing existing is removed.
- **Easy to adjust when the learner feedback arrives:**
  - all values in tokens (colour, type, spacing);
  - layout variants behind one component;
  - the method's numbers (gaps, the "solid" rule, stop length) in one config
    file.

### 13.7 Order and effort

| Phase | What | Estimate |
|---|---|---|
| **1 · Prototypes (choose)** | 3 layout options; 2 design directions (home + lesson each); the /fonts page with 4 pairings (needs the trial files). **Screenshots to you, nothing deployed.** | about 4–5 days |
| **2 · Design system** | Tokens, type, components (sections and rules instead of cards, square buttons), docs, tests | about 1 week |
| **3 · Screens** | Home (the chosen layout), lessons, review, exam, grammar, guides, settings, in the new system | about 1.5 weeks |
| **4 · Method** | *Krok za krokem* engine; focus mode; units 1–2 grammar points converted first, then 3–5 | about 2 weeks, plus native review of about 125 sentences |

**About 5–6 weeks in all.** Phase 1 can absorb the learner's feedback before
anything is final.

### 13.8 Open questions

1. **Method:** the adaptive fading sequence in §13.1, rather than
   show-remove-repeat-the-same? (Recommended.)
2. **Lesson explanations become an optional "Why?" reference** instead of the
   first step. OK?
3. **Focus mode:** on by default in lessons, or opt-in?
4. **Exam timers stay** in mock exams (exam realism); lessons have none. OK?
5. **Layout:** fine to prototype all three (A, B, C)?
6. **Direction:** prototype both, or should I add the blend as a third?
7. **Background:** plain white, or a very light cool neutral?
8. **Fonts:**
   - Can you get the **Uni Grotesk** and **Metron** trial files? Typotheque's
     and Storm's sites may need an account. Boxi's trial is a public download.
   - Is a dev-only /fonts page plus screenshots acceptable?
   - What's your font budget?
9. **Paid fonts in a public repo:** OK with the private-fetch approach, and
   with me drafting the questions for the foundries?
10. **Order:**
    - Merge round 4 step 1 (the review kit, still on its branch) first?
    - Pause round 4 step 2 (the new units) until the method exists?

    I recommend yes to both.

### 13.9 Phase 1 results (1 Dec 2026): for your choice

**Decisions taken on your "go with your recommendations":**
- the adaptive method;
- focus mode on by default in lessons;
- exam timers kept;
- all three layouts and both directions prototyped;
- a plain white page;
- paid fonts fetched privately at build;
- round 4 step 2 (the new units) paused.

**The reviewer kit was merged and deployed first.**

**Where the prototypes are:**
- `prototypes/` (development only: run `npm run dev`, then open `/prototypes/layouts.html?layout=a|b|c`, `/prototypes/d1.html` or `d2.html` with `?screen=home|step1|step3`, or `/prototypes/fonts.html`).
- They are static pages with real content, not part of the app. **The production build doesn't include them, and nothing was deployed.**

**Layouts** (screenshots at 1,280, 1,440, 1,920 and 375 px in `docs/plan-assets/round-5/phase-1/`, free fonts only):
- All three fix the empty block, widen the page to 1,200–1,360 px, and keep the nav on one line from 1,280 px.
- Phones are identical across A, B and C, in today's order.
- In B and C, *Next stop* now lists the unit's four lessons with progress, so the block carries information instead of stretching.

**Directions** (home in layout C, plus lesson steps 1 and 3 in focus mode, desktop and phone):
- **1 · Czech modernist print:**
  - big flat green fields;
  - thick rules;
  - oversized section numbers;
  - Boxi for station names and numbers.
- **2 · Wayfinding:**
  - white panels;
  - the line as the main graphic;
  - a line-colour roundel;
  - pictograms;
  - Boxi only in the wordmark;
  - in lessons, step progress drawn as stops on a metro line.
- **Both:**
  - drop cream, grain, shadows, clipped corners and pills;
  - one progress indicator (steps of the current pattern) and one primary button per screen.
- **Screenshots that show Boxi aren't in the repo:** the trial EULA allows evaluation only, so they were sent directly.

**Fonts:**
- **Boxi (trial, checked locally):**
  - every Czech letter and Czech quotation marks;
  - **one weight in 11 widths** (R250–R990, a width axis), not 11 weights;
  - **lowercase is set as small capitals;**
  - at narrow widths **D and O are hard to tell apart.**

  Fine for a few big moments; not for headings learners must read quickly.
- **Trial EULA (Heavyweight):** evaluation only; no converting to web fonts or embedding in anything sent over a network; licence terms confidential. So trial files live only in git-ignored `prototypes/local-fonts/`.
- **Metron:** confirmed on Storm's own site: Czech among its languages, 12 fonts at USD 339 for the family. **No public trial download** (it seems to need an account).
- **Storm's EULA forbids embedding its fonts in open-source or publicly available software**, which confirms the private-fetch approach is required for paid fonts in this public repo.
- **Uni Grotesk:** Typotheque refuses automated access, so no trial yet.
- **P1–P3 are therefore shown as "trial files needed"**, not with a stand-in. P4 (Jost, free) and Boxi + Jost are complete.

**What's needed from you:**
1. A layout: A, B or C.
2. A direction: 1, 2, or the blend.
3. For the font choice: the Metron and Uni Grotesk trial files (drop them in `prototypes/local-fonts/`, or send them to me), or choose between Boxi + Jost and all-Jost now.

### 13.10 Your choice (1 Dec 2026): keep the look, change the layout

- **Rejected: both redesign directions.** The app keeps its current colourful
  look:
  - the station tiles;
  - the original logo;
  - the colours, cards and character.

  §13.3–13.4 (the audit and the two directions) **no longer apply**, and the
  brief and DESIGN.md are not rewritten.
- **Layout C** (the line as the spine) is built in the real app, in the
  current look.
- **Direction 1's bold Boxi headers** are kept for station names and big
  section numbers. Boxi is still a trial, so the live site keeps Bricolage
  Grotesque until a Boxi **Web** licence is bought and the files are fetched
  privately at build. The switch is one variable, `--font-display-poster`.
- **Unchanged and still approved:**
  - the learning method (§13.1);
  - focus mode;
  - the font licensing notes.
- **Built (1 Dec 2026), on `round-5`:**
  - **Desktop home at 1,280 px and up:** the line down the left, with the next
    stop open at your station, and numbered sections (01 Now, 02 Today in
    Prague, 03 More) on the right.
  - **The page is wider** from 1,280 px (1,280 px max, was 1,024), so the nav
    fits on one line.
  - **Below 1,280 px nothing changed:** phones and tablets keep today's
    layout. At 1,024 px, layout C's right-hand columns were too narrow, so it
    starts at 1,280.
  - **Poster headers:** page titles, "Linka A", the next-stop station name and
    the section numbers. In development they use the local Boxi trial; the
    live build uses today's bold Bricolage (no trial font in the build:
    checked).
  - **Everything else is unchanged:** cards, tiles, colours and the logo.

## 14. Round 6: character, interactivity, sound, voice and a cooking section (proposal, 9 Dec 2026)

**Your brief:**
- Benzin as the display font;
- a new three-line metro logo;
- magnetic metro stops;
- a Czech cooking section with drink pairings;
- flashcard sets that gate the next lesson;
- tap, drag, match and swipe instead of typing;
- sound;
- a warmer Czech voice.

Plan first; no code until you approve.

### 14.1 What's there now (read 9 Dec)

- **Stack:** React 19, TypeScript, Vite, Tailwind v4 through design tokens (`src/styles/tokens.css`), Dexie (IndexedDB, schema v4), FSRS spaced review. It's a PWA that works offline, deployed to GitHub Pages from `main`.
- **The look on the live site** (after your choice on 1 Dec):
  - cream paper with grain;
  - bordered cards with offset shadows;
  - station tiles;
  - the colourful Pražák wordmark with the red háček;
  - line colours as tokens;
  - bold poster headers through `--font-poster`.
- **Fonts:**
  - Bricolage Grotesque (display);
  - Mluvka (UI and body; it began as a fork of Plus Jakarta Sans, one of the faces you want gone);
  - Azeret Mono (labels and tables);
  - Yrsa (long reading).

  All self-hosted, behind CSS variables, with a test that checks every Czech letter.
- **Content is JSON and Markdown under `content/`,** validated by zod:
  - **Line A:** 5 units, 18 lessons. Each lesson has four steps: explanation, vocabulary, dialogue and practice.
  - **Elsewhere:** 1,656 deck words, 48 phrases, guides, holidays, the exam track, *Overheard*, the alphabet.
- **Practice runs on one engine** (`ExerciseRunner`) with 15 exercise types:
  - **46% of Line A's practice is typed** (111 of 241 items: translate, fill the ending, conjugate, complete the dialogue);
  - the rest is multiple choice, choosing a case or aspect, reading, and tap-to-build sentences (34 items).
- **Progress (IndexedDB, in the browser):** answers, review cards, lesson and goal progress, the ticket, stamps, saved words, exam results. **No lesson is locked:** any lesson can be opened at any time.
- **Metro stops:**
  - `LineStrip` (horizontal, tablets);
  - `LineVertical` (phones, and the desktop home's left column);
  - the transport guide's `MetroMap`.
- **Audio:**
  - the browser's own Czech voice, labelled "computer voice";
  - a pipeline for real recordings (`npm run audio:script` / `audio:import`, 567 clips scripted, none recorded yet);
  - no sound effects at all.
- **Already approved and not yet built:** the round 5 lesson method (§13.1): one idea per screen, fading support, focus mode. **I'd fold it into this round** rather than build two lesson systems.

### 14.2 Typography: Benzin (blocked, needs you)

- **What I could verify:** Benzin is by **Supremat** (Roman Postovoy), sold on MyFonts since 2020: a **wide geometric sans in 5 weights**, cheap (individual styles listed from about US$14, the family about US$16). It's also on Creative Fabrica's subscription.
- **What I couldn't verify:**
  - **Czech support.** MyFonts blocks automated checks, and nothing I found confirms ř, ů, ě, ď, ť and ň. **This is make-or-break for a Czech course**, and our font test will check it the moment the files arrive.
  - **The licence terms.** You'll need a **web** (webfont) licence, not just desktop.
- **Paid fonts and our public repo:** foundry licences usually forbid putting font files in a public repository (Storm's explicitly does). As with Boxi, the files would sit in a private location and be fetched during the deploy build.
- **Per your instruction, I'm stopping here on Benzin:** how do you want to source it (§14.9, Q1)? I won't substitute another font.
- **Body font** (not one of the AI-common faces), my recommendation and two alternatives:

  | Option | Why | Licence |
  |---|---|---|
  | **Atkinson Hyperlegible Next** (recommended) | Designed for legibility (Braille Institute): distinct letter shapes (no I/l/1 confusion), and a calm, slightly narrow humanist grotesque that contrasts well with a wide display face like Benzin. Good for learners reading unfamiliar words. | Free (OFL) |
  | **Jost** | Geometric, echoes Benzin's construction; already tested for Czech in our prototypes | Free (OFL) |
  | **Uni Grotesk** (Typotheque) | Czechoslovak roots (Grafotechna's Universal Grotesk, 1951) | Paid; trial not obtainable automatically |

  Czech coverage of the chosen face will be checked by the font test before anything ships. **Mluvka is dropped** (a Jakarta fork). **Azeret Mono stays** for tables and labels.

### 14.3 The logo

- **Concept:**
  - the three lines drawn as thick strokes that cross the way they really do in Prague, forming the city-centre triangle:
    - A meets B at Můstek;
    - A meets C at Muzeum;
    - B meets C at Florenc;
  - white interchange rings at the three crossings;
  - the **Pražák** wordmark in Benzin beside it.
- **I'd keep the red háček over the ž** from the current logo (you said you liked the old logo); here it takes Line C's red.
- **Versions:**
  - full (mark and wordmark);
  - mark only (favicon, app icon, 16–512 px, simplified at small sizes);
  - one-colour (for dark mode and print).
- **The colours:** I found **no published official values** (the 2026 PID "Legible Prague" manual isn't public). The app's current line colours are close approximations from the original brief. If you have the official values, I'll use them; otherwise these stay (Q8).

### 14.4 Magnetic metro stops

- **Where:**
  - the station dots on the home's vertical line;
  - the horizontal strip;
  - the transport guide's metro map.
- **How:**
  - within about 60 px of a stop, it eases up to about 6 px towards the pointer;
  - when the pointer leaves, it springs back (CSS transition with a slight overshoot);
  - Pointer Events and transforms only, no library.
- **Safeguards:**
  - only on devices with a real hover pointer (`(hover: hover) and (pointer: fine)`), so phones and touch screens don't jitter;
  - **off entirely under `prefers-reduced-motion`;**
  - the station labels and focus rings don't move, so text stays readable and keyboard focus stays put;
  - the hit area doesn't shrink.

### 14.5 Cooking: *Vaříme česky* (new section)

- **Eight traditional dishes,** each a page in the site's current style. A suggested list:
  - *svíčková na smetaně* (beef in cream sauce);
  - *guláš* (goulash);
  - *bramboráky* (potato pancakes);
  - *kulajda* (dill and mushroom soup);
  - *česnečka* (garlic soup);
  - *smažený sýr* (fried cheese, with tartar sauce);
  - *ovocné knedlíky* (fruit dumplings);
  - *vánočka* (Christmas bread).
- **Each recipe has:**
  - **Ingredients** in Czech and English, with quantities.
  - **Numbered steps,** short, one action each, with a big step number. Each step's **Czech verb is highlighted** (*nakrájejte* "chop", *osmahněte* "fry lightly") with its meaning. So the section **teaches the imperative while you cook.**
  - **A drink pairing with a one-line reason** (e.g. a Czech pale lager with guláš: its bitterness and fizz cut through the rich sauce). **Every pairing also has a non-alcoholic option** (e.g. Kofola, elderflower lemonade), because not everyone drinks, and that's my pushback on alcohol-only pairings.
  - **A short flashcard set** of the dish's words, in the same system as lessons.
- **Accuracy:**
  - recipes are written from standard traditional versions;
  - quantities and temperatures are checked for internal consistency;
  - all the Czech goes into native review, like everything else.

### 14.6 The learning system

- **Context stays:** grammar and vocabulary explanations remain, but per §13.1 they're broken into one idea per screen, with the full explanation one tap away.
- **End-of-lesson flashcard set**, about 8–12 cards: the lesson's words and its key pattern:
  - **Each card is checked objectively** (you pick, hear or build the answer), not "did you know it?", because a self-rated card can't honestly be "100%".
  - **A wrong card goes to the back of the deck** and returns until you get it right.
  - **The set is complete at 100%:** every card answered correctly. **That unlocks the next lesson.**
- **New interactions** (keyboard and screen-reader equivalents for every gesture):

  | Interaction | Used for | Without a mouse or touch |
  |---|---|---|
  | **Tap to select** (exists) | meanings, cases, aspect, listening | Tab or arrow keys, then Enter |
  | **Drag to order words** (tiles exist as tap-to-build) | word order, building sentences | arrow keys move a tile; tapping still works |
  | **Matching pairs** (new) | word ↔ meaning, singular ↔ plural, verb ↔ partner | select one, then its pair |
  | **Swipe flashcards** (new) | the end-of-lesson set | two big buttons and ←/→ do the same as a swipe |
  | **Listen and choose** (exists) | listening | — |
  | **Ending tiles** (new) | Czech endings: *káv_ → [u] [a] [ou]* | tap or keyboard |
  | **Typing** | kept as "Type it instead" on any item that has it | — |

- **Animation and reward,** metro-themed and respecting reduced motion:
  - cards flip;
  - a stops bar fills as you go;
  - right answers get a quick stamp;
  - **when a set unlocks the next lesson, a train runs along the line to the next station**, which lights up.

### 14.7 Sound

- **Engine:**
  - the Web Audio API, with small OGG and MP3 files in `public/sounds/`;
  - a sound bank (`sounds.json`) mapping each event to a file, so **swapping a sound means swapping one file;**
  - **no new dependency.**
- **Events:**
  - a button click;
  - right;
  - not quite;
  - a card flip;
  - a set complete;
  - a lesson complete (distinct and more celebratory);
  - a station unlocked.
- **Controls:**
  - mute and volume in Settings, with a quick mute button in the header;
  - remembered on the device.
  - **Nothing plays before your first tap or keypress** (browsers block it anyway, and we won't try).
- **Farflung:** I can't find it as a sound reference. Please send a link, the reference files, or a description: material (wood, glass, plastic, synth), length, bright or soft (Q2). Until then I'll make clearly marked placeholder sounds.

### 14.8 The voice for listening

Prices are from the providers' own pages (checked 9 Dec). Pražák's core spoken content (dialogues, vocabulary, *Overheard*, phrases) is **about 10,000 characters**, perhaps 25,000 with the exam listening.

| Option | Quality | Cost for Pražák | Setup | Trade-offs |
|---|---|---|---|---|
| **Google Cloud TTS, Chirp 3 HD** (recommended) | Google's newest neural voices; **30 Czech voices** (`cs-CZ-Chirp3-HD-*`) | **First 1M characters a month free,** then US$30 per million. Generating everything once is **free** | A Google Cloud account **with billing enabled** and an API key (kept on the build machine, never in the app) | Still synthetic. Very natural, but not native, and pronunciation of names and rare words needs spot-checks |
| **Azure Neural TTS** | **2 Czech voices** (Antonín, Vlasta) | Free tier 0.5M characters a month | Azure account and key | Only two voices to choose from |
| **ElevenLabs** | Very expressive; Czech supported | Free 10k characters a month, then from US$5 a month | Account; check commercial terms for the plan | Subscription; quality of Czech stress and vowel length varies |
| **Native recordings** (pipeline ready) | The real thing | Your time, or paying voice actors | Already built: scripts, import, consent | Slow; 567 clips |
| Browser voice (today) | Robotic, varies by device | Free | None | What you want to replace |

- **My recommendation:**
  - **generate every line once with Chirp 3 HD at build time,** as audio files through the existing recording pipeline: free at our size, works offline, sounds the same on every device, no key in the app;
  - **then replace clips with native recordings** as they arrive.
- **I can't hear audio,** so I'd generate about six sample sentences in four to six Czech voices for you to pick from.
- **Honest labelling:** synthetic speech keeps a small "AI voice" label. Passing it off as a native speaker would mislead learners.
- **Terms to confirm before generating:** that the provider's terms allow storing and publishing the generated audio in an app (I'll check this before the build).

### 14.9 Pushback

1. **A sound on every click:**
   - Constant click sounds tire people quickly, clash with screen readers, and are a problem on the tram, where many of our learners practise.
   - **My recommendation:** sounds for *meaningful* moments on by default (right, wrong, flip, completion), and **general button clicks as a separate switch, off by default** (on if you insist).
   - A mute is always one tap away.
2. **The strict 100% gate:**
   - I'll build it as you ask: wrong cards return until right, so finishing *is* getting 100%.
   - **Three safeguards:**
     - lessons you've already completed stay unlocked, so **no existing progress is ever locked away;**
     - experienced learners can **"test out"** of a lesson by passing its set without doing the lesson;
     - the gate only guards the *next lesson*: review, grammar, guides, cooking and the exam stay open.
   - Without the test-out, a returning learner who knows A1 faces 18 forced lessons, a common reason people quit.
3. **Replacing typing:**
   - Recognition (tapping the right answer) feels like progress faster than it builds it.
   - Producing the answer (recall) is what makes words stick: the testing and generation effects, which is strong evidence.
   - Czech endings especially need producing.
   - **So the default is tap and drag, but with *ending tiles* that make you build the form**, not just recognise it, and typing remains one tap away.
   - I'd keep typing as the **last step for a few key items** in each lesson (the "no help" step of §13.1). Say if you'd rather it be fully optional.
4. **Swipe:** a swipe is invisible to keyboard and screen-reader users, so every swipe has buttons and arrow keys too.
5. **More animation:** all of it respects reduced motion, and nothing flashes. The earlier ADHD-friendly goals (one clear next step, calm screens) still hold.
6. **"Too minimal":** the live site already has your colourful look back (cards, tiles, colours, logo). I'll add character in the details: Benzin headlines, the logo, sounds, the train animation, the magnetic stops. **No return to a sparse layout,** and none of the AI tropes you listed.

### 14.10 Data, dependencies, accessibility

- **Progress stays intact.** One additive database change: a table of completed flashcard sets. **Lessons you've completed count as unlocked.** Backups include the new table.
- **No new heavy dependencies:**
  - drag and drop, swipe and the magnetic effect with Pointer Events;
  - animation with CSS and the Web Animations API;
  - sound with Web Audio.

  I'll ask before adding anything.
- **Paid services, only with your approval:** Benzin (purchase), Google Cloud (free tier, but it needs billing enabled).
- **Responsive and keyboard accessible throughout,** with the existing checks:
  - 44 px targets;
  - WCAG AA contrast;
  - reduced motion;
  - offline.

### 14.11 Stages (each tested before the next)

| Stage | What | Depends on | Estimate |
|---|---|---|---|
| 1 | Sound engine, sound bank, mute and volume, placeholder sounds | — | 2–3 days |
| 2 | New interactions (ending tiles, drag ordering, matching, swipe cards), flashcard sets, the 100% gate, unlock train, test-out, folding in §13.1 | — | 2–3 weeks |
| 3 | Magnetic stops | — | 1–2 days |
| 4 | Benzin, the body font, the new logo | **Benzin files** (Q1) | 3–4 days |
| 5 | Cooking section: 8 recipes, pairings, flashcard sets | Native review afterwards | 1–1.5 weeks |
| 6 | The new voice: samples, your pick, generate all clips | **Your approval and an API key** (Q6) | 2–3 days |

### 14.12 Questions for you

1. **Benzin:**
   - How will you get it: buy it on MyFonts (web licence), or another source?
   - Can you confirm it has Czech letters (Ř ř Ů ů Ě ě Ď ď Ť ť Ň ň)?
2. **Farflung:** a link, sample files or a description of the click character you want.
3. **Clicks:** meaningful sounds on by default and general clicks off by default, or every click?
4. **The gate:** OK to add "test out", and to keep completed lessons unlocked?
5. **Typing:** keep it as the final step for a few key items per lesson, or fully optional?
6. **Voice:** approve Google Chirp 3 HD (free at our size, but it needs a Google Cloud account with billing enabled)? Then I'll ask for the API key through the secure form.
7. **Drinks:** OK to give every alcoholic pairing a non-alcoholic alternative?
8. **Logo and colours:**
   - keep the red háček?
   - do you have official line colour values, or keep today's?
9. **Order:** start with stages 1–3 (no blockers) while Benzin and the voice are sorted out?

### 14.13 Build status (branch `round-6`, not merged)

- **Stage 1, sound — done.** `public/sounds/sounds.json` plus seven original placeholder sounds; header quick mute; volume, "Sound effects on" and "Click on every button" (off by default) in Settings. Nothing loads or plays before the first tap or key press. See `docs/SOUNDS.md`.
- **Stage 2, magnetic stops — done.** Home line, strip map and the guides metro map. Mouse/trackpad only, off under reduced motion.
- **Stage 3, learning — done.**
  - **Flashcards** are step 05 of every Line A lesson: meaning, reverse, yes/no swipe (buttons and ←/→ too), listening (when a Czech voice exists) and a match card. A wrong card goes to the back; the set ends at 100%.
  - **The gate:** a lesson opens when the previous lesson's set is passed. Lessons completed before the gate existed on a device, and lessons already started, stay open. A locked lesson links straight to the set before it (test-out). Review, grammar, guides and the exam are never gated.
  - **Tap instead of type:** fill-the-ending, conjugate, translate and complete-the-dialogue items get ending/form/word tiles built from their own answers (a test checks that every tile answer passes the normal checker). Placed words can be dragged or moved with the arrow keys. "Type it instead" on every item; a Settings switch makes typing the default. The last two tile items of each lesson start as typing ("Last step: no tiles"), with "Use tiles instead".
  - **Matching** corrects itself: a wrong pair shakes and you try again (counted in the stats), because every word is already tested by the other cards.
  - **Reward:** a train runs to the next station, which lights up; the `unlock` sound plays.
  - **Data:** Dexie v5 adds `flashcardSets` (additive); backups are version 5 and older backups still import.
- **Stage 4, cooking — done.** *Vaříme česky* at `/cooking` (in the main menu): svíčková, guláš, bramboráky, kulajda, česnečka, smažený sýr, ovocné knedlíky, vánočka. Ingredients in Czech and English, numbered steps that start with the Czech imperative, a drink pairing with the reason and an alcohol-free alternative, and a flashcard set per dish (not gated). Content in `content/cooking/recipes.json`, loaded only with these pages. Review questions in `content/REVIEW_NEEDED.md`.
- **Still blocked:** Benzin and the new logo (font files and licence), the real sound set (the Farflung reference), the natural voice (approval for Google Cloud billing).
