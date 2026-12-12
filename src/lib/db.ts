import "server-only";
import fs from "node:fs";
import path from "node:path";
import { buildSeed } from "./seed";
import type { DB } from "./types";

/**
 * Demo data store.
 *
 * For a reliable hackathon demo the app runs with zero external services: data lives
 * in memory and is persisted to a JSON file after every write. The shape mirrors the
 * Postgres schema in supabase/schema.sql one-to-one (one array per table), so moving to
 * Supabase means swapping this module, not the domain logic in game.ts.
 */

const DATA_FILE =
  process.env.FANSTAGE_DATA_FILE ||
  (process.env.VERCEL ? "/tmp/fanstage-db.json" : path.join(process.cwd(), ".data", "db.json"));

const g = globalThis as unknown as { __fanstageDb?: DB };

function load(): DB {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as DB;
    }
  } catch (err) {
    console.warn("[db] could not read data file, reseeding", err);
  }
  const seeded = buildSeed();
  persist(seeded);
  return seeded;
}

function persist(db: DB) {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(db));
  } catch (err) {
    console.warn("[db] could not persist data file", err);
  }
}

export function getDb(): DB {
  if (!g.__fanstageDb) g.__fanstageDb = load();
  return g.__fanstageDb;
}

/** Run a mutation atomically (single-threaded Node) and persist. */
export function mutate<T>(fn: (db: DB) => T): T {
  const db = getDb();
  const result = fn(db);
  persist(db);
  return result;
}

export function resetDb() {
  g.__fanstageDb = buildSeed();
  persist(g.__fanstageDb);
}

export function uid(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
