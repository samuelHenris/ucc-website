/** The Espoo and Helsinki editor: one part of the page at a time, chosen from the tabs or by clicking the page itself. */
import type { ChurchDraft, Slug } from "./church";
import type { FieldProblem } from "./content";
import type { PhotoChoice } from "./photos";
import { startStage, type Spot } from "./stage";
import { studioTools, type Part as Tab } from "./studio";
import { button, h, pageData, startEditor, tool } from "./ui";

const data = pageData<{ slug: Slug; name: string; draft: ChurchDraft; version: number; live: boolean; changed: boolean; photos: PhotoChoice[]; ministries: { slug: string; name: string; thumb: string }[] }>();
let draft = data.draft, problems: FieldProblem[] = [];

const TABS = {
  opening: { name: "Opening", icon: "photo", about: "The photo and line at the top." },
  time: { name: "Time and place", icon: "clock", about: "Change it here once, and it changes on the whole site." },
  about: { name: "About", icon: "quote", about: "What this church is like." },
  visit: { name: "First visit", icon: "door", about: "What a new visitor wants to know, step by step." },
  live: { name: "Watch live", icon: "play", about: "The picture beside the livestream." },
  ministries: { name: "Ministries", icon: "people", about: "The groups shown on this page." },
} satisfies Record<string, Tab>;
type Part = keyof typeof TABS;
const PLACE: Record<Part, string> = { opening: "#top", time: "#about", about: "#about", visit: "#visit", live: "#this-sunday", ministries: "#ministries" };
/** What is open: the part, and which step and ministry in it. */
const at = { part: "opening" as Part, step: 0, ministry: 0 };

const ed = startEditor<ChurchDraft>({
  url: `/admin/api/content/${data.slug}/`,
  get: () => draft, set: (d) => { draft = d; },
  version: data.version, live: data.live, changed: data.changed, fresh: "This is what the site shows now.",
  render: () => render(),
  refresh: () => stage.refresh(),
  problems: (l) => { problems = l as FieldProblem[]; if (problems[0]) openField(problems[0].field); },
  published: () => ({ text: "Published. Visitors see it now.", href: `/${data.slug}/` }),
});
const { form, touch, change, toast } = ed;

/* ---------- the page ---------- */
const nth = (el: Element) => [...el.parentElement!.children].indexOf(el);
const SPOTS: Spot[] = [
  [".photo-hero .line", "Change this line", () => go("opening", "line")],
  [".photo-hero .k", "Change the time and place", () => go("time", "time")],
  [".photo-hero", "Change the photo", () => go("opening")],
  ["#about .sh", "Change this line", () => go("about", "aboutLine")],
  ["#about .facts > div", "Change this", (el) => go("time", ["time", "venue", "hereTitle"][nth(el)])],
  ["#about .more", "Change the directions", () => go("time", "directions")],
  ["#about .lead", "Change this sentence", () => go("about", "lead")],
  ["#about", "Change the text", () => go("about", "about")],
  ["#visit .steps li", "Change this step", (el) => { at.step = nth(el); go("visit", `visit.${at.step}.title`); }],
  ["#visit", "Change the photo and steps", () => go("visit")],
  ["#this-sunday", "Change the picture", () => go("live")],
  ["#ministries .min li", "Change the ministries", (el) => { at.ministry = nth(el); go("ministries"); }],
  ["#ministries", "Change the ministries", () => go("ministries")],
  ["#events", "Events are in the calendar", () => toast("Events are changed in the calendar.", { label: "Open the calendar", href: "/admin/calendar/" })],
  [".footer .stop", "Change the time and place", (el) => { if (el.querySelector(`a[href="/${data.slug}/"]`)) go("time", "time"); else toast("This is the other church.", { label: "Open its page", href: `/admin/church/${data.slug === "espoo" ? "helsinki" : "espoo"}/` }); }],
];
const stage = startStage(SPOTS, (d) => settle(d));
const page = (selector: string) => stage.doc()?.querySelector<HTMLElement>(selector) ?? null;
/** Mark on the page what is open here. */
function settle(doc = stage.doc()) {
  if (!doc) return;
  doc.querySelectorAll("[data-editing]").forEach((x) => x.removeAttribute("data-editing"));
  const mark: Record<Part, string> = { opening: "#top", time: "#about .facts", about: "#about .txt", visit: `#visit .steps li:nth-child(${at.step + 1})`, live: "#this-sunday .frame", ministries: `#ministries .min li:nth-child(${at.ministry + 1})` };
  doc.querySelector(mark[at.part])?.setAttribute("data-editing", "");
}
function go(part: Part, field?: string) {
  at.part = part;
  render(); settle(); focusField(field);
}
function openField(field: string) {
  const [a, b] = field.split(".");
  at.part = a === "hero" || a === "line" ? "opening" : a === "aboutLine" || a === "lead" || a === "about" ? "about" : a === "visit" || a === "visitPhoto" ? "visit" : a === "live" ? "live" : a === "ministries" ? "ministries" : "time";
  if (a === "visit" && b) at.step = Number(b);
}

