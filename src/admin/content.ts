/** Home and the calendar as the admin edits them, and how the edits go back into the site's content. */
import { z } from "zod";
import type { Event, MediaId, SiteContent } from "../content/schema";
import { content as siteContent } from "../content/site";
import { fileIdOf, goodLink, MAX_LINKS, MAX_PAGES, MAX_PDF, tidyLink, type SiteLink } from "../lib/links";
import { usualMarks } from "../lib/marks";
import { ICON_IDS } from "../lib/ministry-icons";

export interface FieldProblem { field: string; message: string }

export const line = (max = 300) => z.string().max(max);
/** A photo of the project ("courtyard") or one the church added ("up-…"). */
export const photo = z.string().regex(/^[A-Za-z0-9-]{0,60}$/);
export const focus = z.string().regex(/^(?:center|\d{1,3}%) \d{1,3}%$/).or(z.literal(""));
/** Links and files as they are typed; half-filled ones are kept in the draft. */
export const linksDraft = z.array(z.object({ label: line(40), href: line(400), size: z.number().int().positive().max(MAX_PDF).optional(), pages: z.array(z.tuple([z.number().int().min(1).max(3000), z.number().int().min(1).max(6000)])).max(MAX_PAGES).optional() })).max(MAX_LINKS);
/** The finished ones, for the site. */
export const linksOf = (list: SiteLink[]): SiteLink[] =>
  list.map((l) => ({ label: l.label.trim(), href: tidyLink(l.href), ...(fileIdOf(l.href) && { ...(l.size && { size: l.size }), ...(l.pages?.length && { pages: l.pages }) }) })).filter((l) => l.label && goodLink(l.href));
export const checkLinks = (list: SiteLink[], field: string, name: string): FieldProblem[] => list.flatMap((l, k) => [
  ...(l.label.trim() ? [] : [{ field: `${field}.${k}.label`, message: `${name}: a ${fileIdOf(l.href) ? "PDF" : "link"} needs a name.` }]),
  ...(goodLink(tidyLink(l.href)) ? [] : [{ field: `${field}.${k}.href`, message: `${name}: a web address should start with https://` }]),
]);
const church = z.object({ photo, tagline: line(), details: z.tuple([line(), line()]) });

/** Home saved before its highlighted words could be chosen has the usual ones. */
const missionMarks = (statement: string) => usualMarks(statement, siteContent.mission.value.points.map((p) => p.title));
const withMarks = (d: unknown): unknown => (d && typeof d === "object" && !("marks" in d) && "mission" in d ? { ...d, marks: missionMarks(String(d.mission)) } : d);

export const homeSchema = z.preprocess(withMarks, z.object({
  line: line(),
  slides: z.array(z.object({ photo, focus })).max(8),
  mission: line(1000),
  /** Places of the highlighted words in it (lib/marks.ts). */
  marks: z.array(z.number().int().min(0).max(1000)).max(500),
  who: z.object({ lead: line(), items: z.array(z.object({ title: line(40), tagline: line(60), heading: line(80), text: line(600) })).length(3) }),
  churches: z.object({ line: line(), espoo: church, helsinki: church }),
  ministries: z.object({ photo, verse: line(400), ref: line(80), items: z.preprocess(withPages, z.array(z.object({ label: line(40), when: line(40), photo, icon: z.enum(ICON_IDS), /** The page it opens; empty for none. */ href: z.string().regex(/^(?:\/ministries\/[a-z0-9-]{1,60}\/)?$/) })).max(15)) }),
}));
export type HomeDraft = z.infer<typeof homeSchema>;

/** Home saved before ministries could be added: the drawing and the page came from the place in the row. */
function withPages(items: unknown): unknown {
  if (!Array.isArray(items)) return items;
  return items.map((m, i) => (m && typeof m === "object" && !("icon" in m) ? { icon: siteContent.ministries.items[i]?.icon ?? "star", href: siteContent.ministries.items[i]?.href ?? "", ...m } : m));
}

const eventDraft = z.object({
  /** The end of its page's address; empty for the site's first events. */
  id: z.string().regex(/^(?:[a-z0-9]{5})?$/),
  name: line(120), date: line(10), start: line(5), end: line(5), place: line(160), church: z.enum(["both", "espoo", "helsinki"]), ministry: line(60),
  image: photo, text: line(400),
  /** Paragraphs, with an empty line between them. */
  about: line(5000),
  /** One point per line. */
  notes: line(800),
  email: line(120), popup: z.boolean(), links: linksDraft.default([]),
  /** Kept from the site's first events; not edited here. */
  featured: z.boolean().optional(), example: z.boolean().optional(),
});
export const calendarSchema = z.object({ events: z.array(z.preprocess(older, eventDraft)).max(300) });
export type EventDraft = z.infer<typeof eventDraft>;
export interface CalendarDraft { events: EventDraft[] }

