/** PDFs the church added, and the nightly clean-up that deletes them a week after the last day they were needed. */
import { fileIdOf } from "../lib/links";
import { addDays } from "../lib/bulletin-weeks";
import type { Db } from "./db";

export const KEEP_DAYS = 7;
export interface StoredFile { id: string; name: string; size: number; /** How many pages have a picture. */ pages: number }
/** Where the PDF and its pictures are in the store. */
export const storeKeys = (f: { id: string; pages: number }) => [`${f.id}.pdf`, ...Array.from({ length: f.pages }, (_, i) => `${f.id}/${i + 1}.jpg`)];
export const listFiles = async (db: Db) => (await db.prepare("SELECT id, name, size, pages FROM files").all<StoredFile>()).results;
export const addFile = (db: Db, f: StoredFile, today: string, now = new Date()) =>
  db.prepare("INSERT INTO files (id, name, size, pages, created_at, last_used) VALUES (?, ?, ?, ?, ?, ?)").bind(f.id, f.name, f.size, f.pages, now.toISOString(), today).run();
export const forgetFile = (db: Db, id: string) => db.prepare("DELETE FROM files WHERE id = ?").bind(id).run();
/** Every PDF starts with this; a few bytes may come before it. */
export const isPdf = (b: Uint8Array) => new TextDecoder("latin1").decode(b.subarray(0, 1024)).includes("%PDF-");

interface Item { links?: { href: string }[]; date?: string; until?: string; name?: string; title?: string }
const realDate = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** For each PDF in a saved draft or published copy: the last day it is needed, no later than today (today: still needed). */
export function lastNeeded(json: string, today: string, into = new Map<string, string>()): Map<string, string> {
  const doc = JSON.parse(json) as { events?: Item[]; notices?: Item[] };
  for (const item of [...(doc.events ?? []), ...(doc.notices ?? [])]) {
    const end = item.date ?? item.until;
    // No end, or not reached yet: needed today.
    const day = realDate(end) && end < today ? end : today;
    for (const l of item.links ?? []) {
      const id = fileIdOf(l.href);
      if (id && day > (into.get(id) ?? "")) into.set(id, day);
    }
  }
  return into;
}

/** Coming events and notices with a PDF that the clean-up has already deleted, such as an old event moved to a new date. */
export async function missingFiles(db: Db, draft: unknown, today: string): Promise<{ field: string; message: string }[]> {
  const { events, notices } = draft as { events?: Item[]; notices?: Item[] };
  const found = (list: Item[] | undefined, at: string) => (list ?? []).flatMap((item, i) => {
    const end = item.date ?? item.until;
    if (realDate(end) && end < today) return [];
    return (item.links ?? []).flatMap((l, k) => { const id = fileIdOf(l.href); return id ? [{ id, field: `${at}${i}.links.${k}.href`, message: `${item.name || item.title || "Untitled"}: this PDF has been deleted. Add it again, or remove it.` }] : []; });
  });
  const used = [...found(events, ""), ...found(notices, "notices.")];
  if (!used.length) return [];
  const there = new Set((await listFiles(db)).map((f) => f.id));
  return used.filter((u) => !there.has(u.id)).map(({ field, message }) => ({ field, message }));
}

/** Runs every night. If any of the content cannot be read, it stops before deleting anything. */
export async function cleanUpFiles(db: Db, store: { delete(key: string): Promise<void> }, today: string): Promise<string[]> {
  const rows = (await db.prepare("SELECT draft, published FROM content WHERE key IN ('calendar', 'announcements')").all<{ draft: string; published: string | null }>()).results;
  const needed = new Map<string, string>();
  for (const r of rows) for (const json of [r.draft, r.published]) if (json) lastNeeded(json, today, needed);
  for (const [id, day] of needed) await db.prepare("UPDATE files SET last_used = ? WHERE id = ? AND last_used < ?").bind(day, id, day).run();
  const old = (await db.prepare("SELECT id, pages FROM files WHERE last_used <= ?").bind(addDays(today, -KEEP_DAYS)).all<{ id: string; pages: number }>()).results;
  // The files first: if that fails, the row stays and the next night tries again.
  for (const f of old) { for (const key of storeKeys(f)) await store.delete(key); await forgetFile(db, f.id); }
  return old.map((f) => f.id);
}
