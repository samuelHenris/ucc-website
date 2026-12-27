/**
 * A Sunday as the admin edits it: loose text boxes that may be half filled in.
 * toBulletins() turns it into the strict bulletin the site shows.
 */
import { z } from "zod";
import type { Bulletin } from "../content/schema";

export type Church = "espoo" | "helsinki" | "both";
export const CHURCH_NAME: Record<Church, string> = { espoo: "Espoo", helsinki: "Helsinki", both: "Combined service" };

const line = z.string().max(300);
const long = z.string().max(8000);
const itemSchema = z.object({
  kind: z.enum(["part", "song", "reading", "sermon"]),
  title: line,
  /** A Bible reference or a short note. */
  detail: line,
  words: long,
});
const serviceSchema = z.object({
  /** No service at this church this week. */
  off: z.boolean().default(false),
  time: line, place: line, title: line, welcome: line, series: line,
  sermonTitle: line, sermonPassage: line, preacher: line,
  liveUrl: z.string().max(600),
  /** The picture behind the top, only for this day; empty: the church's usual one. (The same shapes as in content.ts, which is too big to load here.) */
  picture: z.string().regex(/^[A-Za-z0-9-]{0,60}$/).default(""),
  pictureFocus: z.string().regex(/^(?:center|\d{1,3}%) \d{1,3}%$/).or(z.literal("")).default(""),
  order: z.array(itemSchema).max(60),
  /** One per line. */
  questions: long, prayer: long,
});
export const draftSchema = z.object({
  mode: z.enum(["separate", "combined"]),
  services: z.object({ espoo: serviceSchema.optional(), helsinki: serviceSchema.optional(), both: serviceSchema.optional() }),
});
export type OrderItem = z.infer<typeof itemSchema>;
export type ServiceDraft = z.infer<typeof serviceSchema>;
export type SundayDraft = z.infer<typeof draftSchema>;

export type Usual = Record<Church, { time: string; place: string }>;
export const USUAL: Usual = {
  espoo: { time: "10:30", place: "Espoo Christian School, Matinkylä" },
  helsinki: { time: "16:00", place: "Annankatu 7, Helsinki" },
  both: { time: "10:30", place: "Espoo Christian School, Matinkylä" },
};
const WELCOME = "Welcome to UCC. We are glad you are here.";

export const blankService = (church: Church, usual = USUAL): ServiceDraft => ({
  off: false, ...usual[church], title: "", welcome: WELCOME, series: "",
  sermonTitle: "", sermonPassage: "", preacher: "", liveUrl: "", picture: "", pictureFocus: "", order: [], questions: "", prayer: "",
});

export const blankDraft = (usual = USUAL): SundayDraft => ({ mode: "separate", services: { espoo: blankService("espoo", usual), helsinki: blankService("helsinki", usual) } });

/** "Luke 2:8-20", "1 John 1:8-9", "Psalm 23": a book of the Bible and a chapter. */
const BOOKS = "Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song of (?:Songs|Solomon)|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation";
const PASSAGE = `(?:[1-3] ?)?(?:${BOOKS}) \\d+(?:[:.]\\d+[a-c]?)?(?:[ ]?[-–,;][ ]?\\d+(?:[:.]\\d+)?[a-c]?)*`;
const isPassage = new RegExp(`^${PASSAGE}$`, "i");
export const looksLikePassage = (s: string) => isPassage.test(s.trim());

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
const active = (d: SundayDraft): [Church, ServiceDraft][] =>
  (d.mode === "combined" ? (["both"] as const) : (["espoo", "helsinki"] as const)).flatMap((c) => (d.services[c] ? [[c, d.services[c]] as [Church, ServiceDraft]] : []));

/** Nothing typed yet beyond the usual time, place and welcome. */
export const isUntouched = (s: ServiceDraft) => !s.sermonTitle.trim() && !s.sermonPassage.trim() && !s.preacher.trim() && !s.liveUrl.trim() && !s.picture && s.order.length === 0;
const showing = (d: SundayDraft) => active(d).filter(([, s]) => !s.off && !isUntouched(s));

const orderLine = (s: ServiceDraft, i: OrderItem): Bulletin["order"][number] => {
  if (i.kind === "sermon") {
    const note = [s.sermonPassage.trim(), s.preacher.trim()].filter(Boolean).join(" · ");
    return { kind: "sermon", title: s.sermonTitle.trim() || "Sermon", ...(note && { note }) };
  }
  const title = i.title.trim(), detail = i.detail.trim(), words = i.words.trim();
  if (i.kind === "song") return { kind: "song", title, note: detail || "Song", ...(words && { words }) };
  return { kind: i.kind, title, ...(detail && { note: detail }), ...(looksLikePassage(detail) && { passage: detail }) };
};

/** What the site would show. Used for publishing (after checkDraft) and for the preview of an unfinished draft. */
export function toBulletins(date: string, d: SundayDraft): Bulletin[] {
  return showing(d).map(([church, s]) => ({
    date, church,
    time: s.time.trim(),
    ...(s.title.trim() && { title: s.title.trim() }),
    place: s.place.trim(),
    welcome: s.welcome.trim() || WELCOME,
    ...(s.series.trim() && { series: s.series.trim() }),
    sermon: {
      title: s.sermonTitle.trim(),
      ...(s.sermonPassage.trim() && { passage: s.sermonPassage.trim() }),
      ...(s.preacher.trim() && { preacher: s.preacher.trim() }),
    },
    ...(s.liveUrl.trim() && { liveUrl: s.liveUrl.trim() }),
    ...(s.picture && { picture: { photo: s.picture, ...(s.pictureFocus && { focus: s.pictureFocus }) } }),
    order: s.order.filter((i) => i.kind === "sermon" || i.title.trim()).map((i) => orderLine(s, i)),
    questions: lines(s.questions),
    prayer: lines(s.prayer),
  }));
}

