/** The Espoo and Helsinki editor: every part of the church's page on one sheet. */
import { book, goBack } from "./book";
import type { ChurchDraft, Greeters, Slug } from "./church";
import type { FieldProblem } from "./content";
import type { PhotoChoice } from "./photos";
import { startStage, type Spot } from "./stage";
import { button, h, pageData, startEditor } from "./ui";

const data = pageData<{ slug: Slug; name: string; draft: ChurchDraft; version: number; live: boolean; changed: boolean; photos: PhotoChoice[]; ministries: { slug: string; name: string; thumb: string }[]; staff: Greeters }>();
let draft = data.draft, problems: FieldProblem[] = [];

const ed = startEditor<ChurchDraft>({
  url: `/admin/api/content/${data.slug}/`,
  get: () => draft, set: (d) => { draft = d; },
  version: data.version, live: data.live, changed: data.changed, fresh: "Same as the site",
  render: () => render(),
  refresh: () => stage.refresh(),
  problems: (l) => { problems = l as FieldProblem[]; if (problems.length) stage.close(); },
  published: () => ({ text: "Published. Visitors see it now.", href: `/${data.slug}/` }),
});
const { form, touch, change, toast } = ed;
const { text, cell, row, photo, order, mover, table, section, add, note, draw, focusField, wrong } = book({ form, photos: data.photos, problems: () => problems, touch, render: () => render() });

/* ---------- the page ---------- */
const nth = (el: Element) => [...el.parentElement!.children].indexOf(el);
const go = (field: string) => { stage.close(); focusField(field); };
const SPOTS: Spot[] = [
  [".photo-hero .line", "Change this line", () => go("line")],
  [".photo-hero .k", "Change the time and place", () => go("time")],
  [".photo-hero", "Change the photo", () => go("hero")],
  ["#about .sh", "Change this line", () => go("aboutLine")],
  ["#about .facts > div", "Change this", (el) => go(["time", "venue", "hereTitle"][nth(el)] ?? "time")],
  ["#about .more", "Change the directions", () => go("directions")],
  ["#about .lead", "Change this sentence", () => go("lead")],
  ["#about", "Change the text", () => go("about")],
  ["#visit .steps li", "Change this step", (el) => go(`visit.${nth(el)}.title`)],
  ["#visit", "Change the photo and steps", () => go("visitPhoto")],
  ["#this-sunday", "Change the picture", () => go("live")],
  ["#ministries", "Change the ministries", () => go("ministries")],
  ["#events", "Events are in the calendar", () => toast("Events are changed in the calendar.", { label: "Open the calendar", href: "/admin/calendar/" })],
  [".footer .stop", "Change the time and place", (el) => { if (el.querySelector(`a[href="/${data.slug}/"]`)) go("time"); else toast("This is the other church.", { label: "Open its sheet", href: `/admin/church/${data.slug === "espoo" ? "helsinki" : "espoo"}/` }); }],
];
const stage = startStage(SPOTS, ed.save);

