import type { SiteContent } from "../content/schema";

/** The site's own pages a link can go to, by name. */
export const linkPages = (c: SiteContent): [string, string][] => [
  ["Volunteer", "/contact/#write"], ["Contact", "/contact/"], ["Giving", "/giving/"], ["Membership", "/membership/"], ["The bulletin", "/bulletin/"], ["Calendar", "/#events"],
  ["UCC Espoo", "/espoo/"], ["UCC Helsinki", "/helsinki/"], ["About us", "/about/"], ["What we believe", "/beliefs/"], ...c.ministryPages.map((m): [string, string] => [m.name, `/ministries/${m.slug}/`]),
];
