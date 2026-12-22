/** The Home page editor: one part of the page at a time, chosen from the tabs or by clicking the page itself. */
import type { FieldProblem, HomeDraft } from "./content";
import { choosePhoto, type PhotoChoice } from "./photos";
import { startStage, type Spot } from "./stage";
import { studioTools, type Part as Tab } from "./studio";
import { button, h, pageData, startEditor, tool } from "./ui";

const data = pageData<{ draft: HomeDraft; version: number; live: boolean; changed: boolean; photos: PhotoChoice[] }>();
let draft = data.draft, problems: FieldProblem[] = [];

const PARTS = { opening: "#hero", mission: "#mission", who: "#who-we-are", churches: "#churches", ministries: "#ministries", calendar: "#events" } as const;
type Part = keyof typeof PARTS;
/** Each part's tab, and one line about it. */
const TABS: Record<Part, Tab> = {
  opening: { name: "Opening", icon: "photo", about: "The first thing visitors see." }, mission: { name: "Mission", icon: "quote", about: "Why the church is here, in its own words." },
  who: { name: "Who we are", icon: "circles", about: "Christ, community and creation." }, churches: { name: "Churches", icon: "church", about: "The two churches, side by side." },
  ministries: { name: "Ministries", icon: "people", about: "A circle for each group, and a verse." }, calendar: { name: "Calendar", icon: "calendar", about: "What is coming up." },
};
/** What is open: the part, and which photo, circle, church and ministry in it. */
const at = { part: "opening" as Part, slide: 0, who: 0, church: "espoo" as "espoo" | "helsinki", ministry: 0 };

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
const nth = (el: Element) => [...el.parentElement!.children].filter((x) => x.className === el.className || x.tagName === "LI").indexOf(el);
const SPOTS: Spot[] = [
  [".hero .buttons, .hero .phone-links", "These buttons can’t be changed yet", () => toast("These buttons can be changed once the church has decided what they should say.")],
  [".hero .subtitle", "Change this line", () => go("opening", "line")],
  ["#hero", "Change the photos", () => { at.slide = Math.max(0, shownSlide()); go("opening"); }],
  ["#mission", "Change the mission", () => go("mission", "mission")],
  ["#who-we-are .head", "Change this sentence", () => go("who", "who.lead")],
  ["#who-we-are .item", "Change this text", (el) => { at.who = Math.max(0, nth(el)); go("who", `who.${at.who}.text`); }],
  ["#who-we-are .venn", "Change the circles", (el, e) => { const r = el.getBoundingClientRect(); at.who = e.clientY - r.top < r.height * 0.5 ? 0 : e.clientX - r.left < r.width / 2 ? 1 : 2; go("who", `who.${at.who}.tagline`); }],
  ["#churches [data-church]", "Change this church", (el) => { at.church = el.dataset.church as "espoo" | "helsinki"; go("churches"); }],
  ["#churches", "Change this line", () => go("churches", "churches.line")],
  ["#ministries .grid li", "Change this circle", (el) => { at.ministry = Math.max(0, nth(el)); go("ministries", `ministries.${at.ministry}.label`); }],
  ["#ministries .verse", "Change the verse", () => go("ministries", "ministries.verse")],
  ["#ministries", "Change the background", () => go("ministries")],
  ["#events", "Change the calendar", () => go("calendar")],
];
const stage = startStage(SPOTS, (d) => settle(d));
const page = (selector: string) => stage.doc()?.querySelector<HTMLElement>(selector) ?? null;
const shownSlide = () => [...(stage.doc()?.querySelectorAll(".hero .slide") ?? [])].findIndex((s) => s.classList.contains("is-on"));

/** Keep the photo and the circle being edited in view on the page. */
function settle(doc = stage.doc()) {
  if (!doc) return;
  if (at.part === "opening") {
    doc.querySelectorAll<HTMLElement>("[data-slide-to]")[at.slide]?.click();
    const pause = doc.querySelector<HTMLElement>("[data-slides-pause]");
    if (pause?.getAttribute("aria-pressed") === "false") pause.click();
  }
  doc.querySelectorAll("[data-editing]").forEach((x) => x.removeAttribute("data-editing"));
  doc.querySelector(markOf())?.setAttribute("data-editing", "");
  doc.querySelectorAll("[data-ministries] .tile").forEach((t, i) => t.classList.toggle("is-open", at.part === "ministries" && i === at.ministry));
}

