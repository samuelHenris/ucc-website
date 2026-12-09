import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

export const DIST = new URL("../../dist/", import.meta.url).pathname;

/** Every built HTML page, keyed by its path relative to dist (e.g. "about/index.html"). */
export async function readDist(): Promise<Map<string, string>> {
  const pages = new Map<string, string>();
  async function walk(dir: string) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.name.endsWith(".html")) pages.set(relative(DIST, full), await readFile(full, "utf8"));
    }
  }
  await walk(DIST);
  return pages;
}
