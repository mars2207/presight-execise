import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { env } from "../config/env.js";

let db: DatabaseSync | undefined;

/**
 * Lazily opens (and migrates) the singleton SQLite connection.
 * Safe to call repeatedly; the connection is created once per process.
 */
export function getDb(): DatabaseSync {
  if (db) return db;

  fs.mkdirSync(path.dirname(env.dbPath), { recursive: true });

  db = new DatabaseSync(env.dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  migrate(db);

  return db;
}

function migrate(connection: DatabaseSync): void {
  const schemaPath = path.resolve(import.meta.dirname, "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf-8");
  connection.exec(schema);
}

export function closeDb(): void {
  db?.close();
  db = undefined;
}
