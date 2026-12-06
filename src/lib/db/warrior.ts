import type Database from "better-sqlite3";
import {
  boardSpec,
  maxCoinsForLevel,
  parseItem,
  price,
  tierForLevel,
} from "@/games/math-mines/gear";
import { getProgress, recordLevelResult } from "@/lib/db/progress";

export type WarriorItem = { itemId: string; equipped: boolean };

export type Warrior = {
  coins: number;
  items: WarriorItem[];
};

export type MinesLevelInput = {
  playerId: number;
  gameSlug: string;
  level: number;
  outcome: "won" | "lost" | "left";
  correct: number;
  wrong: number;
  timeouts: number;
  coins: number;
  items: string[];
};

function count(value: number, label: string) {
  if (!Number.isInteger(value) || value < 0 || value > 10000) {
    throw new Error(`Bad ${label}`);
  }
  return value;
}

export function getWarrior(
  db: Database.Database,
  playerId: number,
  gameSlug: string,
): Warrior {
  const progress = getProgress(db, playerId, gameSlug);
  const rows = db
    .prepare(
      `SELECT item_id, equipped
       FROM player_items
       WHERE player_id = ? AND game_slug = ?
       ORDER BY item_id`,
    )
    .all(playerId, gameSlug) as { item_id: string; equipped: number }[];
  return {
    coins: progress.coins,
    items: rows.map((row) => ({ itemId: row.item_id, equipped: row.equipped === 1 })),
  };
}

function ensureProgress(db: Database.Database, playerId: number, gameSlug: string, now: string) {
  db.prepare(
    `INSERT INTO game_progress (
       player_id, game_slug, current_level, highest_level, updated_at, coins
     ) VALUES (?, ?, 1, 1, ?, 0)
     ON CONFLICT (player_id, game_slug) DO NOTHING`,
  ).run(playerId, gameSlug, now);
}

function wearOwned(db: Database.Database, playerId: number, gameSlug: string, id: string) {
  const item = parseItem(id);
  if (!item) throw new Error("Bad item");
  const owned = db
    .prepare(
      `SELECT item_id FROM player_items
       WHERE player_id = ? AND game_slug = ? AND item_id = ?`,
    )
    .get(playerId, gameSlug, id);
  if (!owned) throw new Error("Gear is not owned");
  const equipped = db
    .prepare(
      `SELECT item_id FROM player_items
       WHERE player_id = ? AND game_slug = ? AND equipped = 1`,
    )
    .all(playerId, gameSlug) as { item_id: string }[];
  for (const row of equipped) {
    const worn = parseItem(row.item_id);
    if (worn?.slot === item.slot) {
      db.prepare(
        `UPDATE player_items SET equipped = 0
         WHERE player_id = ? AND game_slug = ? AND item_id = ?`,
      ).run(playerId, gameSlug, row.item_id);
    }
  }
  db.prepare(
    `UPDATE player_items SET equipped = 1
     WHERE player_id = ? AND game_slug = ? AND item_id = ?`,
  ).run(playerId, gameSlug, id);
}

function grant(
  db: Database.Database,
  playerId: number,
  gameSlug: string,
  id: string,
  now: string,
  forceWear: boolean,
) {
  const item = parseItem(id);
  if (!item) throw new Error("Bad item");
  const existing = db
    .prepare(
      `SELECT item_id FROM player_items
       WHERE player_id = ? AND game_slug = ? AND item_id = ?`,
    )
    .get(playerId, gameSlug, id);
  if (!existing) {
    db.prepare(
      `INSERT INTO player_items (player_id, game_slug, item_id, equipped, acquired_at)
       VALUES (?, ?, ?, 0, ?)`,
    ).run(playerId, gameSlug, id, now);
  }
  if (forceWear) {
    wearOwned(db, playerId, gameSlug, id);
    return;
  }
  const equipped = db
    .prepare(
      `SELECT item_id FROM player_items
       WHERE player_id = ? AND game_slug = ? AND equipped = 1`,
    )
    .all(playerId, gameSlug) as { item_id: string }[];
  const worn = equipped
    .map((row) => parseItem(row.item_id))
    .find((parsed) => parsed?.slot === item.slot);
  if (!worn || worn.tier < item.tier) wearOwned(db, playerId, gameSlug, id);
}

