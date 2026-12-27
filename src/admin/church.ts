/** A church's own page as the admin edits it. Its service time and address are set here once, for the whole site. */
import { z } from "zod";
import type { MediaId, SiteContent } from "../content/schema";
import type { WelcomeTeam } from "../lib/welcome-team";
import { withServiceTimes } from "../lib/site-times";
import { focus, line, photo, type FieldProblem } from "./content";
import type { Usual } from "./draft";

export type Slug = "espoo" | "helsinki";
export const isSlug = (s: string | undefined): s is Slug => s === "espoo" || s === "helsinki";

export const churchSchema = z.object({
  hero: photo, heroFocus: focus, line: line(120),
  time: line(5), venue: line(80), address: line(120), area: line(40),
  hereTitle: line(60), hereNote: line(120),
  /** One per line, for the Contact page. */
  directions: line(1500),
  aboutLine: line(120), lead: line(400),
  /** Paragraphs, with an empty line between them. */
  about: line(3000),
  visitPhoto: photo, visit: z.array(z.object({ title: line(90), note: line(160) })).max(5),
  live: photo, liveFocus: focus,
  ministries: z.array(z.string().regex(/^[a-z0-9-]{1,60}$/)).max(40),
  /** The faces on the bulletin's visitor card. Left out until somebody changes them: the staff show, and follow the Senior Pastor sheet. */
  greeters: z.object({ note: line(60), people: z.array(z.object({ name: line(60), photo, focus })).max(12) }).optional(),
});
export type ChurchDraft = z.infer<typeof churchSchema>;
export type Greeters = NonNullable<ChurchDraft["greeters"]>;
export const greetersOf = (t: WelcomeTeam): Greeters => ({ note: t.note, people: t.people.map((p) => ({ name: p.name, photo: p.photo ?? "", focus: p.focus ?? "" })) });

const find = (c: SiteContent, slug: Slug) => c.churches.find((x) => x.slug === slug)!;
const id = (s: string) => s as MediaId;
const plain = (s: string) => s.trim().replace(/\.$/, "");

export function churchOf(c: SiteContent, slug: Slug): ChurchDraft {
  const x = find(c, slug), p = x.page, s = x.service;
  return {
    hero: x.heroImage, heroFocus: p.heroFocus ?? "", line: p.line ?? x.tagline,
    time: s.time, venue: s.venue ?? "", address: s.address, area: x.map.area,
    hereTitle: p.getHere.title, hereNote: p.getHere.note, directions: s.directions.join("\n"),
    aboutLine: p.aboutLine, lead: p.lead, about: x.about.join("\n\n"),
    visitPhoto: p.visitImage, visit: p.visit.map(({ title, note }) => ({ title, note })),
    live: p.liveImage, liveFocus: p.liveFocus ?? "", ministries: [...x.ministries],
    ...(x.welcomeTeam && { greeters: greetersOf(x.welcomeTeam) }),
  };
}

export function applyChurch(base: SiteContent, slug: Slug, d: ChurchDraft): SiteContent {
  const c = structuredClone(base), x = find(c, slug), p = x.page, s = x.service;
  // The credit belongs to the photo it came with.
  if (x.heroImage !== d.hero) delete p.heroCredit;
  x.heroImage = id(d.hero);
  if (d.heroFocus) p.heroFocus = d.heroFocus; else delete p.heroFocus;
  if (plain(d.line) !== x.tagline) p.line = plain(d.line); else delete p.line;
  s.time = d.time;
  if (d.venue.trim()) s.venue = d.venue.trim(); else delete s.venue;
  if (s.address !== d.address.trim()) delete s.geo;
  s.address = d.address.trim();
  x.map.area = d.area.trim();
  p.getHere = { title: d.hereTitle.trim(), note: d.hereNote.trim() };
  s.directions = d.directions.split("\n").map((l) => l.trim()).filter(Boolean);
  p.aboutLine = d.aboutLine.trim(); p.lead = d.lead.trim();
  x.about = d.about.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
  p.visitImage = id(d.visitPhoto);
  p.visit = d.visit.map((v) => ({ title: v.title.trim(), note: v.note.trim() }));
  p.liveImage = id(d.live);
  if (d.liveFocus) p.liveFocus = d.liveFocus; else delete p.liveFocus;
  x.ministries = [...d.ministries];
  if (d.greeters) x.welcomeTeam = { note: d.greeters.note.trim(), people: d.greeters.people.map((t) => ({ name: t.name.trim(), ...(t.photo && { photo: id(t.photo) }), ...(t.photo && t.focus && { focus: t.focus }) })) };
  else delete x.welcomeTeam;
  // The menu names the time too: "UCC Espoo, 10:30".
  for (const m of c.site.menu) for (const l of m.children ?? []) if (l.href === `/${slug}/`) l.label = withServiceTimes(l.label, c);
  return c;
}

export function checkChurch(d: ChurchDraft): FieldProblem[] {
  const out: FieldProblem[] = [];
  const need = (ok: unknown, field: string, message: string) => { if (!ok) out.push({ field, message }); };
  need(d.hero, "hero", "Opening: choose a photo.");
  need(d.line.trim(), "line", "Opening: add the line on the photo.");
  need(/^([01]\d|2[0-3]):[0-5]\d$/.test(d.time), "time", "Time and place: set the time of the service.");
  need(d.address.trim(), "address", "Time and place: add the address.");
  need(d.area.trim(), "area", "Time and place: add the part of town.");
  need(d.hereTitle.trim(), "hereTitle", "Time and place: add the nearest stop.");
  need(d.hereNote.trim(), "hereNote", "Time and place: say how far it is from the stop.");
  need(d.aboutLine.trim(), "aboutLine", "About: add the short line.");
  need(d.lead.trim(), "lead", "About: add the opening sentence.");
  need(d.about.trim(), "about", "About: add the text.");
  need(d.visitPhoto, "visitPhoto", "First visit: choose a photo.");
  need(d.visit.length >= 3, "visit", "First visit: add at least three steps.");
  d.visit.forEach((v, i) => need(v.title.trim(), `visit.${i}.title`, `First visit: step ${i + 1} needs its first line.`));
  need(d.live, "live", "Watch live: choose a picture.");
  need(d.ministries.length, "ministries", "Ministries: choose at least one.");
  d.greeters?.people.forEach((t, i) => need(t.name.trim(), `greeters.${i}.name`, `Welcome team: person ${i + 1} needs a name.`));
  return out;
}

/** What a new Sunday starts with. A combined service is at the Espoo time and place. */
export function usualOf(c: SiteContent): Usual {
  const one = (slug: Slug) => {
    const x = find(c, slug), s = x.service, town = x.name.replace("UCC ", "");
    const street = s.address.split(",")[0]!.replace(/\s*\(.*?\)/g, "").trim();
    return { time: s.time, place: s.venue ? `${s.venue}, ${x.map.area}` : `${street}, ${town}` };
  };
  return { espoo: one("espoo"), helsinki: one("helsinki"), both: one("espoo") };
}
