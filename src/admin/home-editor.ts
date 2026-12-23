/** The Home page editor: every part of the page on one sheet. */
import { book, goBack } from "./book";
import type { FieldProblem, HomeDraft } from "./content";
import { choosePhoto, type PhotoChoice } from "./photos";
import { startStage, type Spot } from "./stage";
import { MINISTRY_ICONS } from "../lib/ministry-icons";
import { h, pageData, startEditor } from "./ui";

const data = pageData<{ draft: HomeDraft; version: number; live: boolean; changed: boolean; photos: PhotoChoice[]; pages: HomeDraft["ministries"]["items"] }>();
let draft = data.draft, problems: FieldProblem[] = [];

const ed = startEditor<HomeDraft>({
  url: "/admin/api/content/home/",
  get: () => draft, set: (d) => { draft = d; },
  version: data.version, live: data.live, changed: data.changed, fresh: "Same as the site",
  render: () => render(),
  refresh: () => stage.refresh(),
  problems: (l) => { problems = l as FieldProblem[]; if (problems.length) stage.close(); },
  published: () => ({ text: "Published. Visitors see it now.", href: "/" }),
});
const { form, touch, change, toast } = ed;
const { text, cell, select, row, photo, order, mover, table, section, add, note, draw, focusField, thumb, wrong } = book({ form, photos: data.photos, problems: () => problems, touch, render: () => render() });

/* ---------- the page ---------- */
const nth = (el: Element) => Math.max(0, [...el.parentElement!.children].filter((x) => x.className === el.className || x.tagName === "LI").indexOf(el));
const go = (field: string) => { stage.close(); focusField(field); };
const SPOTS: Spot[] = [
  [".hero .buttons, .hero .phone-links", "These buttons can’t be changed yet", () => toast("These buttons can be changed once the church has decided what they should say.")],
  [".hero .subtitle", "Change this line", () => go("line")],
  ["#hero", "Change the photos", () => go("opening")],
  ["#mission", "Change the mission", () => go("mission")],
  ["#who-we-are .head", "Change this sentence", () => go("who.lead")],
  ["#who-we-are .item", "Change this text", (el) => go(`who.${nth(el)}.text`)],
  ["#who-we-are .venn", "Change the circles", (el, e) => { const r = el.getBoundingClientRect(); go(`who.${e.clientY - r.top < r.height * 0.5 ? 0 : e.clientX - r.left < r.width / 2 ? 1 : 2}.tagline`); }],
  ["#churches [data-church]", "Change this church", (el) => go(`churches.${el.dataset.church}.tagline`)],
  ["#churches", "Change this line", () => go("churches.line")],
  ["#ministries .grid li", "Change this circle", (el) => go(`ministries.${nth(el)}.label`)],
  ["#ministries .verse", "Change the verse", () => go("ministries.verse")],
  ["#ministries", "Change the ministries", () => go("ministries")],
  ["#events", "Events are in the calendar", () => toast("Events are changed in the calendar.", { label: "Open the calendar", href: "/admin/calendar/" })],
];
const stage = startStage(SPOTS, ed.save);