export interface Problem { church?: Church; field: string; message: string }

const isWebLink = (s: string) => { try { return new URL(s).protocol === "https:"; } catch { return false; } };

/** What still has to be filled in before this Sunday can go on the site. */
export function checkDraft(_date: string, d: SundayDraft): Problem[] {
  const all = showing(d);
  if (!all.length) return [{ field: "", message: "There is nothing to publish yet. Fill in at least one service." }];
  return all.flatMap(([church, s]) => {
    const out: Problem[] = [];
    const need = (bad: boolean, field: string, text: string) => { if (bad) out.push({ church, field, message: `${CHURCH_NAME[church]}: ${text}` }); };
    if (!s.time.trim()) need(true, "time", "add the start time.");
    else need(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time.trim()), "time", "write the time like 10:30.");
    need(!s.place.trim(), "place", "add the place.");
    need(!!s.liveUrl.trim() && !isWebLink(s.liveUrl.trim()), "liveUrl", "the stream link must start with https://");
    need(!s.sermonTitle.trim(), "sermonTitle", "add the sermon title.");
    need(!s.order.some((i) => i.kind === "sermon" || i.title.trim()), "order", "add the order of worship.");
    return out;
  });
}

/** A published Sunday back into something to edit. */
export function fromBulletins(list: Bulletin[]): SundayDraft {
  const services: SundayDraft["services"] = {};
  for (const b of list) {
    services[b.church] = {
      off: false, time: b.time, place: b.place, title: b.title ?? "", welcome: b.welcome, series: b.series ?? "",
      sermonTitle: b.sermon.title, sermonPassage: b.sermon.passage ?? "", preacher: b.sermon.preacher ?? "", liveUrl: b.liveUrl ?? "",
      picture: b.picture?.photo ?? "", pictureFocus: b.picture?.focus ?? "",
      order: b.order.map((i) => i.kind === "sermon"
        ? { kind: "sermon", title: "", detail: "", words: "" }
        : { kind: i.kind, title: i.title, detail: i.kind === "song" && i.note === "Song" ? "" : (i.passage ?? i.note ?? ""), words: i.words ?? "" }),
      questions: b.questions.join("\n"), prayer: b.prayer.join("\n"),
    };
  }
  return { mode: services.both ? "combined" : "separate", services };
}

const freshWeek = (s: ServiceDraft): ServiceDraft => ({
  ...structuredClone(s), off: false, title: "", welcome: WELCOME,
  sermonTitle: "", sermonPassage: "", preacher: "", liveUrl: "", picture: "", pictureFocus: "", questions: "", prayer: "",
});

/** Start a new Sunday from an earlier one: same order, at the usual time and place, but the sermon, stream, questions and prayer are empty. */
export function copyToNewDate(d: SundayDraft, usual = USUAL): SundayDraft {
  if (d.mode === "combined" && d.services.both) {
    const from = freshWeek(d.services.both);
    return { mode: "separate", services: { espoo: { ...from, ...usual.espoo }, helsinki: { ...structuredClone(from), ...usual.helsinki } } };
  }
  return {
    mode: "separate",
    services: {
      espoo: d.services.espoo ? { ...freshWeek(d.services.espoo), ...usual.espoo } : blankService("espoo", usual),
      helsinki: d.services.helsinki ? { ...freshWeek(d.services.helsinki), ...usual.helsinki } : blankService("helsinki", usual),
    },
  };
}

/** Fill one church from the other, keeping its own time, place, preacher, stream and picture. */
export const sameForOther = (from: ServiceDraft, to: ServiceDraft): ServiceDraft => ({
  ...structuredClone(from), off: false, time: to.time, place: to.place, preacher: to.preacher || from.preacher, liveUrl: to.liveUrl,
  picture: to.picture, pictureFocus: to.pictureFocus,
});

export const songKey = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Song words used before, by title, so a song typed again brings its words with it. */
export function songLibrary(drafts: SundayDraft[]): Record<string, { title: string; words: string }> {
  const out: Record<string, { title: string; words: string }> = {};
  for (const d of drafts) for (const s of Object.values(d.services)) for (const i of s?.order ?? []) {
    if (i.kind === "song" && i.words.trim() && !out[songKey(i.title)]) out[songKey(i.title)] = { title: i.title, words: i.words };
  }
  return out;
}

/** A pasted order of worship (from an email or Word), one item per line. The kind is a good guess the editor can change. */
export function parseOrder(text: string, songs: Record<string, string> = {}): OrderItem[] {
  return lines(text).map((raw) => {
    const l = raw.replace(/^(?:[-–•*·▪]+|\d{1,2}[.)])\s*/, "").trim();
    const sung = l.match(/^(?:opening |closing |final )?(?:song|hymn|worship song)\s*(?:of [a-z]+ )?\d*\s*[:–-]\s*(.+)$/i);
    if (/^(?:sermon|message|preaching)\b/i.test(l)) return { kind: "sermon", title: "", detail: "", words: "" };
    const ref = l.match(new RegExp(`^(.*?)[\\s:–(-]*(${PASSAGE})\\)?$`, "i"));
    const title = (sung?.[1] ?? ref?.[1] ?? l).replace(/[\s:,;–-]+$/, "").trim() || "Reading";
    const words = songs[songKey(title)] ?? "";
    if (sung || words) return { kind: "song", title, detail: "", words };
    return { kind: /reading|scripture/i.test(title) ? "reading" : "part", title, detail: ref?.[2]?.trim() ?? "", words: "" };
  });
}
