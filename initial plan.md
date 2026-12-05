# ARS Games — Next.js app + "Robot Tug of War" math game

## Context
The `ars` repo is empty (README, LICENSE, a Next-style `.gitignore`). It will become one Next.js app that hosts many educational games for a grade‑2 kid ("ARS"). The first game is a tug of war against space robots: answer addition/subtraction questions, each right answer pulls the rope +1, each wrong answer −1. Reach +10 to clear the level and unlock the next, hit −5 to lose the level and retry. Level N uses numbers 0…(N−1)·10+9. Players are remembered in a local DB by username only (no login): choose a name → start or resume.

User decisions: on-screen **number keypad** for answers; **space robots** as the opponent; a **15 s answer timer behind a feature flag** (timeout = opponent tugs, −1; flag off = calm game with no timer).

**DB note:** H2 is a Java database and would need a JVM running beside Next.js. The same idea in Node is **SQLite** (embedded, one file, zero server). Use `better-sqlite3`; the DB file lives in `data/ars.db` and `data/` is git‑ignored.

## Stack
- Next.js 16 (App Router, TypeScript, `src/`, `@/*` alias), npm, Node 24
- Tailwind CSS v4; kid font **Fredoka** via `next/font/google`
- `better-sqlite3` (listed in `serverExternalPackages`)
- `motion` (animations), `canvas-confetti` (level‑win party)
- Vitest for unit tests
- Sounds synthesized with Web Audio (no audio files), mute toggle saved in localStorage

Scaffold with `create-next-app@latest` (TS, Tailwind, ESLint, App Router, src dir). If it refuses the non‑empty folder, scaffold in the scratchpad and move files in. Keep the existing README/LICENSE; merge `.gitignore` and add `/data/` and `*.db*`.

## Structure (multi-game ready)
```
src/
  app/
    layout.tsx               font, space-themed background, sound provider
    page.tsx                 "Who's playing?" — player cards + new player
    actions.ts               server actions: choosePlayer, createPlayer, switchPlayer
    play/page.tsx            game hub (cards from the game registry)
    games/tug-of-war/
      page.tsx               server: load player+progress+flags → <TugOfWarGame>
      actions.ts             saveLevelResult
  games/
    registry.ts              [{ slug, title, blurb, color, href }] — add future games here
    tug-of-war/
      logic.ts               levels, question generator, game reducer (pure)
      logic.test.ts
      TugOfWarGame.tsx       client: state machine + layout
      Scene.tsx              SVG space scene: kid team, robot team, rope, flag
      QuestionCard.tsx       huge "17 − 9 = ?" + typed answer
      Keypad.tsx             big 0–9, ⌫, GO; physical keys too
      TimerBar.tsx           rocket-fuel countdown (only if flag on)
      LevelMap.tsx           unlocked levels + best stars, replay any unlocked
      ResultOverlay.tsx      win (confetti, stars, Next) / lose (Try again)
  components/                BigButton, PlayerBadge, SoundToggle
  lib/
    db/index.ts              singleton connection (globalThis cache for HMR), WAL, runs migrations
    db/migrations.ts         ordered SQL steps tracked with PRAGMA user_version
    db/players.ts            listPlayers, findOrCreatePlayer, getPlayer, touchPlayer
    db/progress.ts           getProgress, recordLevelResult (transaction), bestStarsByLevel
    db/*.test.ts             against a temp DB file
    flags.ts                 getFlags() — server-side env read, passed to clients as props
    session.ts               cookie `ars_player` (player id) get/set/clear
    sound.ts                 Web Audio blips: correct, wrong, tug, win, lose
```

## Data model (SQLite)
- `players(id PK, username TEXT UNIQUE COLLATE NOCASE, avatar TEXT, created_at, last_played_at)`
- `game_progress(player_id, game_slug, current_level, highest_level, updated_at, PK(player_id, game_slug))`
- `level_results(id PK, player_id, game_slug, level, won, correct, wrong, timeouts, stars, played_at)`

Generic `game_slug` columns let every future game reuse the same tables.