function addCoins(
  db: Database.Database,
  playerId: number,
  gameSlug: string,
  gained: number,
  now: string,
) {
  ensureProgress(db, playerId, gameSlug, now);
  db.prepare(
    `UPDATE game_progress
     SET coins = coins + ?, updated_at = ?
     WHERE player_id = ? AND game_slug = ?`,
  ).run(gained, now, playerId, gameSlug);
}

export function recordMinesLevel(db: Database.Database, input: MinesLevelInput): Warrior {
  const level = count(input.level, "level");
  if (level < 1) throw new Error("Bad level");
  const correct = count(input.correct, "correct");
  const wrong = count(input.wrong, "wrong");
  const timeouts = count(input.timeouts, "timeouts");
  if (!Number.isInteger(input.coins) || input.coins < 0 || input.coins > 100000) {
    throw new Error("Bad coins");
  }
  const spec = boardSpec(level);
  if (input.items.length > spec.chests) throw new Error("Too much gear");
  if (new Set(input.items).size !== input.items.length) throw new Error("Bad item");
  for (const id of input.items) {
    const item = parseItem(id);
    if (!item) throw new Error("Bad item");
    if (item.tier > tierForLevel(level)) throw new Error("Gear is locked");
  }
  const gained = Math.min(input.coins, maxCoinsForLevel(level));

  const save = db.transaction(() => {
    const now = new Date().toISOString();
    if (input.outcome === "left") {
      const existing = getProgress(db, input.playerId, input.gameSlug);
      if (level > existing.highestLevel) throw new Error("Level is locked");
    } else {
      recordLevelResult(db, {
        playerId: input.playerId,
        gameSlug: input.gameSlug,
        level,
        won: input.outcome === "won",
        correct,
        wrong,
        timeouts,
      });
    }
    addCoins(db, input.playerId, input.gameSlug, gained, now);
    for (const id of input.items) {
      grant(db, input.playerId, input.gameSlug, id, now, false);
    }
    return getWarrior(db, input.playerId, input.gameSlug);
  });
  return save();
}

export function buyItem(
  db: Database.Database,
  playerId: number,
  gameSlug: string,
  id: string,
): Warrior {
  const item = parseItem(id);
  if (!item) throw new Error("Bad item");
  const save = db.transaction(() => {
    const progress = getProgress(db, playerId, gameSlug);
    if (item.tier > tierForLevel(progress.highestLevel)) throw new Error("Gear is locked");
    const owned = db
      .prepare(
        `SELECT item_id FROM player_items
         WHERE player_id = ? AND game_slug = ? AND item_id = ?`,
      )
      .get(playerId, gameSlug, id);
    if (owned) throw new Error("Already owned");
    const cost = price(id);
    if (progress.coins < cost) throw new Error("Not enough coins");
    const now = new Date().toISOString();
    ensureProgress(db, playerId, gameSlug, now);
    db.prepare(
      `UPDATE game_progress SET coins = coins - ?, updated_at = ?
       WHERE player_id = ? AND game_slug = ?`,
    ).run(cost, now, playerId, gameSlug);
    grant(db, playerId, gameSlug, id, now, true);
    return getWarrior(db, playerId, gameSlug);
  });
  return save();
}

export function wearItem(
  db: Database.Database,
  playerId: number,
  gameSlug: string,
  id: string,
): Warrior {
  const save = db.transaction(() => {
    wearOwned(db, playerId, gameSlug, id);
    return getWarrior(db, playerId, gameSlug);
  });
  return save();
}

export function unequipItem(
  db: Database.Database,
  playerId: number,
  gameSlug: string,
  id: string,
): Warrior {
  const item = parseItem(id);
  if (!item) throw new Error("Bad item");
  const save = db.transaction(() => {
    const owned = db
      .prepare(
        `SELECT item_id FROM player_items
         WHERE player_id = ? AND game_slug = ? AND item_id = ?`,
      )
      .get(playerId, gameSlug, id);
    if (!owned) throw new Error("Gear is not owned");
    db.prepare(
      `UPDATE player_items SET equipped = 0
       WHERE player_id = ? AND game_slug = ? AND item_id = ?`,
    ).run(playerId, gameSlug, id);
    return getWarrior(db, playerId, gameSlug);
  });
  return save();
}
