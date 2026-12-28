/** Where an event shows besides the calendar: its own page, the pop-up, Announcements and the bulletin. */
import type { Event, SiteContent } from "../content/schema";
import { toIso } from "./event-strip";
import type { SiteLink } from "./links";

/** "Friday Night Youth" -> "friday-night-youth". */
export const slugOf = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\p{M}'’]/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The last part of its page's address. With an id, only the id counts, so links that were shared keep working. */
export function eventKey(events: Event[], e: Event): string {
  const name = slugOf(e.name) || "event";
  if (e.id) return `${name}-${e.id}`;
  return events.some((x) => x !== e && !x.id && slugOf(x.name) === name && events.indexOf(x) < events.indexOf(e)) ? `${name}-${e.date}` : name;
}
export const findEvent = (events: Event[], key: string) => events.find((e) => (e.id ? key === e.id || key.endsWith(`-${e.id}`) : eventKey(events, e) === key));

const at = (e: Event) => new Date(`${e.date}T12:00:00`);
export const weekdayOf = (e: Event) => at(e).toLocaleDateString("en-GB", { weekday: "long" });
export const monthOf = (e: Event) => at(e).toLocaleDateString("en-GB", { month: "long" });
export const dayOf = (e: Event) => at(e).getDate();
/** "Friday 25 December". */
export const eventDay = (e: Event) => `${weekdayOf(e)} ${dayOf(e)} ${monthOf(e)}`;
export const eventHours = (e: Event) => (e.start ? (e.end ? `${e.start}–${e.end}` : e.start) : "");
/** The town of "Annankatu 7, Helsinki"; the place itself when there is no comma. */
export const townOf = (e: Event) => e.place.split(",").pop()!.trim();

/** The event that pops up on a day: the soonest one with the switch on. */
export const popupOn = (events: Event[], today: string) =>
  events.filter((e) => e.popup && e.date >= today).sort((a, b) => (a.date + (a.start ?? "")).localeCompare(b.date + (b.start ?? "")))[0];

export interface Listed { id: string; title: string; text: string; when: string; church: Event["church"]; until?: string; links: SiteLink[]; /** Set for an event: its own page. */ page?: string }

/** Announcements on a day: the events of the coming weeks (and any with a pop-up), soonest first, then the standing notices. */
export function listedOn(c: SiteContent, today: string, days: number): Listed[] {
  const end = new Date(`${today}T12:00:00`);
  end.setDate(end.getDate() + days);
  const last = toIso(end);
  const events = c.events.filter((e) => e.date >= today && (e.date < last || e.popup)).sort((a, b) => (a.date + (a.start ?? "")).localeCompare(b.date + (b.start ?? "")));
  return [
    ...events.map((e): Listed => ({
      id: eventKey(c.events, e), title: e.name, when: eventDay(e), church: e.church, until: e.date, links: e.links ?? [], page: `/events/${eventKey(c.events, e)}/`,
      text: [[eventHours(e), e.place].filter(Boolean).join(" · "), e.text].filter(Boolean).join(". ").replace(/\.\. /g, ". "),
    })),
    ...c.announcements.notices.filter((n) => !n.until || n.until >= today).map((n): Listed => ({ ...n, id: slugOf(n.title) })),
  ];
}

/** What to look for on the map, and the ready-made map picture that fits. Places like "UCC Matinkylä" are the church's own buildings. */
export function whereIs(c: SiteContent, e: Event): { query?: string; still?: "espoo" | "helsinki" } {
  const p = e.place.toLowerCase();
  const church = c.churches.find((x) => {
    const street = x.service.address.split(",")[0]!.toLowerCase();
    return p.includes(street) || p === x.name.toLowerCase() || p === `ucc ${x.map.area.toLowerCase()}` || (!!x.service.venue && p.includes(x.service.venue.toLowerCase()));
  });
  // "UCC Offices" means nothing to a map.
  if (!church) return p.startsWith("ucc ") ? {} : { query: e.place };
  return { query: church.service.address, still: church.slug as "espoo" | "helsinki" };
}
