# ARS Games

Fun educational games for one and the only ARS.

This Next.js app hosts games for a grade-2 kid. The first one is **Robot Tug of War**: answer addition and subtraction, tug a rope against space robots, and unlock the next level.

Each right answer pulls the rope one step toward you (+1). Each wrong answer, or a timeout when the timer is on, gives it to the robots (−1). Reach **+10** to clear the level. Hit **−5** and that level starts over. Level N uses the numbers 0 through `10N − 1`.

Players are a name plus an animal. There is no password. The chosen player is stored in an `ars_player` cookie, and their progress lives in SQLite.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Other scripts:

- `npm test` — game rules and the database
- `npm run lint`
- `npm run build` then `npm start`

## Flags

Copy `.env.example` to `.env.local` and restart the dev server. These are read on the server when a page renders, so a restart is enough. A rebuild is not.

- `FEATURE_TUG_TIMER` — `true` (default) shows a fuel bar on each question. At 0 the robots tug. `false` or `0` hides the bar and nothing times out.
- `TUG_TIMER_SECONDS` — seconds on that bar. Default `15`.

## Database

The SQLite file is `data/ars.db`. It is created the first time a page needs it. `data/` is git-ignored, along with the WAL files.

`players`, `game_progress`, and `level_results` are shared by every game. `game_slug` is what keeps them apart. Usernames are unique and ignore case, so typing an existing name resumes that player.

## Add a game

1. Add a card in `src/games/registry.ts` with a `slug`, `title`, `blurb`, and `color`.
2. Build the game under `src/games/<slug>/` and a route at `src/app/play/[playerId]/<slug>/page.tsx`. The player id in the address keeps one child's progress off another child's screen.
3. Read and save progress with that same `game_slug` through `src/lib/db/progress.ts`.