/* ---------- the form ---------- */
const { error, text, photoBox, focusPick, changePhoto, draggable, drawPanel, focusField } = studioTools({ form, photos: data.photos, problems: () => problems, page, touch, render: () => render() });
const wrong = (id: string) => error(id) ? h("p", { class: "err" }, error(id)!) : null;
const moved = <T,>(list: T[], from: number, to: number) => { list.splice(to, 0, ...list.splice(from, 1)); touch(); };
const order = (n: number, count: number, move: (from: number, to: number) => void, what: string) => [
  button("←", () => move(n, n - 1), "icon", { disabled: n === 0, "aria-label": `Move this ${what} earlier` }),
  button("→", () => move(n, n + 1), "icon", { disabled: n === count - 1, "aria-label": `Move this ${what} later` })];

/** One photo with its ring, and a button to change it. */
const framed = (key: "hero" | "live", focus: "heroFocus" | "liveFocus", on: string) => h("div", { class: "slide-edit" },
  focusPick(draft[key], () => draft[focus], (v) => { draft[focus] = v; }, () => page(on)),
  h("div", { class: "tools" }, changePhoto("Change photo", draft[key], (id) => { draft[key] = id; draft[focus] = ""; })),
  h("small", {}, "Put the ring on what matters most, so it stays in view."));

function visit() {
  const list = draft.visit;
  at.step = Math.min(at.step, Math.max(0, list.length - 1));
  const move = (from: number, to: number) => { moved(list, from, to); at.step = to; render(); };
  return h("ol", { class: "steps" }, ...list.map((v, n) => {
    const open = n === at.step, on = `#visit .steps li:nth-child(${n + 1})`;
    const label = h("span", {}, v.title || "New step");
    return h("li", { class: open ? "is-open" : "", ...draggable("step", n, move), ...(open && { draggable: "false" }) },
      h("button", { type: "button", "aria-expanded": String(open), onclick: () => { at.step = n; render(); settle(); form.querySelectorAll<HTMLElement>(".steps li > button")[n]?.focus(); } }, h("b", {}, String(n + 1)), label),
      open ? h("div", { class: "step-body" },
        text(v, "title", `visit.${n}.title`, "What to know", { max: 90, on: `${on} b`, put: (el, t) => { el.textContent = t; label.textContent = t || "New step"; } }),
        text(v, "note", `visit.${n}.note`, "A little more", { max: 160, on: `${on} span` }),
        h("div", { class: "tools" }, ...order(n, list.length, move, "step"), list.length > 3 ? tool("bin", "Remove", () => change("Step removed.", () => { list.splice(n, 1); })) : null)) : null);
  }));
}