/* ---------- the sheet ---------- */
function render() {
  const d = draft, step = mover(d.visit), turn = mover(d.ministries), of = (s: string) => data.ministries.find((m) => m.slug === s);
  // The staff show until somebody changes something here; from then on the list is the church's own.
  const team = d.greeters ?? structuredClone(data.staff), keep = () => { d.greeters = team; }, move = mover(team.people), swap = (from: number, to: number) => { keep(); move(from, to); };
  const others = data.ministries.filter((m) => !d.ministries.includes(m.slug));
  const framed = (key: "hero" | "live", f: "heroFocus" | "liveFocus", label: string) => photo(label, d[key], key, (id) => { d[key] = id; }, { focus: { get: () => d[f], set: (v) => { d[f] = v; } } });
  draw([
    section("opening", "Opening", row("Photo", framed("hero", "heroFocus", "at the top")), text(d, "line", "line", "Line on the photo", { max: 120 })),
    section("when", "Time and place",
      note("Change it here once and it changes on the whole site. A Sunday you have already started keeps its own time."),
      text(d, "time", "time", "Sundays at", { type: "time" }), text(d, "area", "area", "Part of town", { max: 40, placeholder: "Matinkylä" }),
      text(d, "venue", "venue", "Building", { max: 80, hint: "Leave it empty if the street says enough." }),
      text(d, "address", "address", "Address", { max: 120, placeholder: "Street 1, 00100 Helsinki", hint: "The map on the Contact page follows it." }),
      text(d, "hereTitle", "hereTitle", "Nearest stop", { max: 60 }), text(d, "hereNote", "hereNote", "How far it is", { max: 120 }),
      text(d, "directions", "directions", "Directions", { rows: 3, max: 1500, hint: "One on each line. They show on the Contact page." })),
    section("words", "About", text(d, "aboutLine", "aboutLine", "Short line", { max: 120 }), text(d, "lead", "lead", "Opening sentence", { rows: 1, max: 400 }),
      text(d, "about", "about", "Text", { rows: 4, max: 3000, hint: "Leave an empty line to start a new paragraph." })),
    section("visit", "First visit", row("Photo", photo("your first visit", d.visitPhoto, "visitPhoto", (id) => { d.visitPhoto = id; }, { round: true })),
      table("visit", ["", "What to know", "A little more", ""], d.visit.map((v, i) => ({ drag: { n: i, move: step }, cells: [String(i + 1),
        cell(v, "title", `visit.${i}.title`, "What to know", { max: 90 }), cell(v, "note", `visit.${i}.note`, "A little more", { max: 160 }),
        order(i, d.visit.length, step, v.title || "new step", d.visit.length > 3 ? () => change("Step removed.", () => { d.visit.splice(i, 1); }) : undefined)] }))),
      wrong("visit"),
      d.visit.length < 5 ? add("Add a step", () => { d.visit.push({ title: "", note: "" }); touch(); render(); focusField(`visit.${d.visit.length - 1}.title`); }) : null),
    section("watch", "Watch live", row("Picture", framed("live", "liveFocus", "beside the livestream")), note("This picture is also behind the top of the bulletin, unless a Sunday has its own. The link to each Sunday’s stream is on that Sunday’s sheet.")),
    section("greeters", "Welcome team",
      note("On the bulletin, under “First time at UCC?”, so visitors know who to look for. The first three show. Only add people who have said yes."),
      team.people.length ? table("greeters", ["", "Photo", "Name", ""], team.people.map((t, i) => ({ drag: { n: i, move: swap }, cells: [String(i + 1),
        photo(t.name || "new person", t.photo, `greeters.${i}.photo`, (id) => { t.photo = id; keep(); }, { round: true, remove: true, focus: { get: () => t.focus, set: (v) => { t.focus = v; keep(); } } }),
        cell(t, "name", `greeters.${i}.name`, "Name", { max: 60, placeholder: "First and last name", then: keep }),
        order(i, team.people.length, swap, t.name || "new person", () => change(`Removed ${t.name || "the new person"}.`, () => { keep(); team.people.splice(i, 1); }))] }))) : note("Nobody is on the list, so the card shows no faces."),
      team.people.length < 12 ? add("Add a person", () => { keep(); team.people.push({ name: "", photo: "", focus: "" }); touch(); render(); focusField(`greeters.${team.people.length - 1}.name`); }) : null,
      team.people.length ? text(team, "note", "greeters.note", "Words under the names", { max: 60, placeholder: "from the welcome team", then: keep }) : null,
      d.greeters ? note("You have your own list here. ", button("Show the church staff instead", () => change("The church staff show again.", () => { delete d.greeters; }), "link")) : null),
    section("ministries", "Ministries on this page",
      table("ministries", ["", "Ministry", ""], d.ministries.map((s, i) => ({ drag: { n: i, move: turn }, cells: [String(i + 1), h("div", { class: "photo round" }, h("img", { src: of(s)?.thumb ?? "", alt: "" }), h("b", {}, of(s)?.name ?? s)),
        order(i, d.ministries.length, turn, of(s)?.name ?? s, () => change(`${of(s)?.name ?? "It"} taken off this page.`, () => { d.ministries.splice(i, 1); }))] }))),
      wrong("ministries"),
      others.length ? row("Not on this page", h("div", { class: "picks" }, ...others.map((m) => button(`Add ${m.name}`, () => { d.ministries.push(m.slug); touch(); render(); }, "link")))) : null),
  ], goBack(ed));
}
render();
ed.showState();
