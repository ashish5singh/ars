import type Database from "better-sqlite3";

const MIGRATIONS = [
  `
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
  `,
  `
  ALTER TABLE game_progress ADD COLUMN coins INTEGER NOT NULL DEFAULT 0;

  CREATE TABLE player_items (
    player_id INTEGER NOT NULL,
    game_slug TEXT NOT NULL,
    item_id TEXT NOT NULL,
    equipped INTEGER NOT NULL DEFAULT 0,
    acquired_at TEXT NOT NULL,
    PRIMARY KEY (player_id, game_slug, item_id),
    FOREIGN KEY (player_id) REFERENCES players(id)
  );
  `,
];

function userVersion(db: Database.Database): number {
  const value = db.pragma("user_version", { simple: true });
  return typeof value === "number" ? value : Number(value);
}

export function runMigrations(db: Database.Database) {
  const current = userVersion(db);
  for (let version = current; version < MIGRATIONS.length; version++) {
    const sql = MIGRATIONS[version];
    if (!sql) continue;
    const apply = db.transaction(() => {
      db.exec(sql);
    });
    apply();
    db.pragma(`user_version = ${version + 1}`);
  }
}
