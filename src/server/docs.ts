/** Home, the calendar and later pages: one draft and one published copy of each. */
import { calendarSchema, checkCalendar, checkHome, homeSchema, type CalendarDraft, type FieldProblem, type HomeDraft } from "../admin/content";
import { checkChurch, churchSchema, type ChurchDraft } from "../admin/church";
import { announcementsSchema, checkAnnouncements, type AnnouncementsDraft } from "../admin/announcements";
import { checkLeadership, leadershipSchema, type LeadershipDraft } from "../admin/leadership";
import { checkMinistries, ministriesSchema, type MinistriesDraft } from "../admin/ministries";
import { todayInFinland } from "../lib/bulletin-weeks";
import type { Db } from "./db";
import { missingFiles } from "./files";

export interface Docs { home: HomeDraft; calendar: CalendarDraft; espoo: ChurchDraft; helsinki: ChurchDraft; announcements: AnnouncementsDraft; leadership: LeadershipDraft; ministries: MinistriesDraft }
export type DocKey = keyof Docs;
export const DOCS = {
  home: { schema: homeSchema, check: (d: unknown) => checkHome(d as HomeDraft) },
  calendar: { schema: calendarSchema, check: (d: unknown) => checkCalendar(d as CalendarDraft) },
  espoo: { schema: churchSchema, check: (d: unknown) => checkChurch(d as ChurchDraft) },
  helsinki: { schema: churchSchema, check: (d: unknown) => checkChurch(d as ChurchDraft) },
  announcements: { schema: announcementsSchema, check: (d: unknown) => checkAnnouncements(d as AnnouncementsDraft) },
  leadership: { schema: leadershipSchema, check: (d: unknown) => checkLeadership(d as LeadershipDraft) },
  ministries: { schema: ministriesSchema, check: (d: unknown) => checkMinistries(d as MinistriesDraft) },
};
export const isDocKey = (k: string | undefined): k is DocKey => !!k && Object.hasOwn(DOCS, k);

interface Row { draft: string; published: string | null; version: number }
export interface Doc<K extends DocKey> { draft: Docs[K]; version: number; live: boolean; changed: boolean }

export async function getDoc<K extends DocKey>(db: Db, key: K): Promise<Doc<K> | null> {
  const r = await db.prepare("SELECT draft, published, version FROM content WHERE key = ?").bind(key).first<Row>();
  return r && { draft: DOCS[key].schema.parse(JSON.parse(r.draft)) as Docs[K], version: r.version, live: r.published !== null, changed: r.published !== r.draft };
}

export type SaveResult = { ok: true; version: number } | { ok: false; reason: "conflict" };

/** `version` is the one the editor started from (0: never saved); if someone saved since, nothing is written. */
export async function saveDoc<K extends DocKey>(db: Db, key: K, draft: Docs[K], version: number, now = new Date()): Promise<SaveResult> {
  const json = JSON.stringify(draft), at = now.toISOString();
  const r = version === 0
    ? await db.prepare("INSERT INTO content (key, draft, updated_at) VALUES (?, ?, ?) ON CONFLICT (key) DO NOTHING").bind(key, json, at).run()
    : await db.prepare("UPDATE content SET draft = ?, version = version + 1, updated_at = ? WHERE key = ? AND version = ?").bind(json, at, key, version).run();
  return r.meta.changes ? { ok: true, version: version + 1 } : { ok: false, reason: "conflict" };
}

export async function publishDoc(db: Db, key: DocKey, version: number, now = new Date()): Promise<{ ok: true } | { ok: false; reason: "conflict" } | { ok: false; reason: "problems"; problems: FieldProblem[] }> {
  const d = await getDoc(db, key);
  if (!d || d.version !== version) return { ok: false, reason: "conflict" };
  const problems = [...DOCS[key].check(d.draft), ...(await missingFiles(db, d.draft, todayInFinland(now)))];
  if (problems.length) return { ok: false, reason: "problems", problems };
  const r = await db.prepare("UPDATE content SET published = draft, published_at = ? WHERE key = ? AND version = ?").bind(now.toISOString(), key, version).run();
  if (!r.meta.changes) return { ok: false, reason: "conflict" };
  await siteChanged(db);
  return { ok: true };
}

export async function discardDoc(db: Db, key: DocKey, now = new Date()) {
  await db.prepare("UPDATE content SET draft = published, version = version + 1, updated_at = ? WHERE key = ? AND published IS NOT NULL").bind(now.toISOString(), key).run();
}

/** What visitors see. A copy that no longer fits its shape is left out (the site's own words show) and reported. */
export async function publishedDocs(db: Db): Promise<Partial<Docs>> {
  const rows = (await db.prepare("SELECT key, published FROM content WHERE published IS NOT NULL").all<{ key: string; published: string }>()).results;
  const out: Partial<Record<DocKey, unknown>> = {};
  for (const r of rows) {
    if (!isDocKey(r.key)) continue;
    const p = DOCS[r.key].schema.safeParse(JSON.parse(r.published));
    if (p.success) out[r.key] = p.data; else console.error(`Published "${r.key}" does not fit its shape`, p.error.message);
  }
  return out as Partial<Docs>;
}

export const siteChanged = (db: Db) => db.prepare("UPDATE site_state SET version = version + 1 WHERE id = 1").run();
export const siteVersion = async (db: Db) => (await db.prepare("SELECT version FROM site_state WHERE id = 1").first<{ version: number }>())!.version;