function ministries() {
  const list = draft.ministries, of = (s: string) => data.ministries.find((m) => m.slug === s);
  at.ministry = Math.min(at.ministry, Math.max(0, list.length - 1));
  const move = (from: number, to: number) => { moved(list, from, to); at.ministry = to; render(); settle(); };
  const face = (m: { name: string; thumb: string } | undefined, props: object) => h("button", { type: "button", ...props }, h("i", {}, m ? h("img", { src: m.thumb, alt: "", draggable: "false" }) : ""), m?.name ?? "");
  const others = data.ministries.filter((m) => !list.includes(m.slug)), now = list[at.ministry];
  return [
    h("div", { class: "faces", role: "group", "aria-label": "On this page" }, ...list.map((s, n) => face(of(s), { "aria-pressed": String(n === at.ministry), onclick: () => { at.ministry = n; render(); settle(); form.querySelectorAll<HTMLElement>(".faces button")[n]?.focus(); }, ...draggable("ministry", n, move) }))),
    now ? h("div", { class: "tools tools--row" }, ...order(at.ministry, list.length, move, "ministry"), tool("bin", `Take ${of(now)?.name ?? "it"} off`, () => change(`${of(now)?.name} taken off this page.`, () => { list.splice(at.ministry, 1); }))) : null,
    wrong("ministries"),
    others.length ? h("div", { class: "field" }, h("span", { class: "photo-label" }, "Click to add"), h("div", { class: "faces faces--add", role: "group", "aria-label": "Add to this page" }, ...others.map((m) => face(m, { "aria-label": `Add ${m.name}`, onclick: () => { list.push(m.slug); at.ministry = list.length - 1; touch(); render(); } })))) : null,
    h("p", { class: "aside" }, "Their words and photos belong to each ministry’s own page."),
  ];
}

function body(): (Node | null)[] {
  const d = draft;
  switch (at.part) {
    case "opening": return [framed("hero", "heroFocus", ".photo-hero .bg"), wrong("hero"), text(d, "line", "line", "Line on the photo", { max: 120, on: ".photo-hero .line", put: (el, v) => { el.textContent = `${v.replace(/\.$/, "")}.`; } })];
    case "time": return [
      h("p", { class: "tip-box" }, "It also follows on Home, Contact, the menu, the bottom of every page and new Sundays. A Sunday you have already started keeps its own time."),
      h("div", { class: "two two--time" }, text(d, "time", "time", "Sundays at", { type: "time" }), text(d, "area", "area", "Part of town", { max: 40, placeholder: "Matinkylä" })),
      text(d, "venue", "venue", "Building", { max: 80, on: d.venue ? "#about .facts > div:nth-child(2) dd" : undefined, put: (el, v) => { if (el.firstChild) el.firstChild.textContent = v; }, hint: "Leave it empty if the street says enough." }),
      text(d, "address", "address", "Address", { max: 120, placeholder: "Street 1, 00100 Helsinki", hint: "The map on the Contact page follows it. If you move, also look at the stop, the directions and the first visit." }),
      h("hr", {}),
      text(d, "hereTitle", "hereTitle", "Nearest stop", { max: 60 }), text(d, "hereNote", "hereNote", "How far it is", { max: 120, on: "#about .facts > div:nth-child(3) small" }),
      text(d, "directions", "directions", "Directions", { rows: 7, max: 1500, hint: "One on each line. They show on the Contact page." })];
    case "about": return [
      text(d, "aboutLine", "aboutLine", "Short line", { max: 120, on: "#about .sh p" }),
      text(d, "lead", "lead", "Opening sentence", { rows: 3, max: 400, on: "#about .lead" }),
      text(d, "about", "about", "Text", { rows: 9, max: 3000, hint: "Leave an empty line to start a new paragraph." })];
    case "visit": return [
      h("div", { class: "visit-photo" }, photoBox("Your first visit", d.visitPhoto, "visitPhoto", (id) => { d.visitPhoto = id; }, true)), wrong("visit"), visit(),
      d.visit.length < 5 ? h("div", {}, button("+ Add a step", () => { d.visit.push({ title: "", note: "" }); at.step = d.visit.length - 1; touch(); render(); focusField(`visit.${at.step}.title`); }, "chip")) : null];
    case "live": return [framed("live", "liveFocus", "#this-sunday .frame img"), wrong("live"), h("p", { class: "aside" }, "The time comes from Time and place. The link for each Sunday’s stream is on that Sunday’s own page.")];
    case "ministries": return ministries();
  }
}
function render() {
  drawPanel<Part>(TABS, at.part, (k) => { go(k); stage.show(PLACE[k]); }, body(),
    ed.isLive() ? h("section", { class: "danger" }, button("Go back to what is on the site", () => void ed.act("discard", "Throw away the changes you have not published?"))) : null);
}
render();
ed.showState();