## Player flow (no login)
- Home shows existing players as big avatar cards (tap to resume) and a "New player" form: name (1–16 letters/numbers/spaces) + pick an animal avatar.
- Typing a name that already exists resumes that player (case-insensitive). That covers "start play / resume play".
- The chosen player id goes into a cookie. Pages read it server‑side and redirect home if it's missing. "Not you?" switches player.

## Game design — Robot Tug of War
**Levels:** `max(N) = 10N − 1`. Unlimited levels by formula. The level map shows the unlocked ones plus a couple of locked ones ahead. Resume goes to `current_level`.

**Questions** (`generateQuestion(level, rng, prev)`; pure, seeded RNG for tests):
- ~50/50 `+` and `−`. Operands are in [0, max]. Subtraction always has a ≥ b, so answers are never negative.
- From level 2 on, ~70% of questions have at least one operand in the level's new band [10(N−1), max], so difficulty really climbs. Never repeat the previous question.

**Rules (reducer):** phases `intro → asking → feedback → won | lost`. Correct answer +1. Wrong answer or timeout −1. At score ≥ +10 the level is won; at ≤ −5 it is lost. Stars on a win: 3 if ≤1 miss, 2 if ≤3, else 1. A win unlocks N+1 and sets `current_level = N+1`. A loss keeps the level. Every attempt goes into `level_results`. Each attempt starts at score 0.

**Timer flag:** `FEATURE_TUG_TIMER` (default `true`) and `TUG_TIMER_SECONDS` (default 15) are read server‑side in `lib/flags.ts`. Changing them needs only a server restart, not a rebuild. When on, a fuel bar drains under the question and pauses during feedback and overlays. At 0 the robots yank the rope (−1) and the right answer is shown. When off, no bar renders and nothing times out. Both go in `.env.example`.

**Visuals (kid-first):**
- Deep-space backdrop with twinkling stars and a planet. The kid's team in space suits on the left, with the player's avatar on the helmet. Cute clunky robots on the right; their colour, antenna and eyes change each level ("Robot Mk‑N").
- The rope and its red flag slide with a spring. A visible step is 1/10 of the half-width toward the kid and 1/5 toward the robots, so the flag starts centred and both lines are reachable. A big score chip shows "+3 · 7 more to win!"
- Question text is huge (`clamp(3rem, 10vw, 7rem)`), keypad keys are ≥ 80 px, colours are bright and high-contrast, and buttons are rounded and chunky. Layout works on tablet (primary), laptop and phone.
- Feedback: on a correct answer, a random praise word ("Mega pull!", "Rocket brain!") with sparkles and a ding. On a wrong answer, a gentle wobble, the correct sum shown for ~1.5 s ("7 + 5 = 12") and a soft boop, never harsh.
- Win: confetti, stars fly in, "Level N+1 unlocked!". Lose: "The robots got this one — try again!" Both have big buttons.
- Respect `prefers-reduced-motion`.

## Implementation order
1. Scaffold Next.js, add deps, merge `.gitignore`, `.env.example`, Vitest config, npm scripts (`dev`, `build`, `start`, `lint`, `test`).
2. DB layer + migrations + tests.
3. Session cookie, flags, server actions, home/player picker, game hub + registry.
4. Tug-of-war `logic.ts` + tests (level ranges, no negatives, band bias, reducer thresholds, stars).
5. Game UI: scene, question card, keypad, timer bar, overlays, level map, sounds.
6. Persist results, unlock flow, resume.
7. README: what it is, how to run, flags, where the DB lives, how to add a game.

## Verification
- `npm test`: generator ranges for levels 1, 2, 5 and 10; subtraction never negative; reducer wins at +10, loses at −5, timeout = −1; DB create/resume is case-insensitive and records results.
- `npm run lint && npm run build` pass.
- `npm run dev`, then drive it in the built-in browser pane:
  - Create a player and play level 1 by reading each question from the page and typing the answer on the keypad. The win overlay appears and level 2 unlocks.
  - Reload the page and pick the player again: it resumes at level 2.
  - Answer wrong 5 times: the lose overlay appears.
  - With the timer on, wait 15 s: the score drops by 1 and the robots tug.
  - Set `FEATURE_TUG_TIMER=false` and restart: no timer bar.
  - Check tablet and phone viewports.
- `data/ars.db` exists and `git status` doesn't list it.
- Nothing gets committed unless asked.