/** A calendar saved before events had their own words: those come from the site's first events, by name. */
function older(e: unknown): unknown {
  if (!e || typeof e !== "object" || "text" in e) return e;
  const was = e as Partial<EventDraft>, first = calendarOf(siteContent).events.find((x) => x.name === was.name);
  const more = { id: "", image: "", text: "", about: "", notes: "", email: "", popup: false, links: [] };
  if (!first) return { ...more, ...was };
  // Carols was on two dates: the 20th here, the 25th in its announcement.
  const carols = was.date === "2026-12-20" && first.date === "2026-12-25" ? { date: first.date, place: first.place } : {};
  return { ...more, ...first, ...was, ...carols };
}

const slugs = ["espoo", "helsinki"] as const;
const id = (s: string) => s as MediaId;

export function homeOf(c: SiteContent): HomeDraft {
  const one = (slug: "espoo" | "helsinki") => {
    const x = c.churches.find((k) => k.slug === slug)!;
    return { photo: x.cardImage as string, tagline: x.tagline, details: [x.map.firstVisit[0]!.text, x.map.firstVisit[1]!.text] as [string, string] };
  };
  return {
    line: c.site.subtitle,
    slides: (c.homeHeroSlides ?? [{ image: c.homeHeroImage, focus: "" }]).map((s) => ({ photo: s.image, focus: s.focus ?? "" })),
    mission: c.mission.value.statement,
    marks: c.mission.value.marks ?? missionMarks(c.mission.value.statement),
    who: { lead: c.whoWeAre.lead, items: c.whoWeAre.items.map(({ title, tagline, heading, text }) => ({ title, tagline, heading, text })) },
    churches: { line: c.churchesSection.eyebrow, espoo: one("espoo"), helsinki: one("helsinki") },
    ministries: {
      photo: c.ministries.image, verse: c.ministries.verse?.text ?? "", ref: c.ministries.verse?.ref ?? "",
      items: c.ministries.items.map((m) => ({ label: m.label, when: m.when ?? "", photo: m.image ?? "", icon: m.icon, href: m.href ?? "" })),
    },
  };
}

export function applyHome(base: SiteContent, h: HomeDraft): SiteContent {
  const c = structuredClone(base);
  c.site.subtitle = h.line.trim();
  c.homeHeroImage = id(h.slides[0]?.photo ?? base.homeHeroImage);
  if (h.slides.length > 1) c.homeHeroSlides = h.slides.map((s) => ({ image: id(s.photo), ...(s.focus && { focus: s.focus }) }));
  else delete c.homeHeroSlides;
  c.mission.value.statement = h.mission.trim();
  if (String(h.marks) === String(missionMarks(h.mission))) delete c.mission.value.marks; else c.mission.value.marks = [...h.marks];
  c.whoWeAre.lead = h.who.lead.trim();
  // The names in the circles stay: the drawing belongs to them.
  c.whoWeAre.items.forEach((x, i) => { const e = h.who.items[i]; if (e) Object.assign(x, { tagline: e.tagline.trim(), heading: e.heading.trim(), text: e.text.trim() }); });
  c.churchesSection.eyebrow = h.churches.line.trim().replace(/\.$/, "");
  for (const slug of slugs) {
    const x = c.churches.find((k) => k.slug === slug)!, e = h.churches[slug];
    x.cardImage = id(e.photo); x.tagline = e.tagline.trim().replace(/\.$/, "");
    x.map.firstVisit[0]!.text = e.details[0].trim(); x.map.firstVisit[1]!.text = e.details[1].trim();
  }
  c.ministries.image = id(h.ministries.photo);
  if (h.ministries.verse.trim()) c.ministries.verse = { text: h.ministries.verse.trim(), ref: h.ministries.ref.trim() };
  else delete c.ministries.verse;
  // A draft with none left is refused by checkHome; its preview keeps the circles out.
  c.ministries.items = h.ministries.items.map((e) => ({
    label: e.label.trim(), icon: e.icon, ...(e.href && { href: e.href }), ...(e.photo && { image: id(e.photo) }), ...(e.when.trim() && { when: e.when.trim() }),
  }));
  return c;
}

