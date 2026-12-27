import { describe, expect, it } from "vitest";
import {
  blankService, checkDraft, copyToNewDate, draftSchema, fromBulletins, looksLikePassage, parseOrder, sameForOther, toBulletins,
  type SundayDraft,
} from "../src/admin/draft";
import { bulletins } from "../src/content/bulletin";
import { currentDate, finnishTime, liveWindow, lookAhead, nextSunday, pastWeeks, serviceState } from "../src/lib/bulletin-weeks";

const draft = (over: Partial<ReturnType<typeof blankService>> = {}): SundayDraft => ({
  mode: "separate",
  services: {
    espoo: {
      ...blankService("espoo"),
      sermonTitle: "Good news", sermonPassage: "Luke 2:8-20", preacher: "Shaun Rossi",
      order: [
        { kind: "part", title: "Call to worship", detail: "Psalm 98:1-4", words: "" },
        { kind: "song", title: "Joy to the World", detail: "", words: "Joy to the world" },
        { kind: "sermon", title: "", detail: "", words: "" },
      ],
      ...over,
    },
  },
});

describe("draft to bulletin", () => {
  it("fills the sermon line in the order from the sermon box", () => {
    const [b] = toBulletins("2026-12-27", draft());
    expect(b!.order[2]).toEqual({ kind: "sermon", title: "Good news", note: "Luke 2:8-20 · Shaun Rossi" });
  });
  it("makes a Bible reference tappable, and marks songs", () => {
    const [b] = toBulletins("2026-12-27", draft());
    expect(b!.order[0]).toEqual({ kind: "part", title: "Call to worship", note: "Psalm 98:1-4", passage: "Psalm 98:1-4" });
    expect(b!.order[1]).toMatchObject({ note: "Song", words: "Joy to the world" });
  });
  it("splits questions and prayer points by line", () => {
    const [b] = toBulletins("2026-12-27", draft({ questions: "One?\n\n Two? ", prayer: "For all" }));
    expect(b!.questions).toEqual(["One?", "Two?"]);
    expect(b!.prayer).toEqual(["For all"]);
  });
  it("leaves out a church nobody has filled in", () => {
    const d = draft();
    d.services.helsinki = blankService("helsinki");
    expect(toBulletins("2026-12-27", d).map((b) => b.church)).toEqual(["espoo"]);
  });
  it("a combined Sunday shows only the combined service", () => {
    const d = draft();
    d.mode = "combined";
    d.services.both = { ...d.services.espoo! };
    expect(toBulletins("2026-12-27", d).map((b) => b.church)).toEqual(["both"]);
  });
  it("existing bulletins survive a round trip", () => {
    const week = bulletins.filter((b) => b.date === "2026-12-13");
    expect(toBulletins("2026-12-13", fromBulletins(week))).toEqual(week);
  });
});

describe("check before publishing", () => {
  it("passes a complete service", () => expect(checkDraft("2026-12-27", draft())).toEqual([]));
  it("says what is missing in plain words, with the church", () => {
    const p = checkDraft("2026-12-27", draft({ sermonTitle: "", time: "" }));
    expect(p.map((x) => x.field)).toEqual(["time", "sermonTitle"]);
    expect(p[0]!.message).toBe("Espoo: add the start time.");
  });
  it("only takes a secure web link for the stream", () => {
    for (const bad of ["javascript:alert(1)", "http://x.fi", "youtu.be/abc"]) {
      expect(checkDraft("2026-12-27", draft({ liveUrl: bad })).map((x) => x.field), bad).toEqual(["liveUrl"]);
    }
    expect(checkDraft("2026-12-27", draft({ liveUrl: "https://youtu.be/abc" }))).toEqual([]);
  });
  it("refuses a Sunday with nothing in it", () => {
    expect(checkDraft("2026-12-27", { mode: "separate", services: {} })).toHaveLength(1);
  });
  it("the draft shape refuses oversized text", () => {
    expect(draftSchema.safeParse(draft({ welcome: "x".repeat(5000) })).success).toBe(false);
  });
});

describe("quick starts", () => {
  it("a new Sunday keeps the shape of last week but not its sermon, stream or prayer", () => {
    const n = copyToNewDate(draft({ liveUrl: "https://youtu.be/old", prayer: "Old", questions: "Old?" })).services.espoo!;
    expect(n).toMatchObject({ sermonTitle: "", sermonPassage: "", liveUrl: "", prayer: "", questions: "", time: "10:30" });
    expect(n.order.map((o) => o.title)).toEqual(["Call to worship", "Joy to the World", ""]);
  });
  it("after a combined Sunday, the next one starts as two services", () => {
    const d = draft(); d.mode = "combined"; d.services = { both: d.services.espoo };
    const n = copyToNewDate(d);
    expect(n.mode).toBe("separate");
    expect(n.services.helsinki).toMatchObject({ time: "16:00", place: "Annankatu 7, Helsinki" });
    expect(n.services.helsinki!.order).toHaveLength(3);
  });
  it("same for Helsinki keeps Helsinki's own time, place, preacher and stream", () => {
    const h = sameForOther(draft({ liveUrl: "https://youtu.be/e" }).services.espoo!, { ...blankService("helsinki"), preacher: "Daniel Ottoson" });
    expect(h).toMatchObject({ time: "16:00", place: "Annankatu 7, Helsinki", preacher: "Daniel Ottoson", sermonTitle: "Good news", liveUrl: "" });
  });
});

