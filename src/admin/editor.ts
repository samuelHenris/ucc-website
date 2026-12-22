/** The Sunday editor. Saves by itself; nothing reaches the site until Publish. */
import {
  blankService, CHURCH_NAME, isUntouched, parseOrder, sameForOther, songKey,
  type Church, type OrderItem, type Problem, type ServiceDraft, type SundayDraft,
} from "./draft";

interface Data {
  date: string; today: string; draft: SundayDraft; blank: SundayDraft; version: number; live: boolean; changed: boolean;
  startedFrom: string | null; songs: Record<string, { title: string; words: string }>;
}
const data = JSON.parse(document.getElementById("data")!.textContent!) as Data;
const root = document.querySelector<HTMLElement>("[data-editor]")!;
const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
const form = $("[data-form]"), stateEl = $("[data-state]"), toastEl = $("[data-toast]");
const publishBtn = $<HTMLButtonElement>("[data-publish]"), frame = $<HTMLIFrameElement>("[data-frame]");
const wide = window.matchMedia("(min-width: 1100px)");

let draft = data.draft, version = data.version, live = data.live, changed = data.changed;
let church: Church = draft.mode === "combined" ? "both" : "espoo";
let problems: Problem[] = [];

type Props = Record<string, unknown>;
/** Small element builder: text always goes in as text, never as HTML. */
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: (Node | string | null | false)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === "value" || k === "checked" || k === "open" || k === "disabled") (e as unknown as Props)[k] = v;
    else if (v !== undefined && v !== false) e.setAttribute(k, v === true ? "" : String(v));
  }
  e.append(...kids.filter((k): k is Node | string => k !== null && k !== false));
  return e;
}
const button = (label: string, onclick: () => void, cls = "link", props: Props = {}) => h("button", { type: "button", class: cls, onclick, ...props }, label);

/* ---------- saving ---------- */
let timer = 0, dirty = false, blocked = false;
let working: Promise<unknown> = Promise.resolve();

function showState(text?: string, bad = false) {
  stateEl.textContent = text ?? (!version ? "Not saved yet" : !live ? "Draft saved. Not on the site." : changed ? "Changes saved. Not on the site yet." : "On the site");
  stateEl.classList.toggle("bad", bad);
  publishBtn.textContent = live ? "Publish changes" : "Publish";
  publishBtn.disabled = blocked || (live && !changed && !dirty);
}

async function send(action: string): Promise<{ status: number; body: { version?: number; problems?: Problem[]; showing?: string } }> {
  const res = await fetch(`/admin/api/service/${data.date}/`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, version, draft }),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}
/** One request at a time, so each save starts from the version before it. */
const queue = <T,>(job: () => Promise<T>): Promise<T> => { const p = working.then(job, job); working = p.catch(() => {}); return p; };

function stopped(status: number): boolean {
  if (status === 401) {
    showState("You have been signed out. ", true);
    stateEl.append(h("a", { href: "/admin/login/", target: "_blank" }, "Sign in again"), ", then come back to this page and keep typing.");
    dirty = true;
    return true;
  }
  if (status === 409) {
    blocked = true;
    showState("This day was changed in another window. ", true);
    stateEl.append(h("a", { href: "" }, "Load the newest version"));
    return true;
  }
  if (status === 400) { showState("Something is too long to save. Shorten the last text you added.", true); dirty = true; return true; }
  return false;
}

function touch() {
  if (blocked) return;
  dirty = true;
  problems = [];
  showState("Saving…");
  clearTimeout(timer);
  timer = window.setTimeout(() => void save(), 700);
}
const save = () => queue(async () => {
  if (!dirty || blocked) return;
  clearTimeout(timer);
  dirty = false;
  try {
    const { status, body } = await send("save");
    if (stopped(status)) return;
    if (status !== 200) throw new Error(String(status));
    version = body.version!; changed = true;
    if (!dirty) showState();
    refresh();
  } catch {
    dirty = true;
    showState("Not saved. Check the internet connection; trying again…", true);
    clearTimeout(timer);
    timer = window.setTimeout(() => void save(), 5000);
  }
});
window.addEventListener("beforeunload", (e) => { if (dirty && !blocked) e.preventDefault(); });

