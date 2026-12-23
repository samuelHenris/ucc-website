/** The Senior Pastor page as the admin edits it: the pastor's own words, then everyone in the leadership tree. */
import { z } from "zod";
import type { MediaId, SiteContent } from "../content/schema";
import { personId } from "../lib/person";
import { EMAIL, focus, line, photo, split, type FieldProblem } from "./content";

const person = z.object({
  /** Stays the same when the name changes: ministries find their coordinator by it. */
  id: z.string().regex(/^[a-z0-9-]{1,80}$/),
  name: line(80), role: line(100), church: z.enum(["", "both", "espoo", "helsinki"]), photo, focus, email: line(120), bio: line(2000),
  about: z.boolean(),
});
export const leadershipSchema = z.object({
  /** The id of the pastor's own entry in the levels; the page's name and photo are written there. */
  pastor: z.string().max(80), line: line(120),
  /** Paragraphs, with an empty line between them. */
  bio: line(6000),
  facts: z.array(z.object({ label: line(30), value: line(60) })).max(3),
  verse: line(400), ref: line(80),
  levels: z.array(z.object({
    label: line(60), people: z.array(person).max(30),
    /** One team per line. */
    teams: line(1500),
    /** The teams are examples the church has not confirmed; the page says so. */
    example: z.boolean(),
  })).max(8),
});
export type LeadershipDraft = z.infer<typeof leadershipSchema>;
export type Person = z.infer<typeof person>;

const CHURCH = { "": undefined, both: "Espoo and Helsinki", espoo: "Espoo", helsinki: "Helsinki" } as const;
const churchOf = (s?: string) => (Object.keys(CHURCH) as (keyof typeof CHURCH)[]).find((k) => CHURCH[k] === s) ?? "";
/** "Dr. Shaun Rossi" -> "Shaun". */
export const firstName = (name: string) => name.trim().replace(/^((dr|rev|pastor|prof)\.?\s+)+(?=\S)/i, "").split(/\s+/)[0]!;
const teamsOf = (s: string) => split(s, /\n/);

export function leadershipOf({ about, pastor: p }: SiteContent): LeadershipDraft {
  const person = (id: string): Person => {
    const x = about.leadership.find((l) => personId(l) === id)!;
    return { id, name: x.name, role: x.role, church: churchOf(x.congregation), photo: x.image ?? "", focus: x.focus ?? "", email: x.email ?? "", bio: x.bio ?? "", about: !!x.onAbout };
  };
  return {
    pastor: p.id, line: p.line, bio: p.bio.join("\n\n"), facts: p.facts.map((f) => ({ ...f })), verse: p.verse?.value.text ?? "", ref: p.verse?.value.ref ?? "",
    levels: p.tiers.map((t) => ({ label: t.label, people: t.people.map(person), teams: t.teams?.value.join("\n") ?? "", example: !!t.teams?.placeholder })),
  };
}

export function applyLeadership(base: SiteContent, d: LeadershipDraft): SiteContent {
  const people = d.levels.flatMap((l) => l.people), pastor = people.find((p) => p.id === d.pastor);
  const verse = { text: d.verse.trim(), ref: d.ref.trim() }, was = base.pastor.verse;
  return {
    ...base,
    about: {
      ...base.about,
      leadership: people.map((p) => {
        const name = p.name.trim(), congregation = CHURCH[p.church], email = p.email.trim(), bio = p.bio.trim();
        return {
          ...(p.id !== personId({ name }) && { id: p.id }), name, role: p.role.trim(), ...(congregation && { congregation }),
          ...(p.photo && { image: p.photo as MediaId }), ...(p.photo && p.focus && { focus: p.focus }),
          ...(EMAIL.test(email) && { email }), ...(bio && { bio }), ...(p.about && { onAbout: true }),
        };
      }),
    },
    pastor: {
      ...base.pastor, id: d.pastor,
      name: pastor?.name.trim() ?? base.pastor.name, image: (pastor?.photo || base.pastor.image) as MediaId, ...(pastor?.photo && pastor.focus && { focus: pastor.focus }),
      line: d.line.trim(), bio: split(d.bio, /\n\s*\n/),
      facts: d.facts.map((f) => ({ label: f.label.trim(), value: f.value.trim() })).filter((f) => f.label && f.value),
      write: { ...base.pastor.write, label: `Write to ${firstName(pastor?.name ?? base.pastor.name) || "us"}` },
      verse: verse.text ? { value: verse, placeholder: !!was?.placeholder && was.value.text === verse.text && was.value.ref === verse.ref } : undefined,
      tiers: d.levels.map((l) => {
        const teams = teamsOf(l.teams);
        return { label: l.label.trim(), people: l.people.map((p) => p.id), ...(teams.length && { teams: { value: teams, placeholder: l.example } }) };
      }),
    },
  };
}

export function checkLeadership(d: LeadershipDraft): FieldProblem[] {
  const out: FieldProblem[] = [];
  const say = (bad: boolean, field: string, message: string) => { if (bad) out.push({ field, message }); };
  const all = d.levels.flatMap((l) => l.people);
  say(!all.some((p) => p.id === d.pastor), "pastor", "The Senior Pastor is missing from the list of people. Go back to what is on the site.");
  say(!d.line.trim(), "line", "Pastor: add the line under the name.");
  say(!d.bio.trim(), "bio", "Pastor: add the story.");
  d.facts.forEach((f, i) => {
    say(!f.label.trim(), `facts.${i}.label`, "Pastor: a short fact needs a name, such as “In Finland”.");
    say(!f.value.trim(), `facts.${i}.value`, `Pastor: fill in “${f.label.trim() || "the short fact"}”, or remove it.`);
  });
  say(!d.verse.trim() && !!d.ref.trim(), "verse", "Verse: add the words, or empty both boxes.");
  say(!!d.verse.trim() && !d.ref.trim(), "ref", "Verse: say where it is in the Bible.");
  d.levels.forEach((l, i) => {
    say(!l.label.trim(), `levels.${i}.label`, `Level ${i + 1}: add a name, such as “Staff”.`);
    l.people.forEach((p, k) => {
      const at = `levels.${i}.people.${k}`, name = p.name.trim() || "New person", email = p.email.trim();
      say(!p.name.trim(), `${at}.name`, `${name}: add a name.`);
      say(!p.role.trim(), `${at}.role`, `${name}: add what they do.`);
      say(!!email && !EMAIL.test(email), `${at}.email`, `${name}: the email address doesn’t look right.`);
      say(p.id === d.pastor && !p.photo, `${at}.photo`, `${name}: choose a photo.`);
      say(p.id !== d.pastor && p.about && !p.photo, `${at}.photo`, `${name}: a photo is needed to show on the About page.`);
      say(!!p.name.trim() && all.some((q) => q !== p && q.name.trim() === p.name.trim() && all.indexOf(q) < all.indexOf(p)), `${at}.name`, `${name} is in the list twice.`);
    });
  });
  return out;
}