export function checkHome(h: HomeDraft): FieldProblem[] {
  const out: FieldProblem[] = [];
  const need = (value: string, field: string, message: string) => { if (!value.trim()) out.push({ field, message }); };
  if (!h.slides.length || h.slides.some((s) => !s.photo)) out.push({ field: "slides", message: "Opening: add at least one photo." });
  need(h.line, "line", "Opening: add the line under the church’s name.");
  need(h.mission, "mission", "Our mission: add the mission statement.");
  need(h.who.lead, "who.lead", "Who we are: add the opening sentence.");
  h.who.items.forEach((i, n) => (["tagline", "heading", "text"] as const).forEach((k) => need(i[k], `who.${n}.${k}`, `Who we are, ${i.title}: fill in the ${k === "tagline" ? "short line" : k}.`)));
  need(h.churches.line, "churches.line", "Our churches: add the line under the title.");
  for (const s of slugs) {
    const name = s === "espoo" ? "Espoo" : "Helsinki", c = h.churches[s];
    need(c.photo, `churches.${s}.photo`, `${name}: choose a photo.`);
    need(c.tagline, `churches.${s}.tagline`, `${name}: add the short description.`);
    c.details.forEach((d, i) => need(d, `churches.${s}.${i}`, `${name}: fill in both practical lines.`));
  }
  need(h.ministries.photo, "ministries.photo", "Ministries: choose the background photo.");
  if (h.ministries.verse.trim()) need(h.ministries.ref, "ministries.ref", "Ministries: say where the verse is from.");
  if (!h.ministries.items.length) out.push({ field: "ministries", message: "Ministries: add at least one." });
  h.ministries.items.forEach((m, i) => need(m.label, `ministries.${i}.label`, `Ministries: circle ${i + 1} needs a name.`));
  return out;
}

export const calendarOf = (c: SiteContent): CalendarDraft => ({
  events: c.events.map((e) => ({
    id: e.id ?? "", name: e.name, date: e.date, start: e.start ?? "", end: e.end ?? "", place: e.place, church: e.church, ministry: e.ministry ?? "",
    image: e.image ?? "", text: e.text ?? "", about: e.about?.join("\n\n") ?? "", notes: e.notes?.join("\n") ?? "", email: e.email ?? "", popup: e.popup ?? false, links: (e.links ?? []).map((l) => ({ ...l })),
    ...(e.featured !== undefined && { featured: e.featured }), ...(e.example !== undefined && { example: e.example }),
  })),
});

export const split = (s: string, by: RegExp) => s.split(by).map((x) => x.trim()).filter(Boolean);
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function toEvent(e: EventDraft): Event {
  const about = split(e.about, /\n\s*\n/), notes = split(e.notes, /\n/), links = linksOf(e.links);
  return {
    name: e.name.trim(), date: e.date, ...(e.start && { start: e.start }), ...(e.end && { end: e.end }), place: e.place.trim(), church: e.church,
    ...(e.image && { image: id(e.image) }), ...(e.featured !== undefined && { featured: e.featured }), ...(e.ministry && { ministry: e.ministry }),
    ...(e.id && { id: e.id }), ...(e.text.trim() && { text: e.text.trim() }), ...(about.length && { about }), ...(notes.length && { notes }), ...(links.length && { links }),
    ...(EMAIL.test(e.email.trim()) && { email: e.email.trim() }), ...(e.popup && { popup: true }), ...(e.example && { example: true }),
  };
}
export const hasDate = (e: { date: string }) => /^\d{4}-\d{2}-\d{2}$/.test(e.date) && !Number.isNaN(Date.parse(e.date));

export const applyCalendar = (base: SiteContent, d: CalendarDraft): SiteContent => ({
  ...base,
  // The preview of a draft: an event with no date yet has no place in the list.
  events: d.events.filter(hasDate).map(toEvent),
});

export function checkCalendar(d: CalendarDraft): FieldProblem[] {
  const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
  return d.events.flatMap((e, i) => {
    const out: FieldProblem[] = [];
    const say = (bad: boolean, field: string, text: string) => { if (bad) out.push({ field: `${i}.${field}`, message: `${e.name.trim() || `Event ${i + 1}`}: ${text}` }); };
    say(!e.name.trim(), "name", "add a name.");
    say(!hasDate(e), "date", "choose the date.");
    say(!e.place.trim(), "place", "add the place.");
    say(!!e.start && !TIME.test(e.start), "start", "the start time should look like 18:00.");
    say(!e.start && !!e.end, "start", "add a start time too.");
    say(!!e.end && (!TIME.test(e.end) || (!!e.start && e.end <= e.start)), "end", "the end time should be after the start.");
    say(e.popup && !e.text.trim(), "text", "the pop-up needs a short text.");
    say(e.popup && !e.image, "image", "the pop-up needs a photo.");
    say(!!e.email.trim() && !EMAIL.test(e.email.trim()), "email", "the email address doesn’t look right.");
    say(split(e.notes, /\n/).length > 8, "notes", "keep “Good to know” to eight lines.");
    out.push(...checkLinks(e.links, `${i}.links`, e.name.trim() || `Event ${i + 1}`));
    return out;
  });
}
