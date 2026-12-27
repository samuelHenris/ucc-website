/** The faces on the bulletin's visitor card. */
import type { SiteContent } from "../content/schema";

type Slug = "espoo" | "helsinki";
export type WelcomeTeam = NonNullable<SiteContent["churches"][number]["welcomeTeam"]>;

/** Until a church has its own list: its staff who have a photo, its own before the ones of both churches. */
export function staffTeam({ about }: SiteContent, slug: Slug): WelcomeTeam {
  const with_ = (where: string) => about.leadership.filter((p) => p.image && p.congregation === where);
  const people = [...with_(slug === "espoo" ? "Espoo" : "Helsinki"), ...with_("Espoo and Helsinki")].slice(0, 3);
  return { note: "from the church staff", people: people.map((p) => ({ name: p.name, photo: p.image, ...(p.focus && { focus: p.focus }) })) };
}

/** Who shows on a day's card. A combined service takes from both churches in turn, each person once. */
export function welcomeTeam(c: SiteContent, church: Slug | "both"): WelcomeTeam {
  const of = (slug: Slug) => c.churches.find((x) => x.slug === slug)?.welcomeTeam ?? staffTeam(c, slug);
  if (church !== "both") return of(church);
  const a = of("espoo"), b = of("helsinki"), all: WelcomeTeam["people"] = [];
  for (let i = 0; i < Math.max(a.people.length, b.people.length); i++) for (const p of [a.people[i], b.people[i]]) if (p && !all.some((x) => x.name === p.name)) all.push(p);
  return { note: !b.people.length || a.note === b.note ? a.note : !a.people.length ? b.note : "from Espoo and Helsinki", people: all };
}