/** Reload the phone preview on the same church, tab and scroll position. */
function refresh() {
  if (!wide.matches) return;
  const w = frame.contentWindow!;
  const y = w.scrollY, tab = w.document.querySelector<HTMLElement>('.svc:not([hidden]) [data-tab][aria-selected="true"]')?.dataset.tab;
  pickInPreview();
  frame.addEventListener("load", () => {
    const d = frame.contentWindow!.document;
    if (tab && tab !== "worship") d.querySelector<HTMLElement>(`.svc:not([hidden]) [data-tab="${tab}"]`)?.click();
    frame.contentWindow!.scrollTo({ top: y, behavior: "instant" });
  }, { once: true });
  w.location.reload();
}
function pickInPreview() {
  if (church === "both") return;
  try { localStorage.setItem("ucc-church", church); } catch {}
}

publishBtn.addEventListener("click", () => void queue(async () => {
  clearTimeout(timer);
  dirty = false;
  publishBtn.disabled = true;
  showState("Publishing…");
  try {
    const { status, body } = await send("publish");
    if (stopped(status)) return;
    if (body.version) version = body.version;
    if (status === 422) {
      problems = body.problems!; changed = true;
      const first = problems[0]!;
      if (first.church) church = first.church;
      render(); showState();
      (form.querySelector<HTMLElement>("[aria-invalid]") ?? form.querySelector<HTMLElement>(".problems"))?.focus();
      return;
    }
    if (status !== 200) throw new Error(String(status));
    live = true; changed = false; problems = [];
    render(); showState(); refresh();
    toast(body.showing === data.date ? "Published. Visitors see it now." : data.date > data.today ? "Published. It takes over when the day before it has passed." : "Published in the past bulletins.", { label: "Open it", href: `/bulletin/${data.date}/` });
  } catch {
    dirty = true;
    showState("Not published. Check the internet connection and try again.", true);
    publishBtn.disabled = false;
  }
}));

/* ---------- messages with undo ---------- */
let toastTimer = 0;
function toast(text: string, act?: { label: string; href?: string; run?: () => void }) {
  toastEl.replaceChildren(h("span", {}, text), act ? (act.href ? h("a", { href: act.href, target: "_blank" }, act.label) : button(act.label, () => { toastEl.hidden = true; act.run!(); })) : "");
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toastEl.hidden = true), 9000);
}
/** Make a bigger change, with a way back. */
function change(text: string, fn: () => void) {
  const before = structuredClone(draft), was = church;
  fn(); touch(); render();
  toast(text, { label: "Undo", run: () => { draft = before; church = was; touch(); render(); } });
}

/* ---------- the form ---------- */
const svc = (): ServiceDraft => (draft.services[church] ??= blankService(church));
const hasProblem = (f: string) => problems.find((p) => p.church === church && p.field === f);

