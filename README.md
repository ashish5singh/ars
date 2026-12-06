# ARS Games

Fun educational games for one and the only ARS.

This Next.js app hosts games for a grade-2 kid. The first one is **Robot Tug of War**: answer addition and subtraction, tug a rope against space robots, and unlock the next level.

Each right answer pulls the rope one step toward you (+1). Each wrong answer, or a timeout when the timer is on, gives it to the robots (−1). Reach **+10** to clear the level. Hit **−5** and that level starts over. A wrong answer or a timeout shows how to get the right answer, and the next question waits until **Got it!** A right answer moves on by itself. Level N uses the numbers 0 through `10N − 1`.

The second game is **Math Mines**. Castle tiles hide math mines, coin piles, and gear chests. Solve every mine to clear the dungeon. A wrong answer or a timeout spends one heart from that level's pool. Hearts refill only when a level starts, including a retry. The same explainer waits for **Got it!** before the next tap. Loot stays even if the level is lost. Coins buy gear in the armoury. Gear is looks only.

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
- `FEATURE_MINESWEEPER_TIMER` — `true` (default) shows a torch fuse while a mine question is open. At 0 that mine costs a heart. `false` or `0` hides the fuse and nothing times out.
- `MINESWEEPER_TIMER_SECONDS` — seconds on that fuse. Default `15`. Values outside 1–180 fall back to 15.
- `MINESWEEPER_LIVES_COUNT` — hearts at the start of every Math Mines level. Default `10`. Values outside 1–99 fall back to 10.

## Math Mines

Open tiles on a stone board. A coin pile or a chest flips over and joins this attempt's haul. A mine opens a question. The right answer defuses it. The wrong answer, or a fuse that runs out, spends one heart and shows the way to the answer. That mine stays armed until it is solved. At 0 hearts the board is revealed after **Got it!**, and the haul is kept. The last solved mine clears the level, flips any leftover loot, and unlocks the next dungeon.

Hearts belong to the level. They do not refill between mines.

| Levels | Board | Mines | Chests |
| --- | --- | --- | --- |
| 1–2 | 4×4 | 6–7 | 1 |
| 3–5 | 5×4 | 8–10 | 1 |
| 6–9 | 5×5 | 11–12 | 2 |
| 10+ | 5×6 | 15 | 2 |

Coins scale with the gear tier the level has unlocked, so there is always something to buy. A coin pile pays 1–3 coins times that scale. A solved mine pays 1 times the scale. Clearing pays 5 times the scale, and a clear with no hearts lost pays 5 more. A chest gives an unowned item of the level's tier, or coins if every item is already owned. Wooden gear costs 41 coins for the set. Star gear costs 328. The armoury is on the level map and on the result screen.

## Database

The SQLite file is `data/ars.db`. It is created the first time a page needs it. `data/` is git-ignored, along with the WAL files.

`players`, `game_progress`, and `level_results` are shared by every game. `game_slug` is what keeps them apart. Usernames are unique and ignore case, so typing an existing name resumes that player.

## Add a game

1. Add a card in `src/games/registry.ts` with a `slug`, `title`, `blurb`, and `color`.
2. Build the game under `src/games/<slug>/` and a route at `src/app/play/[playerId]/<slug>/page.tsx`. The player id in the address keeps one child's progress off another child's screen.
3. Read and save progress with that same `game_slug` through `src/lib/db/progress.ts`.
