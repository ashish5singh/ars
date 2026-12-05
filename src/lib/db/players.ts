import type Database from "better-sqlite3";

export type Player = {
  id: number;
  username: string;
  avatar: string;
  createdAt: string;
  lastPlayedAt: string;
};

type PlayerRow = {
  id: number;
  username: string;
  avatar: string;
  created_at: string;
  last_played_at: string;
};

const NAME_MESSAGE = "Use 1 to 16 letters, numbers, or spaces.";

export function parseUsername(
  input: string,
): { ok: true; name: string } | { ok: false; error: string } {
  const name = input.trim().replace(/\s+/g, " ");
  if (!/^[A-Za-z0-9 ]{1,16}$/.test(name)) {
    return { ok: false, error: NAME_MESSAGE };
  }
  return { ok: true, name };
}

function mapPlayer(row: PlayerRow): Player {
  return {
    id: row.id,
    username: row.username,
    avatar: row.avatar,
    createdAt: row.created_at,
    lastPlayedAt: row.last_played_at,
  };
}

export function listPlayers(db: Database.Database): Player[] {
  const rows = db
    .prepare(
      `SELECT id, username, avatar, created_at, last_played_at
       FROM players
       ORDER BY last_played_at DESC, id DESC`,
    )
    .all() as PlayerRow[];
  return rows.map(mapPlayer);
}

export function getPlayer(db: Database.Database, id: number): Player | null {
  const row = db
    .prepare(
      `SELECT id, username, avatar, created_at, last_played_at
       FROM players
       WHERE id = ?`,
    )
    .get(id) as PlayerRow | undefined;
  return row ? mapPlayer(row) : null;
}

export function findOrCreatePlayer(
  db: Database.Database,
  username: string,
  avatar: string,
): { player: Player; created: boolean } {
  const parsed = parseUsername(username);
  if (!parsed.ok) {
    throw new Error(parsed.error);
  }
  const existing = db
    .prepare(
      `SELECT id, username, avatar, created_at, last_played_at
       FROM players
       WHERE username = ?`,
    )
    .get(parsed.name) as PlayerRow | undefined;
  if (existing) {
    return { player: mapPlayer(existing), created: false };
  }

  const now = new Date().toISOString();
  try {
    const info = db
      .prepare(
        `INSERT INTO players (username, avatar, created_at, last_played_at)
         VALUES (?, ?, ?, ?)`,
      )
      .run(parsed.name, avatar, now, now);
    const player = getPlayer(db, Number(info.lastInsertRowid));
    if (!player) throw new Error("Player insert failed");
    return { player, created: true };
  } catch (error) {
    const again = db
      .prepare(
        `SELECT id, username, avatar, created_at, last_played_at
         FROM players
         WHERE username = ?`,
      )
      .get(parsed.name) as PlayerRow | undefined;
    if (again) return { player: mapPlayer(again), created: false };
    throw error;
  }
}

export function touchPlayer(db: Database.Database, id: number) {
  db.prepare(`UPDATE players SET last_played_at = ? WHERE id = ?`).run(
    new Date().toISOString(),
    id,
  );
}
