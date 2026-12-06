import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import Database from "better-sqlite3";
import { openDatabase } from "./index";
import { findOrCreatePlayer, getPlayer, listPlayers, parseUsername } from "./players";
import { bestStarsByLevel, getProgress, recordLevelResult } from "./progress";
import { maxCoinsForLevel } from "@/games/math-mines/gear";
import { buyItem, getWarrior, recordMinesLevel, unequipItem, wearItem } from "./warrior";

const opened: { db: Database.Database; file: string }[] = [];

function tempDb() {
  const file = path.join(
    os.tmpdir(),
    `ars-${process.pid}-${Math.random().toString(16).slice(2)}.db`,
  );
  const db = openDatabase(file);
  opened.push({ db, file });
  return db;
}

afterEach(() => {
  for (const item of opened.splice(0)) {
    item.db.close();
    for (const suffix of ["", "-wal", "-shm"]) {
      fs.rmSync(item.file + suffix, { force: true });
    }
  }
});

describe("players", () => {
  it("creates a player and resumes the same name in any case", () => {
    const db = tempDb();
    const created = findOrCreatePlayer(db, "  ARS  ", "fox");
    expect(created.created).toBe(true);
    expect(created.player.username).toBe("ARS");

    const again = findOrCreatePlayer(db, "ars", "owl");
    expect(again.created).toBe(false);
    expect(again.player.id).toBe(created.player.id);
    expect(again.player.avatar).toBe("fox");
    expect(listPlayers(db)).toHaveLength(1);
    expect(getPlayer(db, created.player.id)?.username).toBe("ARS");
  });

  it("rejects names that are not 1 to 16 letters, numbers, or spaces", () => {
    expect(parseUsername("")).toEqual({
      ok: false,
      error: "Use 1 to 16 letters, numbers, or spaces.",
    });
    expect(parseUsername("   ").ok).toBe(false);
    expect(parseUsername("Rocket!") .ok).toBe(false);
    expect(parseUsername("a".repeat(17)).ok).toBe(false);
    expect(parseUsername("Ada 2").ok).toBe(true);
  });

  it("keeps the schema version across reopen", () => {
    const file = path.join(
      os.tmpdir(),
      `ars-reopen-${process.pid}-${Math.random().toString(16).slice(2)}.db`,
    );
    const first = openDatabase(file);
    findOrCreatePlayer(first, "Pip", "frog");
    const version = first.pragma("user_version", { simple: true });
    first.close();
    const second = openDatabase(file);
    opened.push({ db: second, file });
    expect(second.pragma("user_version", { simple: true })).toBe(version);
    expect(listPlayers(second)).toHaveLength(1);
  });
});

describe("progress", () => {
  it("records a win, unlocks the next level, and keeps a loss on the same level", () => {
    const db = tempDb();
    const { player } = findOrCreatePlayer(db, "ARS", "panda");
    expect(getProgress(db, player.id, "tug-of-war").currentLevel).toBe(1);

    const won = recordLevelResult(db, {
      playerId: player.id,
      gameSlug: "tug-of-war",
      level: 1,
      won: true,
      correct: 10,
      wrong: 0,
      timeouts: 0,
    });
    expect(won.currentLevel).toBe(2);
    expect(won.highestLevel).toBe(2);
    expect(bestStarsByLevel(db, player.id, "tug-of-war")).toEqual({ "1": 3 });

    const lost = recordLevelResult(db, {
      playerId: player.id,
      gameSlug: "tug-of-war",
      level: 2,
      won: false,
      correct: 2,
      wrong: 7,
      timeouts: 0,
    });
    expect(lost.currentLevel).toBe(2);
    expect(lost.highestLevel).toBe(2);

    const replay = recordLevelResult(db, {
      playerId: player.id,
      gameSlug: "tug-of-war",
      level: 1,
      won: true,
      correct: 14,
      wrong: 4,
      timeouts: 0,
    });
    expect(replay.currentLevel).toBe(2);
    expect(replay.highestLevel).toBe(2);
    expect(bestStarsByLevel(db, player.id, "tug-of-war")["1"]).toBe(3);

    const results = db
      .prepare(`SELECT won, stars, level FROM level_results ORDER BY id`)
      .all() as { won: number; stars: number; level: number }[];
    expect(results).toEqual([
      { won: 1, stars: 3, level: 1 },
      { won: 0, stars: 0, level: 2 },
      { won: 1, stars: 1, level: 1 },
    ]);
  });

  it("keeps one player's unlocked level off another player", () => {
    const db = tempDb();
    const ada = findOrCreatePlayer(db, "Ada", "fox").player;
    const ars = findOrCreatePlayer(db, "ARS", "owl").player;

    recordLevelResult(db, {
      playerId: ada.id,
      gameSlug: "tug-of-war",
      level: 1,
      won: true,
      correct: 10,
      wrong: 0,
      timeouts: 0,
    });

    expect(getProgress(db, ada.id, "tug-of-war")).toMatchObject({
      currentLevel: 2,
      highestLevel: 2,
    });
    expect(getProgress(db, ars.id, "tug-of-war")).toMatchObject({
      currentLevel: 1,
      highestLevel: 1,
    });
    expect(bestStarsByLevel(db, ars.id, "tug-of-war")).toEqual({});
    expect(bestStarsByLevel(db, ada.id, "tug-of-war")).toEqual({ "1": 3 });
  });

  it("refuses a locked level", () => {
    const db = tempDb();
    const { player } = findOrCreatePlayer(db, "Nova", "cat");
    expect(() =>
      recordLevelResult(db, {
        playerId: player.id,
        gameSlug: "tug-of-war",
        level: 3,
        won: true,
        correct: 10,
        wrong: 0,
        timeouts: 0,
      }),
    ).toThrow(/locked/i);
  });
});