/** Where on the page the open thing is. */
const markOf = () => at.part === "who" ? `#who-we-are .item:nth-child(${at.who + 1})` : at.part === "churches" ? `#churches [data-church="${at.church}"]` : at.part === "ministries" ? `#ministries .grid li:nth-child(${at.ministry + 1})` : PARTS[at.part];

/** Open a part here; `field` puts the cursor in that box. */
function go(part: Part, field?: string) {
  at.part = part;
  render(); settle();
  focusField(field);
}
function openField(field: string) {
  const [a, b] = field.split(".");
  at.part = a === "line" || a === "slides" ? "opening" : (a as Part);
  if (a === "who" && Number(b) >= 0) at.who = Number(b);
  if (a === "churches" && (b === "espoo" || b === "helsinki")) at.church = b;
  if (a === "ministries" && Number(b) >= 0) at.ministry = Number(b);
}

/* ---------- the form ---------- */
const { error, thumb, text, photoBox, focusPick, draggable, drawPanel, focusField } = studioTools({ form, photos: data.photos, problems: () => problems, page: (s) => page(s), touch, render: () => render() });

/** The opening photos: one large, the others in a strip under it. */
function opening() {
  const list = draft.slides;
  at.slide = Math.min(at.slide, Math.max(0, list.length - 1));
  const i = at.slide, s = list[i];
  const move = (from: number, to: number) => { list.splice(to, 0, ...list.splice(from, 1)); at.slide = to; touch(); render(); };
  const select = (n: number) => { at.slide = n; render(); settle(); form.querySelectorAll<HTMLElement>(".strip-photo")[n]?.focus({ preventScroll: true }); };
  const big = s && focusPick(s.photo, () => s.focus, (v) => { s.focus = v; }, () => stage.doc()?.querySelectorAll<HTMLElement>(".hero .slide img")[i] ?? page(".hero > img"));
  return [
    big ? h("div", { class: "slide-edit" }, big,
      h("div", { class: "tools" },
        button("←", () => move(i, i - 1), "icon", { disabled: i === 0, "aria-label": "Move this photo earlier" }),
        button("→", () => move(i, i + 1), "icon", { disabled: i === list.length - 1, "aria-label": "Move this photo later" }),
        tool("swap", "Change photo", () => choosePhoto(data.photos, s.photo, (n) => { s.photo = n.id; s.focus = ""; touch(); render(); })),
        tool("bin", "Remove", () => change("Photo taken out of the opening.", () => { list.splice(i, 1); }))),
      h("small", {}, "Put the ring on the faces, so they stay in view.")) : null,
    h("div", { class: "strip" },
      ...list.map((x, n) => {
        const t = thumb(x.photo);
        return h("button", {
          type: "button", class: "strip-photo", "aria-pressed": String(n === i), "aria-label": `Photo ${n + 1}: ${t?.alt ?? ""}`, onclick: () => select(n), ...draggable("slide", n, move),
        }, t ? h("img", { src: t.thumb, alt: "", draggable: "false" }) : "", h("span", {}, String(n + 1)));
      }),
      list.length < 8 ? button("+", () => choosePhoto(data.photos, "", (n) => { list.push({ photo: n.id, focus: "" }); at.slide = list.length - 1; touch(); render(); }), "strip-add", { "aria-label": "Add a photo", title: "Add a photo" }) : null),
    error("slides") ? h("p", { class: "err" }, error("slides")!) : null,
    text(draft, "line", "line", "Line under the church’s name", { max: 120, on: ".hero .subtitle" }),
  ];
}

