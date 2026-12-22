/** The Home page editor: the page itself, and one small box for the thing that was clicked. */
import type { FieldProblem, HomeDraft } from "./content";
import { choosePhoto, type PhotoChoice } from "./photos";
import { startStage, type Spot } from "./stage";
import { button, h, pageData, problemBox, startEditor, textField } from "./ui";

const data = pageData<{ draft: HomeDraft; version: number; live: boolean; changed: boolean; photos: PhotoChoice[] }>();
let draft = data.draft, problems: FieldProblem[] = [];

/** Everything that can be changed, one thing at a time: its name, where it is on the page, and the box the cursor goes to. */
type Thing = { name: string; on: string; first?: string };
const THINGS: Record<string, Thing> = {
  photos: { name: "Opening photos", on: "#hero" },
  line: { name: "Line under the church’s name", on: ".hero .subtitle", first: "line" },
  mission: { name: "Mission statement", on: "#mission .statement", first: "mission" },
  lead: { name: "Opening sentence", on: "#who-we-are .lead", first: "who.lead" },
  "who.0": { name: "Christ", on: "#who-we-are .item:nth-child(1)", first: "who.0.text" },
  "who.1": { name: "Community", on: "#who-we-are .item:nth-child(2)", first: "who.1.text" },
  "who.2": { name: "Creation", on: "#who-we-are .item:nth-child(3)", first: "who.2.text" },
  churches: { name: "Line under the title", on: "#churches .lead", first: "churches.line" },
  "church.espoo": { name: "Espoo", on: '#churches [data-church="espoo"]' },
  "church.helsinki": { name: "Helsinki", on: '#churches [data-church="helsinki"]' },
  verse: { name: "Bible verse", on: "#ministries .verse", first: "ministries.verse" },
  background: { name: "Photo behind the ministries", on: "#ministries" },
  calendar: { name: "Calendar", on: "#events" },
};
data.draft.who.items.forEach((x, n) => { THINGS[`who.${n}`]!.name = x.title; });
data.draft.ministries.items.forEach((_, n) => { THINGS[`ministry.${n}`] = { name: "", on: `#ministries .grid li:nth-child(${n + 1})`, first: `ministries.${n}.label` }; });
const nameOf = (k: string) => k.startsWith("ministry.") ? draft.ministries.items[Number(k.slice(9))]!.label || "Circle" : THINGS[k]!.name;
const GROUPS: [string, string[]][] = [
  ["Top of the page", ["photos", "line"]], ["Mission", ["mission"]], ["Who we are", ["lead", "who.0", "who.1", "who.2"]], ["Churches", ["churches", "church.espoo", "church.helsinki"]],
  ["Ministries", [...data.draft.ministries.items.map((_, n) => `ministry.${n}`), "verse", "background"]], ["Events", ["calendar"]],
];
/** What is open now, which opening photo is chosen, and whether that photo is being placed. */
let open: string | null = null, slide = 0, placing = false;

const ed = startEditor<HomeDraft>({
  url: "/admin/api/content/home/",
  get: () => draft, set: (d) => { draft = d; },
  version: data.version, live: data.live, changed: data.changed, fresh: "This is what the site shows now.",
  render: () => render(),
  refresh: () => stage.refresh(),
  problems: (l) => { problems = l as FieldProblem[]; if (problems[0]) openField(problems[0].field); },
  published: () => ({ text: "Published. Visitors see it now.", href: "/" }),
});
const { form, touch, change, toast } = ed;

