/** The Sunday editor. Saves by itself; nothing reaches the site until Publish. */
import {
  blankService as blankFrom, CHURCH_NAME, isUntouched, parseOrder, sameForOther, songKey,
  type Church, type OrderItem, type Problem, type ServiceDraft, type SundayDraft, type Usual,
} from "./draft";
import { book } from "./book";
import type { PhotoChoice } from "./photos";
import { seeButtons } from "./see-it";
import { button, card, h, iconButton, pageData, problemBox, startEditor, textField } from "./ui";

interface Data {
  date: string; today: string; draft: SundayDraft; blank: SundayDraft; usual: Usual; version: number; live: boolean; changed: boolean;
  photos: PhotoChoice[]; pictures: Record<Church, { photo: string; focus: string }>;
  startedFrom: string | null; songs: Record<string, { title: string; words: string }>;
}
const data = pageData<Data>();
let draft = data.draft;
let church: Church = draft.mode === "combined" ? "both" : "espoo";
let problems: Problem[] = [];

const ed = startEditor<SundayDraft>({
  url: `/admin/api/service/${data.date}/`,
  get: () => draft, set: (d) => { draft = d; },
  version: data.version, live: data.live, changed: data.changed,
  render: () => render(),
  problems: (list) => { problems = list as Problem[]; if (problems[0]?.church) church = problems[0].church; },
  published: (r) => ({
    text: r.showing === data.date ? "Published. Visitors see it now." : data.date > data.today ? "Published. It takes over when the day before it has passed." : "Published in the past bulletins.",
    href: `/bulletin/${data.date}/`,
  }),
  // The preview stays on the same church and tab.
  beforeReload: (w) => {
    const tab = w.document.querySelector<HTMLElement>('.svc:not([hidden]) [data-tab][aria-selected="true"]')?.dataset.tab;
    pickInPreview();
    return (n) => { if (tab && tab !== "worship") n.document.querySelector<HTMLElement>(`.svc:not([hidden]) [data-tab="${tab}"]`)?.click(); };
  },
});
const { form, touch, toast, act, refresh, showState } = ed;
const change = (text: string, fn: () => void) => { const was = church; ed.change(text, fn, () => { church = was; }); };
function pickInPreview() {
  if (church === "both") return;
  try { localStorage.setItem("ucc-church", church); } catch {}
}

seeButtons(`/admin/preview/${data.date}/`, () => { pickInPreview(); return ed.save(); });

/* ---------- the form ---------- */
const blankService = (c: Church) => blankFrom(c, data.usual);
const svc = (): ServiceDraft => (draft.services[church] ??= blankService(church));
const hasProblem = (f: string) => problems.find((p) => p.church === church && p.field === f);

type TextField = "time" | "place" | "title" | "welcome" | "series" | "sermonTitle" | "sermonPassage" | "preacher" | "liveUrl" | "questions" | "prayer";
const field = (name: TextField, label: string, o: { hint?: string; rows?: number; type?: string; placeholder?: string } = {}) =>
  textField({ id: name, label, value: svc()[name], set: (v) => { svc()[name] = v; touch(); }, error: hasProblem(name)?.message, max: o.rows ? 8000 : name === "liveUrl" ? 600 : 300, ...o });

const { photo, row } = book({ form, photos: data.photos, problems: () => [], touch, render: () => render() });
/** The picture behind the top: this day's own, or the church's usual one. */
function pictureCard() {
  const s = svc(), usual = data.pictures[church], own = !!s.picture, home = church === "helsinki" ? "helsinki" : "espoo";
  return card("Picture", row("Behind the top", photo("behind the top of the bulletin", s.picture || usual.photo, "picture", (id) => { s.picture = id; s.pictureFocus = ""; }, {
    remove: own, focus: { get: () => (s.picture ? s.pictureFocus : usual.focus), set: (v) => { if (v && !s.picture) s.picture = usual.photo; if (s.picture) s.pictureFocus = v; } } }),
    own ? h("small", {}, "Only for this day. Remove it and the usual picture shows again.")
      : h("small", {}, "The usual picture. Change it here for this day only, or for every Sunday on the ", h("a", { href: `/admin/church/${home}/#part-watch` }, `${CHURCH_NAME[home]} sheet`), ".")));
}

const KINDS: [OrderItem["kind"], string][] = [["part", "Part"], ["song", "Song"], ["reading", "Reading"], ["sermon", "Sermon"]];
const songWords = () => Object.fromEntries(Object.entries(data.songs).map(([k, v]) => [k, v.words]));

