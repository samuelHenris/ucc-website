/** Every ministry and its own page as the admin edits them. */
import { z } from "zod";
import type { MediaId, Ministry, SiteContent } from "../content/schema";
import { goodLink } from "./announcements";
import { focus, line, photo, split, type FieldProblem } from "./content";

const ministry = z.object({
  /** The end of its page's address. It follows the name until the ministry has been published. */
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  /** Off: only seen here, not on the site. */
  on: z.boolean(),
  name: line(60), church: z.enum(["both", "espoo", "helsinki"]), photo, focus,
  when: line(60), short: line(160), line: line(120), aboutLine: line(80), lead: line(400),
  /** Paragraphs, with an empty line between them. */
  about: line(4000),
  facts: z.array(z.object({ label: line(20), value: line(80), note: line(120) })).max(5),
  button: z.object({ label: line(40), href: line(400) }),
  /** The id of someone in the leadership list; empty for none. */
  coordinator: z.string().max(80),
  /** The words are examples the church has not confirmed. */
  example: z.boolean(),
});
export const ministriesSchema = z.object({ items: z.array(ministry).max(40) });
export type MinistriesDraft = z.infer<typeof ministriesSchema>;
export type MinistryDraft = z.infer<typeof ministry>;

const PAGE = /^\/ministries\/([a-z0-9-]+)\/$/;
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** "Café & Games" -> "cafe-games", with a number after it when another ministry has that address. */
export function slugFor(name: string, taken: string[]): string {
  const plain = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50).replace(/-$/, "") || "ministry";
  let s = plain;
  for (let n = 2; taken.includes(s); n++) s = `${plain}-${n}`;
  return s;
}
/** The page for a circle on Home that has none, by its name. Only ministries the church has added: the first ones have their page set already. */
export const pageFor = (pages: Ministry[], label: string) => {
  const m = pages.find((x) => x.added && same(x.name, label));
  return m ? `/ministries/${m.slug}/` : "";
};

export const ministriesOf = (c: SiteContent): MinistriesDraft => ({
  items: c.ministryPages.map((m) => ({
    slug: m.slug, on: true, name: m.name, church: m.church, photo: m.image, focus: m.focus && /^\S+ \d+%$/.test(m.focus) ? m.focus : "",
    when: m.when, short: m.short, line: m.line, aboutLine: m.aboutLine, lead: m.lead, about: m.about.join("\n\n"),
    facts: m.facts.map((f) => ({ label: f.label, value: f.value, note: f.note ?? "" })),
    button: { label: m.action.label, href: m.action.href }, coordinator: m.coordinator ?? "", example: m.placeholder,
  })),
});

/** For a preview, what is still missing gets a stand-in; checkMinistries keeps such a page off the site. */
export function toMinistry(d: MinistryDraft, base: SiteContent): Ministry {
  return {
    slug: d.slug, name: d.name.trim() || "New ministry", church: d.church, image: (d.photo || "gleaners") as MediaId, ...(d.focus && { focus: d.focus }),
    when: d.when.trim(), short: d.short.trim(), line: d.line.trim(), aboutLine: d.aboutLine.trim(), lead: d.lead.trim(), about: split(d.about, /\n\s*\n/),
    facts: d.facts.map((f) => ({ label: f.label.trim(), value: f.value.trim(), ...(f.note.trim() && { note: f.note.trim() }) })).filter((f) => f.label && f.value),
    action: { label: d.button.label.trim() || "Get in touch", href: goodLink(d.button.href.trim()) ? d.button.href.trim() : "/contact/#write" },
    ...(d.coordinator && { coordinator: d.coordinator }), placeholder: d.example,
    ...(!base.ministryPages.some((m) => m.slug === d.slug && !m.added) && { added: true }),
  };
}

export function applyMinistries(base: SiteContent, d: MinistriesDraft): SiteContent {
  const pages = d.items.filter((m) => m.on).map((m) => toMinistry(m, base));
  const find = (s?: string) => pages.find((m) => m.slug === s);
  return {
    ...base,
    ministryPages: pages,
    churches: base.churches.map((c) => ({ ...c, ministries: c.ministries.filter((s) => ["both", c.slug].includes(find(s)?.church ?? "")) })),
    ministries: {
      ...base.ministries,
      items: base.ministries.items.map(({ href, ...m }) => {
        // A circle never opens a page that is not there.
        const to = href && PAGE.test(href) && !find(PAGE.exec(href)![1]) ? "" : href || pageFor(pages, m.label);
        return { ...m, ...(to && { href: to }) };
      }),
    },
  };
}

export function checkMinistries(d: MinistriesDraft): FieldProblem[] {
  const out: FieldProblem[] = [];
  if (!d.items.some((m) => m.on)) out.push({ field: "items", message: "At least one ministry must be on the site." });
  d.items.forEach((m, i) => {
    if (!m.on) return;
    const name = m.name.trim() || "New ministry";
    const say = (bad: boolean, field: string, text: string) => { if (bad) out.push({ field: `items.${i}.${field}`, message: `${name}: ${text}` }); };
    const twin = d.items.findIndex((x) => x !== m && x.on && (same(x.name, m.name) || x.slug === m.slug));
    say(!m.name.trim(), "name", "add a name.");
    say(!!m.name.trim() && twin >= 0 && twin < i, "name", "another ministry has the same name.");
    say(!m.photo, "photo", "choose a photo.");
    say(!m.line.trim(), "line", "add the line on the photo.");
    say(!m.when.trim(), "when", "say when, such as “Fridays”.");
    say(!m.short.trim(), "short", "add the one-sentence description.");
    say(!m.aboutLine.trim(), "aboutLine", "add the short line beside “About”.");
    say(!m.lead.trim(), "lead", "add the opening sentence.");
    say(!m.about.trim(), "about", "add the text.");
    say(m.facts.length < 2, "facts", "add at least two facts, such as when and where.");
    m.facts.forEach((f, k) => {
      say(!f.label.trim(), `facts.${k}.label`, "a fact needs a name, such as “When”.");
      say(!f.value.trim(), `facts.${k}.value`, `fill in “${f.label.trim() || "the fact"}”, or remove it.`);
    });
    say(!m.button.label.trim(), "button.label", "add the words on the button.");
    say(!goodLink(m.button.href.trim()), "button.href", "the button’s web address should start with https://");
  });
  return out;
}