/* ---------- the page ---------- */
const nth = (el: Element) => Math.max(0, [...el.parentElement!.children].filter((x) => x.className === el.className || x.tagName === "LI").indexOf(el));
const at = (key: string, el: Element, e: MouseEvent, field?: string) => { go(key, field); clear(el.matches(".venn") ? el : null, e.clientX > el.ownerDocument.documentElement.clientWidth / 2); };
/** Put the box in the corner where it hides the least of what is being changed. */
function clear(el: Element | null, leftFirst = false) {
  const target = el ?? (open && page(THINGS[open]!.on)), f = stage.doc()?.defaultView?.frameElement;
  if (!target || !f) return;
  const o = f.getBoundingClientRect(), k = o.width / (f as HTMLElement).offsetWidth, r = target.getBoundingClientRect();
  const hidden = ([left, low]: boolean[]) => {
    panel.classList.toggle("left", left); panel.classList.toggle("low", low);
    const b = panel.getBoundingClientRect();
    const across = Math.min(b.right, o.left + r.right * k) - Math.max(b.left, o.left + r.left * k), down = Math.min(b.bottom, o.top + r.bottom * k) - Math.max(b.top, o.top + r.top * k);
    return Math.max(0, across) * Math.max(0, down);
  };
  const corners = [[leftFirst, false], [leftFirst, true], [!leftFirst, false], [!leftFirst, true]], least = corners.map(hidden);
  hidden(corners[least.indexOf(Math.min(...least))]!);
  // Wide text is under every corner: move the page so the text comes just below the box, if it fits there.
  if (Math.min(...least) > 0) {
    hidden([leftFirst, false]);
    const top = panel.getBoundingClientRect().bottom + 24;
    if (top + r.height * k < o.bottom) stage.doc()!.defaultView!.scrollBy({ top: (o.top + r.top * k - top) / k, behavior: "instant" });
    else hidden(corners[least.indexOf(Math.min(...least))]!);
  }
}
const SPOTS: Spot[] = [
  [".hero .buttons, .hero .phone-links", "These buttons can’t be changed yet", () => toast("These buttons can be changed once the church has decided what they should say.")],
  [".hero .subtitle", "Change this line", (el, e) => at("line", el, e)],
  ["#hero", "Change the photos", (el, e) => { slide = Math.max(0, shownSlide()); at("photos", el, e); }],
  ["#mission", "Change the mission", (el, e) => at("mission", el, e)],
  ["#who-we-are .head", "Change this sentence", (el, e) => at("lead", el, e)],
  ["#who-we-are .item", "Change this text", (el, e) => at(`who.${nth(el)}`, el, e)],
  ["#who-we-are .venn", "Change this circle", (el, e) => { const r = el.getBoundingClientRect(), n = e.clientY - r.top < r.height * 0.5 ? 0 : e.clientX - r.left < r.width / 2 ? 1 : 2; at(`who.${n}`, el, e, `who.${n}.tagline`); }],
  ["#churches [data-church]", "Change this church", (el, e) => at(`church.${el.dataset.church}`, el, e)],
  ["#churches", "Change the line under the title", (el, e) => at("churches", el, e)],
  ["#ministries .grid li", "Change this circle", (el, e) => at(`ministry.${nth(el)}`, el, e)],
  ["#ministries .verse", "Change the verse", (el, e) => at("verse", el, e)],
  ["#ministries", "Change the photo behind", (el, e) => at("background", el, e)],
  ["#events", "Change the calendar", (el, e) => at("calendar", el, e)],
];
const panel = form;
const stage = startStage(SPOTS, (doc) => settle(doc));
const page = (selector: string) => stage.doc()?.querySelector<HTMLElement>(selector) ?? null;
const shownSlide = () => [...(stage.doc()?.querySelectorAll(".hero .slide") ?? [])].findIndex((s) => s.classList.contains("is-on"));

/** Mark what is being changed on the page, and keep its photo or circle in view. */
function settle(doc = stage.doc()) {
  if (!doc) return;
  doc.querySelectorAll("[data-editing]").forEach((x) => x.removeAttribute("data-editing"));
  if (open) doc.querySelector(THINGS[open]!.on)?.setAttribute("data-editing", "");
  if (open === "photos") {
    doc.querySelectorAll<HTMLElement>("[data-slide-to]")[slide]?.click();
    const pause = doc.querySelector<HTMLElement>("[data-slides-pause]");
    if (pause?.getAttribute("aria-pressed") === "false") pause.click();
  }
  doc.querySelectorAll("[data-ministries] .tile").forEach((t, i) => t.classList.toggle("is-open", open === `ministry.${i}`));
}

