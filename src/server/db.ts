/** The part of Cloudflare's D1 database the site uses (tests run it on SQLite). */
export interface Statement {
  bind(...args: unknown[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}
export interface Db { prepare(sql: string): Statement }
