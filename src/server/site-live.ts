import { env } from "cloudflare:workers";
import { applyAnnouncements } from "../admin/announcements";
import { applyChurch } from "../admin/church";
import { applyCalendar, applyHome } from "../admin/content";
import { applyLeadership } from "../admin/leadership";
import { applyMinistries } from "../admin/ministries";
import { baseSite, type Media, type Site } from "../lib/site";
import type { Db } from "./db";
import { publishedDocs, type Docs } from "./docs";
import { listPhotos } from "./photos";

/** The site with these edits on it: published ones for visitors, a draft for the preview. */
export async function siteWith(db: Db, docs: Partial<Docs>): Promise<Site> {
  let { content } = baseSite;
  if (docs.home) content = applyHome(content, docs.home);
  if (docs.calendar) content = applyCalendar(content, docs.calendar);
  for (const slug of ["espoo", "helsinki"] as const) if (docs[slug]) content = applyChurch(content, slug, docs[slug]);
  if (docs.announcements) content = applyAnnouncements(content, docs.announcements);
  if (docs.leadership) content = applyLeadership(content, docs.leadership);
  // After Home and the churches: their lists only keep ministries that are on the site.
  if (docs.ministries) content = applyMinistries(content, docs.ministries);
  if (!Object.keys(docs).length) return { content, media: baseSite.media };
  const added = (await listPhotos(db)).map((p) => [p.id, { alt: p.alt, src: { src: `/media/${p.id}/`, width: p.width, height: p.height, format: "jpg" } }]);
  return { content, media: { ...baseSite.media, ...Object.fromEntries(added) } as Media };
}

export async function loadLiveSite(): Promise<Site> {
  const { DB } = env as unknown as { DB: Db };
  return siteWith(DB, await publishedDocs(DB));
}