function orderRow(it: OrderItem, i: number): HTMLElement {
  const list = svc().order;
  const set = (k: "title" | "detail" | "words") => (e: Event) => { it[k] = (e.target as HTMLInputElement).value; touch(); };
  const move = (to: number) => {
    list.splice(to, 0, ...list.splice(i, 1));
    touch(); render();
    const rows = form.querySelectorAll<HTMLElement>(".item");
    (rows[to]?.querySelector<HTMLButtonElement>(to < i ? "[data-up]:not(:disabled)" : "[data-down]:not(:disabled)") ?? rows[to]?.querySelector<HTMLElement>("select"))?.focus();
  };
  const name = it.title || KINDS.find(([k]) => k === it.kind)![1];
  const onTitle = (e: Event) => {
    set("title")(e);
    const known = it.kind === "song" && !it.words && data.songs[songKey(it.title)];
    if (known) { it.words = known.words; render(); form.querySelectorAll<HTMLElement>(".item")[i]?.querySelector<HTMLElement>("[data-title]")?.focus(); toast(`Added the words of “${known.title}” from an earlier Sunday.`); }
  };
  return h("li", { class: `item item--${it.kind}` },
    h("select", { "aria-label": `Kind of item ${i + 1}`, onchange: (e: Event) => { it.kind = (e.target as HTMLSelectElement).value as OrderItem["kind"]; touch(); render(); } },
      ...KINDS.map(([k, l]) => h("option", { value: k, selected: k === it.kind }, l))),
    it.kind === "sermon"
      ? h("p", { class: "auto" }, svc().sermonTitle || "Sermon", h("small", {}, "Filled in from the sermon box above"))
      : h("div", { class: "texts" },
          h("input", { "data-title": true, "aria-label": `Item ${i + 1}`, value: it.title, maxlength: 300, placeholder: it.kind === "song" ? "Song title" : it.kind === "reading" ? "Reading" : "Call to worship", list: it.kind === "song" ? "songs" : undefined, oninput: onTitle }),
          it.kind === "song" ? null : h("input", { "aria-label": `Bible passage or note for ${name}`, value: it.detail, maxlength: 300, placeholder: "Bible passage or note", oninput: set("detail") }),
          it.kind === "song"
            ? h("details", {}, h("summary", {}, it.words.trim() ? "Words ✓" : "Add the words"),
                h("textarea", { rows: 10, maxlength: 8000, "aria-label": `Words of ${name}`, value: it.words, placeholder: "Leave an empty line between verses", oninput: set("words") }),
                h("small", {}, "Only songs the church is allowed to print."))
            : null),
    h("div", { class: "tools" },
      button("↑", () => move(i - 1), "icon", { "aria-label": `Move ${name} up`, disabled: i === 0, "data-up": true }),
      button("↓", () => move(i + 1), "icon", { "aria-label": `Move ${name} down`, disabled: i === list.length - 1, "data-down": true }),
      iconButton("bin", `Remove ${name}`, () => change(`Removed “${name}”.`, () => list.splice(i, 1)), "Remove")));
}

function orderCard() {
  const s = svc(), p = hasProblem("order");
  const paste = h("textarea", { rows: 8, "aria-label": "Order of worship to paste", placeholder: "Call to worship, Psalm 100\nSong: Amazing Grace\nReading: Luke 2:1-7\nSermon\nBenediction" });
  const add = (kind: OrderItem["kind"], label: string) => button(`+ ${label}`, () => {
    s.order.push({ kind, title: "", detail: "", words: "" });
    touch(); render();
    form.querySelector<HTMLElement>(".item:last-child input, .item:last-child select")?.focus();
  }, "chip");
  return card("Order of worship",
    p ? h("p", { class: "err" }, p.message) : null,
    h("details", { class: "paste", open: s.order.length === 0 },
      h("summary", {}, "Paste the whole order at once"),
      h("p", {}, "Copy it from the email or document, one item on each line."), paste,
      button("Use this order", () => {
        const items = parseOrder(paste.value, songWords());
        if (!items.length) { paste.focus(); return; }
        change(`Added ${items.length} items. Check that each one has the right kind.`, () => { s.order = items; });
      }, "btn btn--quiet")),
    h("ol", { class: "items" }, ...s.order.map(orderRow)),
    h("div", { class: "adds" }, add("song", "Song"), add("reading", "Reading"), add("part", "Part"), s.order.some((i) => i.kind === "sermon") ? null : add("sermon", "Sermon")));
}

