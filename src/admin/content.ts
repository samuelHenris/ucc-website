/** Home and the calendar as the admin edits them, and how the edits go back into the site's content. */
import { z } from "zod";
import type { Event, MediaId, SiteContent } from "../content/schema";

export interface FieldProblem { field: string; message: string }

export const line = (max = 300) => z.string().max(max);
/** A photo of the project ("courtyard") or one the church added ("up-…"). */
export const photo = z.string().regex(/^[A-Za-z0-9-]{0,60}$/);
export const focus = z.string().regex(/^(?:center|\d{1,3}%) \d{1,3}%$/).or(z.literal(""));
const church = z.object({ photo, tagline: line(), details: z.tuple([line(), line()]) });

export const homeSchema = z.object({
  line: line(),
  slides: z.array(z.object({ photo, focus })).max(8),
  mission: line(1000),
  who: z.object({ lead: line(), items: z.array(z.object({ title: line(40), tagline: line(60), heading: line(80), text: line(600) })).length(3) }),
  churches: z.object({ line: line(), espoo: church, helsinki: church }),
  ministries: z.object({ photo, verse: line(400), ref: line(80), items: z.array(z.object({ label: line(40), when: line(40), photo })).max(12) }),
});
export type HomeDraft = z.infer<typeof homeSchema>;

export const calendarSchema = z.object({
  events: z.array(z.object({
    name: line(120), date: line(10), start: line(5), end: line(5), place: line(160), church: z.enum(["both", "espoo", "helsinki"]), ministry: line(60),
    /** Kept from the site's first events; not edited here. */
    image: photo.optional(), featured: z.boolean().optional(),
  })).max(300),
});
export type CalendarDraft = z.infer<typeof calendarSchema>;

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
    who: { lead: c.whoWeAre.lead, items: c.whoWeAre.items.map(({ title, tagline, heading, text }) => ({ title, tagline, heading, text })) },
    churches: { line: c.churchesSection.eyebrow, espoo: one("espoo"), helsinki: one("helsinki") },
    ministries: {
      photo: c.ministries.image, verse: c.ministries.verse?.text ?? "", ref: c.ministries.verse?.ref ?? "",
      items: c.ministries.items.map((m) => ({ label: m.label, when: m.when ?? "", photo: m.image ?? "" })),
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
  c.whoWeAre.lead = h.who.lead.trim();
  // The names in the circles stay: the mission's highlighted words and the drawing belong to them.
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
  // Icons and links stay with their place in the row.
  c.ministries.items.forEach((m, i) => {
    const e = h.ministries.items[i];
    if (!e) return;
    m.label = e.label.trim();
    if (e.when.trim()) m.when = e.when.trim(); else delete m.when;
    if (e.photo) m.image = id(e.photo); else delete m.image;
  });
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
  h.ministries.items.forEach((m, i) => need(m.label, `ministries.${i}.label`, `Ministries: circle ${i + 1} needs a name.`));
  return out;
}

export const calendarOf = (c: SiteContent): CalendarDraft => ({
  events: c.events.map((e) => ({
    name: e.name, date: e.date, start: e.start ?? "", end: e.end ?? "", place: e.place, church: e.church, ministry: e.ministry ?? "",
    ...(e.image && { image: e.image }), ...(e.featured !== undefined && { featured: e.featured }),
  })),
});

export const applyCalendar = (base: SiteContent, d: CalendarDraft): SiteContent => ({
  ...base,
  // The preview of a draft: an event with no date yet has no place in the list.
  events: d.events.filter((e) => !Number.isNaN(Date.parse(e.date))).map((e): Event => ({
    name: e.name.trim(), date: e.date, ...(e.start && { start: e.start }), ...(e.end && { end: e.end }), place: e.place.trim(), church: e.church,
    ...(e.image && { image: id(e.image) }), ...(e.featured !== undefined && { featured: e.featured }), ...(e.ministry && { ministry: e.ministry }),
  })),
});

export function checkCalendar(d: CalendarDraft): FieldProblem[] {
  const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
  return d.events.flatMap((e, i) => {
    const out: FieldProblem[] = [];
    const say = (bad: boolean, field: string, text: string) => { if (bad) out.push({ field: `${i}.${field}`, message: `${e.name.trim() || `Event ${i + 1}`}: ${text}` }); };
    say(!e.name.trim(), "name", "add a name.");
    say(!/^\d{4}-\d{2}-\d{2}$/.test(e.date) || Number.isNaN(Date.parse(e.date)), "date", "choose the date.");
    say(!e.place.trim(), "place", "add the place.");
    say(!!e.start && !TIME.test(e.start), "start", "the start time should look like 18:00.");
    say(!e.start && !!e.end, "start", "add a start time too.");
    say(!!e.end && (!TIME.test(e.end) || (!!e.start && e.end <= e.start)), "end", "the end time should be after the start.");
    return out;
  });
}