function body(): (Node | null)[] {
  const d = draft;
  switch (at.part) {
    case "opening": return opening();
    case "mission": return [text(d, "mission", "mission", "Mission statement", { rows: 7, max: 1000, on: "#mission .statement", hint: "Also on the About page. Christ, community and creation are highlighted by themselves." })];
    case "who": {
      const i = at.who, it = d.who.items[i]!, item = `#who-we-are .item:nth-child(${i + 1})`;
      return [
        text(d.who, "lead", "who.lead", "Opening sentence", { rows: 2, max: 160, on: "#who-we-are .lead" }),
        h("div", { class: "trio", role: "group", "aria-label": "Choose a circle" }, ...d.who.items.map((x, n) => button(x.title, () => { at.who = n; render(); settle(); form.querySelectorAll<HTMLElement>(".trio button")[n]?.focus(); }, "", { "aria-pressed": String(n === i) }))),
        text(it, "tagline", `who.${i}.tagline`, "Short line inside the circle", { max: 34, on: `#who-we-are .p${i} .tag` }),
        text(it, "heading", `who.${i}.heading`, "Heading", { max: 60, on: `${item} h3` }),
        text(it, "text", `who.${i}.text`, "Text", { rows: 5, max: 600, on: `${item} p:last-child` }),
      ];
    }
    case "churches": {
      const k = at.church, c = d.churches[k], on = `#churches [data-church="${k}"]`;
      return [
        text(d.churches, "line", "churches.line", "Line under the title", { max: 120, on: "#churches .lead" }),
        h("div", { class: "pair", role: "group", "aria-label": "Choose a church" }, ...(["espoo", "helsinki"] as const).map((s) => {
          const t = thumb(d.churches[s].photo);
          return h("button", { type: "button", "aria-pressed": String(s === k), onclick: () => { at.church = s; render(); settle(); form.querySelector<HTMLElement>('.pair [aria-pressed="true"]')?.focus(); } }, t ? h("img", { src: t.thumb, alt: "" }) : "", s === "espoo" ? "Espoo" : "Helsinki");
        })),
        h("div", {}, tool("swap", "Change this photo", () => choosePhoto(data.photos, c.photo, (n) => { c.photo = n.id; touch(); render(); }))),
        text(c, "tagline", `churches.${k}.tagline`, "Short description", { on: `${on} .feel` }),
        text(c.details, 0, `churches.${k}.0`, "Practical line 1", { on: `${on} .details li:nth-child(1)` }), text(c.details, 1, `churches.${k}.1`, "Practical line 2", { on: `${on} .details li:nth-child(2)` }),
        h("p", { class: "aside" }, "The service time and address are on ", h("a", { href: `/admin/church/${k}/` }, `the ${k === "espoo" ? "Espoo" : "Helsinki"} page`), "."),
      ];
    }
    case "ministries": {
      const m = d.ministries, i = at.ministry, it = m.items[i]!, bg = thumb(m.photo);
      return [
        h("div", { class: "wheel", role: "group", "aria-label": "Choose a ministry", style: bg ? `background-image:linear-gradient(rgba(18,26,38,.66),rgba(18,26,38,.8)),url("${bg.thumb}")` : undefined },
          ...m.items.map((x, n) => { const t = thumb(x.photo); return h("button", { type: "button", "aria-pressed": String(n === i), onclick: () => { at.ministry = n; render(); settle(); form.querySelectorAll<HTMLElement>(".wheel button")[n]?.focus(); } }, h("i", {}, t ? h("img", { src: t.thumb, alt: "" }) : ""), x.label || `Circle ${n + 1}`); })),
        h("div", { class: "one-min" }, photoBox(it.label, it.photo, `ministries.${i}.photo`, (id) => { it.photo = id; }, true, true),
          h("div", { class: "stack" }, text(it, "label", `ministries.${i}.label`, "Name", { max: 28 }), text(it, "when", `ministries.${i}.when`, "When", { max: 24, placeholder: "Fridays" }))),
        h("hr", {}),
        text(m, "verse", "ministries.verse", "Bible verse", { rows: 3, max: 300, on: "#ministries .verse", put: (el, v) => { if (el.firstChild) el.firstChild.textContent = `“${v}”`; } }), text(m, "ref", "ministries.ref", "Where it is from", { max: 60, placeholder: "1 Corinthians 12:27", on: "#ministries .verse cite" }),
        h("div", { class: "field" }, h("span", { class: "photo-label" }, "Photo behind this part"), photoBox("Background", m.photo, "ministries.photo", (id) => { m.photo = id; })),
      ];
    }
    case "calendar": return [h("p", {}, "The events have their own page, because they also show on the church and ministry pages."), h("div", {}, h("a", { class: "btn", href: "/admin/calendar/" }, "Open the calendar"))];
  }
}

function render() {
  drawPanel(TABS, at.part, (k) => { go(k); stage.show(PARTS[k]); }, body(),
    ed.isLive() ? h("section", { class: "danger" }, button("Go back to what is on the site", () => void ed.act("discard", "Throw away the changes you have not published?"))) : null);
}
render();
ed.showState();