function setMode(mode: SundayDraft["mode"]) {
  if (mode === draft.mode) return;
  if (mode === "combined" && !draft.services.both) {
    const from = [draft.services.espoo, draft.services.helsinki].find((s) => s && !isUntouched(s));
    draft.services.both = from ? { ...structuredClone(from), off: false, time: blankService("both").time, place: blankService("both").place } : blankService("both");
  }
  if (mode === "separate" && !draft.services.espoo && !draft.services.helsinki && draft.services.both) {
    for (const c of ["espoo", "helsinki"] as const) draft.services[c] = sameForOther(draft.services.both, { ...blankService(c), preacher: "" });
  }
  draft.mode = mode;
  church = mode === "combined" ? "both" : "espoo";
  touch(); render();
}

function render() {
  const opened = [...form.querySelectorAll<HTMLDetailsElement>(".more")].some((d) => d.open);
  const s = svc();
  const other: Church = church === "espoo" ? "helsinki" : "espoo";
  const seg = (on: boolean, label: string, fn: () => void) => button(label, fn, "seg", { "aria-pressed": String(on) });
  form.replaceChildren(
    data.startedFrom && ed.isNew()
      ? h("p", { class: "note" }, `Started from ${data.startedFrom}: same order, with the sermon, stream, questions and prayer left empty. `,
          button("Start empty instead", () => change("Started empty.", () => { draft = structuredClone(data.blank); church = "espoo"; })))
      : "",
    problemBox(problems.map((p) => p.message)) || "",
    h("div", { class: "segs", role: "group", "aria-label": "Services this day" },
      seg(draft.mode === "separate", "Espoo and Helsinki", () => setMode("separate")),
      seg(draft.mode === "combined", "One combined service", () => setMode("combined"))),
    draft.mode === "separate"
      ? h("div", { class: "churches", role: "group", "aria-label": "Church" },
          ...(["espoo", "helsinki"] as const).map((c) => button(CHURCH_NAME[c], () => { church = c; pickInPreview(); render(); refresh(); }, "ctab", { "aria-pressed": String(c === church) })))
      : "",
    draft.mode === "separate"
      ? h("div", { class: "quick" },
          s.off ? null : button(`Copy everything from ${CHURCH_NAME[other]}`, () => change(`${CHURCH_NAME[church]} now matches ${CHURCH_NAME[other]}. Its own time, place, preacher, stream and picture were kept.`, () => {
            draft.services[church] = sameForOther(draft.services[other] ?? blankService(other), svc());
          }), "btn btn--quiet"),
          h("label", { class: "check" }, h("input", { type: "checkbox", checked: s.off, onchange: (e: Event) => { s.off = (e.target as HTMLInputElement).checked; touch(); render(); } }), `No ${CHURCH_NAME[church]} service this day`))
      : "",
    ...(s.off ? [] : [
      pictureCard(),
      card("Watch live", field("liveUrl", "This day’s stream link", { type: "url", placeholder: "https://youtube.com/live/…", hint: "Visitors can also watch it again here afterwards. Leave it empty and Watch live goes to the usual livestream page." })),
      card("Sermon", field("sermonTitle", "Title"),
        h("div", { class: "two" }, field("sermonPassage", "Bible passage", { placeholder: "Luke 2:8-20" }), field("preacher", "Preacher")),
        field("series", "Series", { placeholder: "The Gospel of Luke" })),
      orderCard(),
      card("Visitor card", h("p", { class: "aside" }, "The faces beside “First time at UCC?” are on the church’s sheet: ",
        ...(church === "both" ? (["espoo", "helsinki"] as const) : [church]).flatMap((c, i) => [i ? " and " : "", h("a", { href: `/admin/church/${c}/#part-greeters` }, CHURCH_NAME[c])]), ".")),
      card("Prayer and questions", field("prayer", "Prayer points", { rows: 4, hint: "One on each line." }), field("questions", "Life Group questions", { rows: 4, hint: "One on each line." })),
      card("Time and place", h("div", { class: "two two--time" }, field("time", "Starts at", { placeholder: "10:30" }), field("place", "Place")),
        h("details", { class: "more", open: opened || !!s.title }, h("summary", {}, "Name and welcome line"),
          field("title", "Name of the service", { placeholder: "Sunday Service" }), field("welcome", "Welcome line"))),
    ]),
    ed.isLive() ? h("section", { class: "danger" },
      button("Go back to what is on the site", () => void act("discard", "Throw away the changes you have not published?")),
      button("Take this day off the site", () => void act("takedown", "Take this bulletin off the site? Your work stays here as a draft."))) : "",
    h("datalist", { id: "songs" }, ...Object.values(data.songs).map((x) => h("option", { value: x.title }))),
  );
}

pickInPreview();
render();
showState();