const V1 = `
CREATE TABLE players (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  avatar TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_played_at TEXT NOT NULL
);
CREATE TABLE game_progress (
  player_id INTEGER NOT NULL,
  game_slug TEXT NOT NULL,
  current_level INTEGER NOT NULL,
  highest_level INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (player_id, game_slug),
  FOREIGN KEY (player_id) REFERENCES players(id)
);
CREATE TABLE level_results (
  id INTEGER PRIMARY KEY,
  player_id INTEGER NOT NULL,
  game_slug TEXT NOT NULL,
  level INTEGER NOT NULL,
  won INTEGER NOT NULL,
  correct INTEGER NOT NULL,
  wrong INTEGER NOT NULL,
  timeouts INTEGER NOT NULL,
  stars INTEGER NOT NULL,
  played_at TEXT NOT NULL,
  FOREIGN KEY (player_id) REFERENCES players(id)
);
`;

describe("warrior", () => {
  it("upgrades a v1 database and keeps the player", () => {
    const file = path.join(os.tmpdir(), `ars-v1-${process.pid}-${Math.random().toString(16).slice(2)}.db`);
    const legacy = new Database(file);
    legacy.exec(V1);
    legacy.pragma("user_version = 1");
    legacy
      .prepare(
        `INSERT INTO players (username, avatar, created_at, last_played_at)
         VALUES ('Ada', 'fox', 't', 't')`,
      )
      .run();
    legacy.close();
    const db = openDatabase(file);
    opened.push({ db, file });
    expect(db.pragma("user_version", { simple: true })).toBe(2);
    expect(listPlayers(db)[0]?.username).toBe("Ada");
    expect(getProgress(db, 1, "math-mines").coins).toBe(0);
  });

  it("keeps loot after a loss, clamps a wild haul, and hides it from the other player", () => {
    const db = tempDb();
    const ada = findOrCreatePlayer(db, "Ada", "fox").player;
    const ars = findOrCreatePlayer(db, "ARS", "owl").player;
    const lost = recordMinesLevel(db, {
      playerId: ada.id,
      gameSlug: "math-mines",
      level: 1,
      outcome: "lost",
      correct: 1,
      wrong: 3,
      timeouts: 0,
      coins: 20,
      items: ["boots-1"],
    });
    expect(lost.coins).toBe(20);
    expect(lost.items).toEqual([{ itemId: "boots-1", equipped: true }]);
    expect(getProgress(db, ada.id, "math-mines")).toMatchObject({
      currentLevel: 1,
      highestLevel: 1,
      coins: 20,
    });

    expect(() =>
      recordMinesLevel(db, {
        playerId: ada.id,
        gameSlug: "math-mines",
        level: 1,
        outcome: "lost",
        correct: 0,
        wrong: 1,
        timeouts: 0,
        coins: 20,
        items: ["boots-1", "helmet-1"],
      }),
    ).toThrow(/too much gear/i);

    const won = recordMinesLevel(db, {
      playerId: ada.id,
      gameSlug: "math-mines",
      level: 1,
      outcome: "won",
      correct: 6,
      wrong: 0,
      timeouts: 0,
      coins: 99999,
      items: ["helmet-1"],
    });
    expect(won.coins).toBe(20 + maxCoinsForLevel(1));
    expect(getProgress(db, ada.id, "math-mines").highestLevel).toBe(2);
    expect(getWarrior(db, ars.id, "math-mines")).toEqual({ coins: 0, items: [] });
  });

  it("buys gear the warrior can afford and wears a different piece in the slot", () => {
    const db = tempDb();
    const { player } = findOrCreatePlayer(db, "Ada", "fox");
    recordMinesLevel(db, {
      playerId: player.id,
      gameSlug: "math-mines",
      level: 1,
      outcome: "won",
      correct: 6,
      wrong: 0,
      timeouts: 0,
      coins: 15,
      items: ["boots-1"],
    });
    expect(() => buyItem(db, player.id, "math-mines", "sword-3")).toThrow(/locked/i);
    expect(() => buyItem(db, player.id, "math-mines", "costume-1")).not.toThrow();
    expect(() => buyItem(db, player.id, "math-mines", "costume-1")).toThrow(/owned/i);
    const broke = getWarrior(db, player.id, "math-mines");
    expect(broke.coins).toBe(15 - 12);
    expect(() => buyItem(db, player.id, "math-mines", "armour-1")).toThrow(/enough coins/i);

    recordMinesLevel(db, {
      playerId: player.id,
      gameSlug: "math-mines",
      level: 2,
      outcome: "won",
      correct: 7,
      wrong: 0,
      timeouts: 0,
      coins: 40,
      items: ["boots-2"],
    });
    const bronze = wearItem(db, player.id, "math-mines", "boots-1");
    expect(bronze.items.find((item) => item.itemId === "boots-1")?.equipped).toBe(true);
    expect(bronze.items.find((item) => item.itemId === "boots-2")?.equipped).toBe(false);
    const wooden = wearItem(db, player.id, "math-mines", "boots-2");
    expect(wooden.items.find((item) => item.itemId === "boots-2")?.equipped).toBe(true);
    expect(wooden.items.find((item) => item.itemId === "boots-1")?.equipped).toBe(false);
    const bare = unequipItem(db, player.id, "math-mines", "boots-2");
    expect(bare.items.filter((item) => item.itemId.startsWith("boots-")).every((item) => !item.equipped)).toBe(
      true,
    );
    expect(() => unequipItem(db, player.id, "math-mines", "helmet-8")).toThrow(/not owned/i);
  });
});
