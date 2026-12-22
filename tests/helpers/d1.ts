import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import type { Db } from "../../src/server/db";

/** The real migrations on an in-memory SQLite, with the few D1 calls the site uses. */
export function testDb(): Db {
  const db = new DatabaseSync(":memory:");
  const dir = new URL("../../migrations/", import.meta.url);
  for (const f of readdirSync(dir).sort()) db.exec(readFileSync(new URL(f, dir), "utf8"));
  return {
    prepare(sql: string) {
      let args: SQLInputValue[] = [];
      const st = {
        bind(...a: unknown[]) { args = a as SQLInputValue[]; return st; },
        async first<T>() { return (db.prepare(sql).get(...args) as T | undefined) ?? null; },
        async all<T>() { return { results: db.prepare(sql).all(...args) as T[] }; },
        async run() { return { meta: { changes: Number(db.prepare(sql).run(...args).changes) } }; },
      };
      return st;
    },
  };
}