/** Open one thing; the cursor goes to its first box, or to `field`. */
function go(key: string, field = THINGS[key]!.first) {
  open = key; placing = false; problems = [];
  render(); settle();
  panel.scrollTo({ top: 0 });
  const f = field && document.getElementById(`f-${field}`);
  if (f) f.focus({ preventScroll: true }); else panel.querySelector<HTMLElement>(".panel-head h2")?.focus({ preventScroll: true });
  if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView();
}
function close(byKey: boolean) {
  const was = open;
  open = null; problems = [];
  render(); settle();
  // Back to the list, where it is used: on a phone, or with the keyboard.
  if (byKey || !stage.doc()) panel.querySelector<HTMLElement>(`[data-thing="${was}"]`)?.focus();
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open && !document.querySelector("dialog[open]")) close(true); });
function openField(field: string) {
  const [a, b] = field.split(".");
  const n = Number(b);
  open = a === "slides" ? "photos" : a === "who" ? (n >= 0 ? `who.${n}` : "lead") : a === "churches" ? (b === "line" ? "churches" : `church.${b}`)
    : a === "ministries" ? (n >= 0 ? `ministry.${n}` : b === "photo" ? "background" : "verse") : a!;
  stage.show(THINGS[open]!.on);
}

/* ---------- the form ---------- */
const error = (id: string) => problems.find((p) => p.field === id)?.message;
const thumb = (id: string) => data.photos.find((p) => p.id === id);
/** A text box for obj[key]; the words on the page follow while typing (`on`: where they are). */
const text = <T extends object, K extends keyof T>(obj: T, key: K, id: string, label: string, o: { hint?: string; rows?: number; max?: number; placeholder?: string; on?: string; put?: (el: HTMLElement, v: string) => void } = {}) => {
  const { on, put, ...rest } = o;
  return textField({
    id, label, value: obj[key] as string, error: error(id), ...rest,
    set: (v) => {
      (obj[key] as string) = v; touch();
      const el = on ? page(on) : null;
      if (el) { if (put) put(el, v); else el.textContent = v; }
    },
  });
};
function photoBox(label: string, id: string, field: string, set: (id: string) => void, round = false, optional = false) {
  const p = thumb(id), choose = () => choosePhoto(data.photos, id, (n) => { set(n.id); touch(); render(); });
  return h("div", { class: "photo-box" },
    h("button", { type: "button", class: `photo-big${round ? " round" : ""}`, onclick: choose, "aria-label": `${p ? "Change" : "Choose"} photo: ${label}`, "aria-invalid": error(field) ? "true" : undefined },
      p ? h("img", { src: p.thumb, alt: "" }) : h("span", { class: "no-photo" }, "No photo"), h("span", { class: "photo-act" }, p ? "Change photo" : "Choose a photo")),
    optional && p ? button("Remove photo", () => { set(""); touch(); render(); }) : null);
}

