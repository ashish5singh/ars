import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { runMigrations } from "./migrations";

const globalForDb = globalThis as unknown as { __arsDb?: Database.Database };

export function openDatabase(filePath: string): Database.Database {
  const db = new Database(filePath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 3000");
  runMigrations(db);
  return db;
}

export function getDb(): Database.Database {
  if (!globalForDb.__arsDb) {
    const dir = path.join(process.cwd(), "data");
    fs.mkdirSync(dir, { recursive: true });
    globalForDb.__arsDb = openDatabase(path.join(dir, "ars.db"));
  }
  return globalForDb.__arsDb;
}
