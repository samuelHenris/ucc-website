/** Sundays in the database: the admin's drafts and what visitors see. */
import { checkDraft, draftSchema, fromBulletins, toBulletins, type Problem, type SundayDraft } from "../admin/draft";
import { bulletinSchema, type Bulletin } from "../content/schema";
import type { Week } from "../lib/bulletin-weeks";
import type { Db } from "./db";
import { siteChanged } from "./docs";

interface Row { date: string; draft: string; published: string | null; version: number; updated_at: string; published_at: string | null }
export interface Sunday { date: string; draft: SundayDraft; version: number; live: boolean; /** The draft differs from what visitors see. */ changed: boolean; updatedAt: string }

const asSunday = (r: Row): Sunday => {
  const draft = draftSchema.parse(JSON.parse(r.draft));
  return {
    date: r.date, draft, version: r.version, live: r.published !== null, updatedAt: r.updated_at,
    changed: r.published !== null && JSON.stringify(toBulletins(r.date, draft)) !== r.published,
  };
};

export async function getSunday(db: Db, date: string): Promise<Sunday | null> {
  const r = await db.prepare("SELECT * FROM sundays WHERE date = ?").bind(date).first<Row>();
  return r ? asSunday(r) : null;
}

/** Newest first. */
export async function listSundays(db: Db, limit = 60): Promise<Sunday[]> {
  return (await db.prepare("SELECT * FROM sundays ORDER BY date DESC LIMIT ?").bind(limit).all<Row>()).results.map(asSunday);
}

export type SaveResult = { ok: true; version: number } | { ok: false; reason: "conflict" };

/** `version` is the one the editor started from (0 for a new Sunday); if someone saved since, nothing is written. */
export async function saveDraft(db: Db, date: string, draft: SundayDraft, version: number, now = new Date()): Promise<SaveResult> {
  const json = JSON.stringify(draft), at = now.toISOString();
  const r = version === 0
    ? await db.prepare("INSERT INTO sundays (date, draft, updated_at) VALUES (?, ?, ?) ON CONFLICT (date) DO NOTHING").bind(date, json, at).run()
    : await db.prepare("UPDATE sundays SET draft = ?, version = version + 1, updated_at = ? WHERE date = ? AND version = ?").bind(json, at, date, version).run();
  return r.meta.changes ? { ok: true, version: version + 1 } : { ok: false, reason: "conflict" };
}

export type PublishResult = { ok: true } | { ok: false; reason: "conflict" } | { ok: false; reason: "problems"; problems: Problem[] };

export async function publishSunday(db: Db, date: string, version: number, now = new Date()): Promise<PublishResult> {
  const s = await getSunday(db, date);
  if (!s || s.version !== version) return { ok: false, reason: "conflict" };
  const problems = checkDraft(date, s.draft);
  if (problems.length) return { ok: false, reason: "problems", problems };
  const list = toBulletins(date, s.draft);
  list.forEach((b) => bulletinSchema.parse(b));
  const r = await db.prepare("UPDATE sundays SET published = ?, published_at = ? WHERE date = ? AND version = ?").bind(JSON.stringify(list), now.toISOString(), date, version).run();
  if (!r.meta.changes) return { ok: false, reason: "conflict" };
  await siteChanged(db);
  return { ok: true };
}

export async function takeDown(db: Db, date: string, now = new Date()) {
  await db.prepare("UPDATE sundays SET published = NULL, published_at = NULL, updated_at = ? WHERE date = ?").bind(now.toISOString(), date).run();
  await siteChanged(db);
}

/** Put the draft back to what visitors see. */
export async function discardChanges(db: Db, date: string, now = new Date()) {
  const list = await publishedServices(db, date);
  if (list.length) await db.prepare("UPDATE sundays SET draft = ?, version = version + 1, updated_at = ? WHERE date = ?").bind(JSON.stringify(fromBulletins(list)), now.toISOString(), date).run();
}

export async function publishedWeeks(db: Db): Promise<Week[]> {
  const rows = (await db.prepare("SELECT date, (SELECT json_group_array(json_extract(value, '$.church')) FROM json_each(published)) AS churches FROM sundays WHERE published IS NOT NULL ORDER BY date DESC").all<{ date: string; churches: string }>()).results;
  return rows.map((r) => ({ date: r.date, churches: JSON.parse(r.churches) as Week["churches"] }));
}

export async function publishedServices(db: Db, date: string): Promise<Bulletin[]> {
  const r = await db.prepare("SELECT published FROM sundays WHERE date = ?").bind(date).first<{ published: string | null }>();
  return r?.published ? (JSON.parse(r.published) as Bulletin[]) : [];
}