/** The opening photos as a small wall: click one to change it, drag to put them in order. */
function photos() {
  const list = draft.slides;
  slide = Math.min(slide, Math.max(0, list.length - 1));
  const i = slide, s = list[i];
  const move = (from: number, to: number) => { list.splice(to, 0, ...list.splice(from, 1)); slide = to; touch(); render(); };
  const select = (n: number) => { slide = n; render(); settle(); form.querySelectorAll<HTMLElement>(".strip-photo")[n]?.focus({ preventScroll: true }); };
  if (placing && s) return [place(s, i)];
  return [
    h("div", { class: "strip" },
      ...list.map((x, n) => {
        const t = thumb(x.photo);
        return h("button", {
          type: "button", class: "strip-photo", draggable: "true", "aria-pressed": String(n === i), "aria-label": `Photo ${n + 1}: ${t?.alt ?? ""}`, onclick: () => select(n),
          onkeydown: (e: KeyboardEvent) => { const to = n + (e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0); if (e.altKey && to !== n && list[to]) { e.preventDefault(); move(n, to); form.querySelectorAll<HTMLElement>(".strip-photo")[to]?.focus(); } },
          ondragstart: (e: DragEvent) => e.dataTransfer!.setData("text/plain", `slide ${n}`), ondragover: (e: DragEvent) => e.preventDefault(),
          ondrop: (e: DragEvent) => { e.preventDefault(); const m = /^slide (\d+)$/.exec(e.dataTransfer!.getData("text/plain")); if (m && Number(m[1]) !== n) move(Number(m[1]), n); },
        }, t ? h("img", { src: t.thumb, alt: "", draggable: "false" }) : "", h("span", {}, String(n + 1)));
      }),
      list.length < 8 ? button("+", () => choosePhoto(data.photos, "", (n) => { list.push({ photo: n.id, focus: "" }); slide = list.length - 1; touch(); render(); }), "strip-add", { "aria-label": "Add a photo", title: "Add a photo" }) : null),
    s ? h("div", { class: "photo-acts" },
      button("Change", () => choosePhoto(data.photos, s.photo, (n) => { s.photo = n.id; s.focus = ""; touch(); render(); }), "link", { "aria-label": `Change photo ${i + 1}` }),
      button("Faces cut off?", () => { placing = true; render(); form.querySelector<HTMLElement>(".focus-pick")?.focus(); }),
      i > 0 ? button("Show first", () => { move(i, 0); settle(); }) : null,
      button("Remove", () => change("Photo taken out of the opening.", () => { list.splice(i, 1); }))) : null,
    error("slides") ? h("p", { class: "err" }, error("slides")!) : h("small", {}, "Drag the photos to change their order."),
  ];
}
/** Which part of one photo must stay in view. */
function place(s: HomeDraft["slides"][number], i: number) {
  const p = thumb(s.photo);
  const spot = () => (s.focus || "50% 50%").replace("center", "50%").split(" ").map((v) => parseInt(v)) as [number, number];
  const dot = h("i", { style: `left:${spot()[0]}%;top:${spot()[1]}%` });
  const put = (x: number, y: number) => {
    const c = (n: number) => Math.round(Math.min(100, Math.max(0, n)));
    s.focus = `${c(x)}% ${c(y)}%`; dot.style.left = `${c(x)}%`; dot.style.top = `${c(y)}%`;
    const img = stage.doc()?.querySelectorAll<HTMLElement>(".hero .slide img")[i] ?? page(".hero > img");
    if (img) img.style.objectPosition = s.focus;
    touch();
  };
  const where = (e: MouseEvent) => { const r = big.getBoundingClientRect(); put(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100); };
  const big: HTMLElement = h("button", {
    type: "button", class: "focus-pick", "aria-label": `Part to keep in view: ${p?.alt ?? "photo"}. Click the photo, or use the arrow keys.`,
    onclick: (e: MouseEvent) => { if (e.detail) where(e); },
    onpointermove: (e: PointerEvent) => { if (e.buttons === 1) where(e); },
    onkeydown: (e: KeyboardEvent) => { const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (d) { e.preventDefault(); const [a, b] = spot(); put(a + d[0]!, b + d[1]!); } },
  }, p ? h("img", { src: p.thumb, alt: "", draggable: "false" }) : "", dot);
  return h("div", { class: "stack" }, h("p", {}, "Click on the faces. That part always stays in view."), big, h("div", {}, button("Back to the photos", () => { placing = false; render(); })));
}