type TextField = "time" | "place" | "title" | "welcome" | "series" | "sermonTitle" | "sermonPassage" | "preacher" | "liveUrl" | "questions" | "prayer";
function field(name: TextField, label: string, o: { hint?: string; rows?: number; type?: string; placeholder?: string; cls?: string } = {}) {
  const p = hasProblem(name);
  const props: Props = {
    id: `f-${name}`, value: svc()[name], placeholder: o.placeholder, "aria-invalid": p ? "true" : undefined,
    oninput: (e: Event) => { svc()[name] = (e.target as HTMLInputElement).value; (e.target as HTMLElement).removeAttribute("aria-invalid"); touch(); },
  };
  return h("div", { class: `field ${o.cls ?? ""}` },
    h("label", { for: `f-${name}` }, label),
    o.rows ? h("textarea", { ...props, rows: o.rows, maxlength: 8000 }) : h("input", { ...props, type: o.type ?? "text", maxlength: name === "liveUrl" ? 600 : 300 }),
    p ? h("small", { class: "err" }, p.message) : o.hint ? h("small", {}, o.hint) : null);
}
const card = (title: string, ...kids: (Node | null)[]) => h("section", { class: "card" }, h("h2", {}, title), ...kids);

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
      button("✕", () => change(`Removed “${name}”.`, () => list.splice(i, 1)), "icon", { "aria-label": `Remove ${name}` })));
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
    data.startedFrom && !version && !dirty
      ? h("p", { class: "note" }, `Started from ${data.startedFrom}: same order, with the sermon, stream, questions and prayer left empty. `,
          button("Start empty instead", () => change("Started empty.", () => { draft = structuredClone(data.blank); church = "espoo"; })))
      : "",
    problems.length ? h("div", { class: "problems", tabindex: "-1", role: "alert" }, h("b", {}, "Before this can go on the site:"), h("ul", {}, ...problems.map((p) => h("li", {}, p.message)))) : "",
    h("div", { class: "segs", role: "group", "aria-label": "Services this day" },
      seg(draft.mode === "separate", "Espoo and Helsinki", () => setMode("separate")),
      seg(draft.mode === "combined", "One combined service", () => setMode("combined"))),
    draft.mode === "separate"
      ? h("div", { class: "churches", role: "group", "aria-label": "Church" },
          ...(["espoo", "helsinki"] as const).map((c) => button(CHURCH_NAME[c], () => { church = c; pickInPreview(); render(); refresh(); }, "ctab", { "aria-pressed": String(c === church) })))
      : "",
    draft.mode === "separate"
      ? h("div", { class: "quick" },
          s.off ? null : button(`Copy everything from ${CHURCH_NAME[other]}`, () => change(`${CHURCH_NAME[church]} now matches ${CHURCH_NAME[other]}. Its own time, place, preacher and stream were kept.`, () => {
            draft.services[church] = sameForOther(draft.services[other] ?? blankService(other), svc());
          }), "btn btn--quiet"),
          h("label", { class: "check" }, h("input", { type: "checkbox", checked: s.off, onchange: (e: Event) => { s.off = (e.target as HTMLInputElement).checked; touch(); render(); } }), `No ${CHURCH_NAME[church]} service this day`))
      : "",
    ...(s.off ? [] : [
      card("Watch live", field("liveUrl", "This day’s stream link", { type: "url", placeholder: "https://youtube.com/live/…", hint: "Leave it empty and Watch live goes to the usual livestream page." })),
      card("Sermon", field("sermonTitle", "Title"),
        h("div", { class: "two" }, field("sermonPassage", "Bible passage", { placeholder: "Luke 2:8-20" }), field("preacher", "Preacher")),
        field("series", "Series", { placeholder: "The Gospel of Luke" })),
      orderCard(),
      card("Prayer and questions", field("prayer", "Prayer points", { rows: 4, hint: "One on each line." }), field("questions", "Life Group questions", { rows: 4, hint: "One on each line." })),
      card("Time and place", h("div", { class: "two two--time" }, field("time", "Starts at", { placeholder: "10:30" }), field("place", "Place")),
        h("details", { class: "more", open: opened || !!s.title }, h("summary", {}, "Name and welcome line"),
          field("title", "Name of the service", { placeholder: "Sunday Service" }), field("welcome", "Welcome line"))),
    ]),
    live ? h("section", { class: "danger" },
      button("Go back to what is on the site", () => void act("discard", "Throw away the changes you have not published?")),
      button("Take this day off the site", () => void act("takedown", "Take this bulletin off the site? Your work stays here as a draft."))) : "",
    h("datalist", { id: "songs" }, ...Object.values(data.songs).map((x) => h("option", { value: x.title }))),
  );
}
async function act(action: "discard" | "takedown", ask: string) {
  if (!confirm(ask)) return;
  if (action === "takedown") await save();
  await queue(async () => {
    clearTimeout(timer);
    try {
      const { status } = await send(action);
      if (stopped(status)) return;
      if (status !== 200) throw new Error();
      dirty = false; location.reload();
    } catch { showState("That did not work. Check the internet connection and try again.", true); }
  });
}

pickInPreview();
render();
showState();