describe("pasting an order of worship", () => {
  it("recognises songs, readings and the sermon", () => {
    const o = parseOrder("1. Call to Worship, Psalm 100\n• Song: Amazing Grace\nHymn: Be Thou My Vision\nScripture reading: Luke 2:1-7\n\nSermon: Good news\nJoy to the World\nBenediction (Numbers 6:24-26)", { "joy to the world": "Joy…" });
    expect(o.map((i) => [i.kind, i.title, i.detail])).toEqual([
      ["part", "Call to Worship", "Psalm 100"],
      ["song", "Amazing Grace", ""],
      ["song", "Be Thou My Vision", ""],
      ["reading", "Scripture reading", "Luke 2:1-7"],
      ["sermon", "", ""],
      ["song", "Joy to the World", ""],
      ["part", "Benediction", "Numbers 6:24-26"],
    ]);
    expect(o[5]!.words).toBe("Joy…");
  });
  it("knows a Bible reference when it sees one", () => {
    for (const s of ["Luke 2:8-20", "1 John 1:8-9", "Psalm 23", "Song of Songs 2:1", "Isaiah 9:2,6"]) expect(looksLikePassage(s), s).toBe(true);
    for (const s of ["Song", "led by Anna", "Room 12", ""]) expect(looksLikePassage(s), s).toBe(false);
  });
});

describe("which Sunday shows", () => {
  const dates = ["2026-12-27", "2026-12-20", "2026-12-13"];
  it("shows today's or the next one, otherwise the newest", () => {
    expect(currentDate(dates, "2026-12-20")).toBe("2026-12-20");
    expect(currentDate(dates, "2026-12-21")).toBe("2026-12-27");
    expect(currentDate(dates, "2027-01-02")).toBe("2026-12-27");
    expect(currentDate([], "2027-01-02")).toBeUndefined();
  });
  it("past bulletins never list one that has not been reached", () => {
    const w = dates.map((date) => ({ date, churches: ["both" as const] }));
    expect(pastWeeks(w, "2026-12-13", "2026-12-20").map((x) => x.date)).toEqual(["2026-12-20"]);
  });
  it("finds the coming Sunday, today included", () => {
    expect(nextSunday("2026-12-22")).toBe("2026-12-27");
    expect(nextSunday("2026-12-27")).toBe("2026-12-27");
  });
  it("a day's own picture: kept through publishing, not carried to the next week or the other church", () => {
    const d = fromBulletins(bulletins.filter((b) => b.date === bulletins[0]!.date)), c = d.mode === "combined" ? "both" : "espoo", s = d.services[c]!;
    expect(toBulletins("2026-12-13", d)[0]).not.toHaveProperty("picture");
    s.picture = "candles"; s.pictureFocus = "50% 20%";
    const out = toBulletins("2026-12-13", d);
    expect(out[0]!.picture).toEqual({ photo: "candles", focus: "50% 20%" }); expect(fromBulletins(out)).toEqual(d);
    expect(copyToNewDate(d).services.espoo).toMatchObject({ picture: "", pictureFocus: "" });
    expect(sameForOther(s, { ...blankService("helsinki"), picture: "jonahNineveh" })).toMatchObject({ picture: "jonahNineveh", pictureFocus: "" });
  });
  it("is live from a quarter of an hour before until two hours after the start, on Finland's clock", () => {
    expect(finnishTime("2027-01-03", "10:30")).toBe(Date.parse("2027-01-03T10:30:00+02:00"));
    expect(finnishTime("2026-06-14", "16:00")).toBe(Date.parse("2026-06-14T16:00:00+03:00"));
    const at = (t: string) => serviceState(liveWindow("2027-01-03", "10:30"), Date.parse(`2027-01-03T${t}:00+02:00`));
    expect(["10:14", "10:15", "12:29", "12:30"].map(at)).toEqual(["before", "live", "live", "over"]);
  });
  it("moves on to the next Sunday at 18:00 in Finland, winter and summer", () => {
    expect(nextSunday(lookAhead(new Date("2026-12-27T17:59:00+02:00")))).toBe("2026-12-27");
    expect(nextSunday(lookAhead(new Date("2026-12-27T18:00:00+02:00")))).toBe("2027-01-03");
    expect(nextSunday(lookAhead(new Date("2026-06-14T17:59:00+03:00")))).toBe("2026-06-14");
    expect(nextSunday(lookAhead(new Date("2026-06-14T18:00:00+03:00")))).toBe("2026-06-21");
    expect(nextSunday(lookAhead(new Date("2026-12-26T21:00:00+02:00")))).toBe("2026-12-27");
  });
});