/** The boxes for one thing. */
function body(key: string): (Node | null)[] {
  const d = draft, [kind, which] = key.split(".") as [string, string?];
  switch (kind) {
    case "photos": return photos();
    case "line": return [text(d, "line", "line", "Text", { max: 120, rows: 2, on: ".hero .subtitle" })];
    case "mission": return [text(d, "mission", "mission", "Text", { rows: 5, max: 1000, on: "#mission .statement", hint: "Also on the About page." })];
    case "lead": return [text(d.who, "lead", "who.lead", "Text", { rows: 3, max: 160, on: "#who-we-are .lead" })];
    case "who": {
      const i = Number(which), it = d.who.items[i]!, item = `#who-we-are .item:nth-child(${i + 1})`;
      return [
        text(it, "tagline", `who.${i}.tagline`, "In the circle", { max: 34, on: `#who-we-are .p${i} .tag` }),
        text(it, "heading", `who.${i}.heading`, "Heading", { max: 60, on: `${item} h3` }),
        text(it, "text", `who.${i}.text`, "Text", { rows: 5, max: 600, on: `${item} p:last-child` }),
      ];
    }
    case "churches": return [text(d.churches, "line", "churches.line", "Text", { max: 120, rows: 2, on: "#churches .lead" })];
    case "church": {
      const k = which as "espoo" | "helsinki", c = d.churches[k], on = `#churches [data-church="${k}"]`;
      return [
        photoBox(nameOf(key), c.photo, `churches.${k}.photo`, (id) => { c.photo = id; }),
        text(c, "tagline", `churches.${k}.tagline`, "Short description", { on: `${on} .feel` }),
        text(c.details, 0, `churches.${k}.0`, "Good to know", { on: `${on} .details li:nth-child(1)` }), text(c.details, 1, `churches.${k}.1`, "Good to know, second line", { on: `${on} .details li:nth-child(2)` }),
      ];
    }
    case "ministry": {
      const i = Number(which), it = d.ministries.items[i]!;
      return [h("div", { class: "one-min" }, photoBox(it.label, it.photo, `ministries.${i}.photo`, (id) => { it.photo = id; }, true, true),
        h("div", { class: "stack" }, text(it, "label", `ministries.${i}.label`, "Name", { max: 28 }), text(it, "when", `ministries.${i}.when`, "When", { max: 24, placeholder: "Fridays" })))];
    }
    case "verse": { const m = d.ministries; return [
      text(m, "verse", "ministries.verse", "Verse", { rows: 3, max: 300, on: "#ministries .verse", put: (el, v) => { if (el.firstChild) el.firstChild.textContent = `“${v}”`; } }),
      text(m, "ref", "ministries.ref", "Where it is from", { max: 60, placeholder: "1 Corinthians 12:27", on: "#ministries .verse cite" })]; }
    case "background": return [photoBox("Background", d.ministries.photo, "ministries.photo", (id) => { d.ministries.photo = id; })];
    default: return [h("p", {}, "Events are changed in the calendar."), h("div", {}, h("a", { class: "btn", href: "/admin/calendar/" }, "Open the calendar"))];
  }
}

/** Everything as a list: for phones, where the page does not fit beside it, and for the keyboard. */
const list = () => h("nav", { class: "things", "aria-label": "Parts of the page" }, h("p", {}, "What do you want to change?"),
  ...GROUPS.map(([title, keys]) => h("section", {}, h("h2", {}, title), ...keys.map((k) => h("button", { type: "button", "data-thing": k, onclick: () => { stage.show(THINGS[k]!.on); go(k); clear(null); } }, nameOf(k))))));

function render() {
  form.classList.toggle("is-open", !!open);
  if (!open) return form.replaceChildren(list());
  form.replaceChildren(h("section", { class: "card", "aria-label": nameOf(open) },
    h("div", { class: "panel-head" }, h("h2", { tabindex: "-1" }, nameOf(open)), h("button", { type: "button", class: "btn", onclick: (e: MouseEvent) => close(!e.detail) }, "Done")),
    problemBox(problems.map((p) => p.message)) || "",
    ...body(open).filter((x) => x !== null)));
}
render();
ed.showState();