/* ---------- the sheet ---------- */
function render() {
  const d = draft, m = d.ministries, move = mover(d.slides), turn = mover(m.items), rest = data.pages.filter((p) => !m.items.some((x) => x.href === p.href));
  const drawing = (x: (typeof m.items)[number], i: number) => {
    const svg = () => `<svg viewBox="0 0 48 48" aria-hidden="true">${MINISTRY_ICONS[x.icon].draw}</svg>`, pic = h("span", { class: "drawing" });
    pic.innerHTML = svg();
    return h("div", { class: "draw" }, pic, select(`ministries.${i}.icon`, `${x.label}: drawing`, x.icon, Object.entries(MINISTRY_ICONS).map(([k, v]) => [k, v.name] as const), (v) => { x.icon = v as typeof x.icon; pic.innerHTML = svg(); }));
  };
  draw([
    section("opening", "Opening",
      text(d, "line", "line", "Line under the church’s name", { max: 120 }),
      table("photos", ["", "Photo", "It shows", ""], d.slides.map((s, i) => ({ drag: { n: i, move }, cells: [
        String(i + 1), photo(`photo ${i + 1}`, s.photo, `slides.${i}`, (id) => { s.photo = id; }, { focus: { get: () => s.focus, set: (v) => { s.focus = v; } } }), h("p", {}, thumb(s.photo)?.alt ?? ""),
        order(i, d.slides.length, move, `photo of ${thumb(s.photo)?.alt ?? s.photo}`, () => change("Photo taken out of the opening.", () => { d.slides.splice(i, 1); }))] }))),
      wrong("slides"),
      d.slides.length < 8 ? add("Add a photo", () => choosePhoto(data.photos, "", (n) => { d.slides.push({ photo: n.id, focus: "" }); touch(); render(); })) : null),
    section("mission", "Mission", text(d, "mission", "mission", "Mission statement", { rows: 3, max: 1000, hint: "Also on the About page." })),
    section("who", "Who we are",
      text(d.who, "lead", "who.lead", "Opening sentence", { rows: 1, max: 160 }),
      table("who", ["Circle", "Line in the circle", "Heading", "Text"], d.who.items.map((x, i) => ({ cells: [h("b", {}, x.title),
        cell(x, "tagline", `who.${i}.tagline`, `${x.title}: line in the circle`, { max: 34 }), cell(x, "heading", `who.${i}.heading`, `${x.title}: heading`, { max: 60 }), cell(x, "text", `who.${i}.text`, `${x.title}: text`, { max: 600 })] })))),
    section("churches", "Churches",
      text(d.churches, "line", "churches.line", "Line under the title", { max: 120 }),
      table("churches", ["Church", "Photo", "Short description", "Practical line 1", "Practical line 2"], (["espoo", "helsinki"] as const).map((k) => {
        const c = d.churches[k], name = k === "espoo" ? "Espoo" : "Helsinki";
        return { cells: [h("b", {}, name), photo(name, c.photo, `churches.${k}.photo`, (id) => { c.photo = id; }, { round: true }),
          cell(c, "tagline", `churches.${k}.tagline`, `${name}: short description`), cell(c.details, 0, `churches.${k}.0`, `${name}: practical line 1`), cell(c.details, 1, `churches.${k}.1`, `${name}: practical line 2`)] };
      })),
      note("The time and address of each service are on the ", h("a", { href: "/admin/church/espoo/" }, "Espoo"), " and ", h("a", { href: "/admin/church/helsinki/" }, "Helsinki"), " sheets.")),
    section("ministries", "Ministries",
      table("ministries", ["", "Photo", "Name", "When", "Drawing", "Opens", ""], m.items.map((x, i) => ({ drag: { n: i, move: turn }, cells: [String(i + 1), photo(x.label || `circle ${i + 1}`, x.photo, `ministries.${i}.photo`, (id) => { x.photo = id; }, { round: true, remove: true }),
        cell(x, "label", `ministries.${i}.label`, "Name", { max: 28 }), cell(x, "when", `ministries.${i}.when`, `${x.label}: when`, { max: 24, placeholder: "Fridays" }), drawing(x, i),
        select(`ministries.${i}.href`, `${x.label}: the page it opens`, x.href, [...data.pages.map((p) => [p.href, p.label] as const), ["", "No page"] as const], (v) => { x.href = v; }),
        order(i, m.items.length, turn, x.label || "new ministry", () => change(`${x.label || "New ministry"} taken off Home.`, () => { m.items.splice(i, 1); }))] }))),
      wrong("ministries"),
      m.items.length < 15 ? row("Add a ministry", h("select", { id: "f-more", "aria-label": "Add a ministry to Home", onchange: (e: Event) => {
          const v = (e.target as HTMLSelectElement).value, p = data.pages.find((x) => x.href === v);
          m.items.push(p ? { ...p } : { label: "", when: "", photo: "", icon: "star", href: "" }); touch(); render(); focusField(`ministries.${m.items.length - 1}.label`);
        } }, h("option", { value: "" }, "Choose"), ...rest.map((p) => h("option", { value: p.href }, p.label)), h("option", { value: "new" }, "A new one"))) : null,
      text(m, "verse", "ministries.verse", "Bible verse", { rows: 2, max: 300 }), text(m, "ref", "ministries.ref", "Where it is from", { max: 60, placeholder: "1 Corinthians 12:27" }),
      row("Photo behind this part", photo("behind the ministries", m.photo, "ministries.photo", (id) => { m.photo = id; }))),
  ], goBack(ed));
}
render();
ed.showState();
