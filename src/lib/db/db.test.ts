import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type Database from "better-sqlite3";
import { openDatabase } from "./index";
import { findOrCreatePlayer, getPlayer, listPlayers, parseUsername } from "./players";
import { bestStarsByLevel, getProgress, recordLevelResult } from "./progress";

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
