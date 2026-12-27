/** Pages built live are kept ready-made until something is published, the day changes, the Sunday services are over (18:00) or a new version of the site goes up. */
import { lookAhead, todayInFinland } from "../lib/bulletin-weeks";
import type { Db } from "./db";

export async function cachedPage(db: Db, path: string, build: string, render: () => Promise<Response>): Promise<Response> {
  const row = await db.prepare("SELECT s.version, p.stamp, p.html FROM site_state s LEFT JOIN page_cache p ON p.path = ? WHERE s.id = 1").bind(path).first<{ version: number; stamp: string | null; html: string | null }>();
  // Taken before the page is made: something published meanwhile makes this copy out of date, never wrong for good.
  const stamp = `${build}|${row?.version}|${todayInFinland()}|${lookAhead()}`;
  const page = (html: string) => new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" } });
  if (row?.html && row.stamp === stamp) return page(row.html);
  const res = await render();
  if (res.status !== 200 || !res.headers.get("content-type")?.startsWith("text/html")) return res;
  const html = await res.text();
  await db.prepare("INSERT INTO page_cache (path, stamp, html) VALUES (?, ?, ?) ON CONFLICT (path) DO UPDATE SET stamp = excluded.stamp, html = excluded.html").bind(path, stamp, html).run();
  return page(html);
}
