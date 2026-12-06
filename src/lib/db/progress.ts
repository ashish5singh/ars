import type Database from "better-sqlite3";
import { starsFor } from "@/lib/stars";

export type GameProgress = {
  playerId: number;
  gameSlug: string;
  currentLevel: number;
  highestLevel: number;
  coins: number;
  updatedAt: string;
};

export type LevelResultInput = {
  playerId: number;
  gameSlug: string;
  level: number;
  won: boolean;
  correct: number;
  wrong: number;
  timeouts: number;
};

type ProgressRow = {
  player_id: number;
  game_slug: string;
  current_level: number;
  highest_level: number;
  coins: number;
  updated_at: string;
};

function mapProgress(row: ProgressRow): GameProgress {
  return {
    playerId: row.player_id,
    gameSlug: row.game_slug,
    currentLevel: row.current_level,
    highestLevel: row.highest_level,
    coins: row.coins,
    updatedAt: row.updated_at,
  };
}

export function getProgress(
  db: Database.Database,
  playerId: number,
  gameSlug: string,
): GameProgress {
  const row = db
    .prepare(
      `SELECT player_id, game_slug, current_level, highest_level, coins, updated_at
       FROM game_progress
       WHERE player_id = ? AND game_slug = ?`,
    )
    .get(playerId, gameSlug) as ProgressRow | undefined;
  if (!row) {
    return {
      playerId,
      gameSlug,
      currentLevel: 1,
      highestLevel: 1,
      coins: 0,
      updatedAt: "",
    };
  }
  return mapProgress(row);
}

function count(value: number, label: string) {
  if (!Number.isInteger(value) || value < 0 || value > 10000) {
    throw new Error(`Bad ${label}`);
  }
  return value;
}

export function recordLevelResult(
  db: Database.Database,
  input: LevelResultInput,
): GameProgress {
  const level = count(input.level, "level");
  if (level < 1) throw new Error("Bad level");
  const correct = count(input.correct, "correct");
  const wrong = count(input.wrong, "wrong");
  const timeouts = count(input.timeouts, "timeouts");
  const stars = input.won ? starsFor(wrong, timeouts) : 0;
  const now = new Date().toISOString();

  const save = db.transaction(() => {
    const existing = getProgress(db, input.playerId, input.gameSlug);
    if (level > existing.highestLevel) {
      throw new Error("Level is locked");
    }

    db.prepare(
      `INSERT INTO level_results (
         player_id, game_slug, level, won, correct, wrong, timeouts, stars, played_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      input.playerId,
      input.gameSlug,
      level,
      input.won ? 1 : 0,
      correct,
      wrong,
      timeouts,
      stars,
      now,
    );

    const highestLevel = input.won
      ? Math.max(existing.highestLevel, level + 1)
      : existing.highestLevel;
    const currentLevel = input.won
      ? Math.max(existing.currentLevel, level + 1)
      : existing.currentLevel;

    db.prepare(
      `INSERT INTO game_progress (
         player_id, game_slug, current_level, highest_level, updated_at
       ) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (player_id, game_slug) DO UPDATE SET
         current_level = excluded.current_level,
         highest_level = excluded.highest_level,
         updated_at = excluded.updated_at`,
    ).run(input.playerId, input.gameSlug, currentLevel, highestLevel, now);

    db.prepare(`UPDATE players SET last_played_at = ? WHERE id = ?`).run(
      now,
      input.playerId,
    );

    return getProgress(db, input.playerId, input.gameSlug);
  });

  return save();
}

export function bestStarsByLevel(
  db: Database.Database,
  playerId: number,
  gameSlug: string,
): Record<string, number> {
  const rows = db
    .prepare(
      `SELECT level, MAX(stars) AS stars
       FROM level_results
       WHERE player_id = ? AND game_slug = ? AND won = 1
       GROUP BY level`,
    )
    .all(playerId, gameSlug) as { level: number; stars: number }[];
  const stars: Record<string, number> = {};
  for (const row of rows) stars[String(row.level)] = row.stars;
  return stars;
}
