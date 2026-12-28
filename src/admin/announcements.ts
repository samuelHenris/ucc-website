/** The Announcements page as the admin edits it: its opening and the standing notices. Coming events are in the calendar. */
import { z } from "zod";
import type { MediaId, Notice, SiteContent } from "../content/schema";
import { checkLinks, focus, hasDate, line, linksDraft, linksOf, photo, type FieldProblem } from "./content";

export const announcementsSchema = z.object({
  photo, focus, line: line(120), series: line(160),
  notices: z.array(z.object({
    title: line(120), text: line(600), when: line(60), until: line(10), church: z.enum(["both", "espoo", "helsinki"]),
    links: linksDraft,
  })).max(40),
});
export type AnnouncementsDraft = z.infer<typeof announcementsSchema>;

export const announcementsOf = ({ announcements: a }: SiteContent): AnnouncementsDraft => ({
  photo: a.image, focus: a.focus ?? "", line: a.line, series: a.series,
  notices: a.notices.map((n) => ({ title: n.title, text: n.text, when: n.when, until: n.until ?? "", church: n.church, links: n.links.map((l) => ({ ...l })) })),
});

export const applyAnnouncements = (base: SiteContent, d: AnnouncementsDraft): SiteContent => ({
  ...base,
  announcements: {
    image: d.photo as MediaId, ...(d.focus && { focus: d.focus }), line: d.line.trim(), series: d.series.trim(),
    notices: d.notices.map((n): Notice => ({
      title: n.title.trim(), text: n.text.trim(), when: n.when.trim(), church: n.church, ...(hasDate({ date: n.until }) && { until: n.until }),
      links: linksOf(n.links),
    })),
  },
});

export function checkAnnouncements(d: AnnouncementsDraft): FieldProblem[] {
  const out: FieldProblem[] = [];
  const say = (bad: boolean, field: string, message: string) => { if (bad) out.push({ field, message }); };
  say(!d.photo, "photo", "Opening: choose a photo.");
  say(!d.line.trim(), "line", "Opening: add the line on the photo.");
  d.notices.forEach((n, i) => {
    const name = n.title.trim() || `Notice ${i + 1}`;
    say(!n.title.trim(), `notices.${i}.title`, `${name}: add a title.`);
    say(!n.when.trim(), `notices.${i}.when`, `${name}: say when, such as “Every Friday”.`);
    say(!n.text.trim(), `notices.${i}.text`, `${name}: add the text.`);
    out.push(...checkLinks(n.links, `notices.${i}.links`, name));
  });
  return out;
}
