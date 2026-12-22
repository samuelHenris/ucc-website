/** What the welcome page says: the greeting, the verse of the day, and how ready the next service is. */
import { addDays, nextSunday } from "../lib/bulletin-weeks";
import type { Sunday } from "../server/sundays";
import { type Church, type SundayDraft } from "./draft";

export function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Helsinki", hour: "2-digit", hourCycle: "h23" }).format(now));
  return hour >= 4 && hour < 12 ? "Good morning" : hour >= 12 && hour < 17 ? "Good afternoon" : "Good evening";
}

type Verse = [text: string, ref: string];
const VERSES: Verse[] = [
  ["The Lord has done it this very day; let us rejoice today and be glad.", "Psalm 118:24"],
  ["The Lord is my shepherd, I lack nothing.", "Psalm 23:1"],
  ["Whatever you do, work at it with all your heart, as working for the Lord.", "Colossians 3:23"],
  ["I rejoiced with those who said to me, ‘Let us go to the house of the Lord.’", "Psalm 122:1"],
  ["Now you are the body of Christ, and each one of you is a part of it.", "1 Corinthians 12:27"],
  ["Be still, and know that I am God.", "Psalm 46:10"],
  ["Worship the Lord with gladness; come before him with joyful songs.", "Psalm 100:2"],
  ["For where two or three gather in my name, there am I with them.", "Matthew 18:20"],
  ["Rejoice in the Lord always. I will say it again: Rejoice!", "Philippians 4:4"],
  ["The Lord bless you and keep you.", "Numbers 6:24"],
];
/** From 1 December to 6 January. */
const CHRISTMAS: Verse[] = [
  ["The light shines in the darkness, and the darkness has not overcome it.", "John 1:5"],
  ["For to us a child is born, to us a son is given.", "Isaiah 9:6"],
  ["Today in the town of David a Savior has been born to you; he is the Messiah, the Lord.", "Luke 2:11"],
  ["The Word became flesh and made his dwelling among us.", "John 1:14"],
  ["The people walking in darkness have seen a great light.", "Isaiah 9:2"],
];
const dayNumber = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 864e5);
export const isChristmasTime = (today: string) => today.slice(5) >= "12-01" || today.slice(5) <= "01-06";
/** One thing from the list each day, in turn. */
export const ofTheDay = <T>(list: readonly T[], today: string): T => list[dayNumber(today) % list.length]!;
export const verseOf = (today: string) => ofTheDay(isChristmasTime(today) ? CHRISTMAS : VERSES, today);

/** The next day to prepare: the coming Sunday, or an earlier special day somebody has started. */
export const nextDay = (dates: string[], today: string) => [nextSunday(today), ...dates.filter((d) => d >= today)].sort()[0]!;
export function countdown(date: string, today: string) {
  const n = dayNumber(date) - dayNumber(today);
  return n === 0 ? "Today" : date === addDays(today, 1) ? "Tomorrow" : `In ${n} days`;
}

export interface Ready { steps: { label: string; done: boolean }[]; note: string; button: string }
const NAME: Record<Church, string> = { espoo: "Espoo: ", helsinki: "Helsinki: ", both: "" };
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const stepsOf = (d: SundayDraft) => (d.mode === "combined" ? (["both"] as const) : (["espoo", "helsinki"] as const)).flatMap((c) => {
  const s = d.services[c];
  if (s?.off) return [];
  const order = !!s?.order.some((i) => i.kind === "sermon" || i.title.trim());
  return [{ label: `${NAME[c]}sermon title`, done: !!s?.sermonTitle.trim() }, { label: `${NAME[c]}order of worship`, done: order }].map((x) => ({ ...x, label: cap(x.label) }));
});
/** The same things publishing asks for, as a list to tick off; the last one is being on the site. */
export function readiness(s: Pick<Sunday, "draft" | "live" | "changed"> | undefined): Ready {
  const steps = s ? stepsOf(s.draft) : ["Espoo: sermon title", "Espoo: order of worship", "Helsinki: sermon title", "Helsinki: order of worship"].map((label) => ({ label, done: false }));
  const left = steps.filter((x) => !x.done).length, live = !!s?.live && !s.changed;
  const all = [...steps, { label: "On the site", done: live }];
  if (!s) return { steps: all, note: "Not started yet", button: "Start this service" };
  if (live) return { steps: all, note: "All done. Visitors can see it now.", button: "Open this service" };
  if (left) return { steps: all, note: left === 1 ? "One thing left to add" : `${left} things left to add`, button: "Finish this service" };
  return { steps: all, note: s.live ? "You have changes to publish" : "Ready to go on the site", button: "Look it over and publish" };
}
