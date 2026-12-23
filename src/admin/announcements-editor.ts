/** The Announcements editor: the opening, the standing notices, and the coming events (which come from the calendar). */
import type { AnnouncementsDraft } from "./announcements";
import { book, goBack } from "./book";
import type { FieldProblem } from "./content";
import type { PhotoChoice } from "./photos";
import { startStage, type Spot } from "./stage";
import { button, h, pageData, startEditor } from "./ui";

const data = pageData<{ draft: AnnouncementsDraft; version: number; live: boolean; changed: boolean; today: string; photos: PhotoChoice[]; pages: [string, string][]; events: { name: string; when: string; church: string }[] }>();
let draft = data.draft, problems: FieldProblem[] = [];
/** The notice whose links and last day are open. */
let more: AnnouncementsDraft["notices"][number] | null = null;
/** Notices visitors see today, in order. */
const showing = () => draft.notices.filter((n) => !n.until || n.until >= data.today);

const ed = startEditor<AnnouncementsDraft>({
  url: "/admin/api/content/announcements/",
  get: () => draft, set: (d) => { draft = d; more = null; },
  version: data.version, live: data.live, changed: data.changed, fresh: "Same as the site",
  render: () => render(),
  refresh: () => stage.refresh(),
  problems: (l) => {
    problems = l as FieldProblem[];
    if (problems.length) stage.close();
    const link = problems.map((p) => /^notices\.(\d+)\.links/.exec(p.field)).find(Boolean);
    if (link) more = draft.notices[Number(link[1])]!;
  },
  published: () => ({ text: "Published. Visitors see it now.", href: "/announcements/" }),
});
const { form, touch, change, toast } = ed;
const { text, cell, select, row, photo, order, mover, table, section, add, note, draw, focusField } = book({ form, photos: data.photos, problems: () => problems, touch, render: () => render() });

/* ---------- the page ---------- */
const ROW = '[data-notes] li[data-kind="notice"]';
const go = (field: string) => { stage.close(); focusField(field); };
const SPOTS: Spot[] = [
  [".photo-hero .line", "Change this line", () => go("line")],
  [".photo-hero", "Change the photo", () => go("photo")],
  ["#notices .sh", "Change this line", () => go("series")],
  [ROW, "Change this notice", (el) => go(`notices.${draft.notices.indexOf(showing()[[...el.ownerDocument.querySelectorAll(ROW)].indexOf(el)]!)}.title`)],
  ['[data-notes] li[data-kind="event"]', "This is in the calendar", () => toast("Events are changed in the calendar.", { label: "Open the calendar", href: "/admin/calendar/" })],
  ["#notices .sundays li", "The service time is on the church’s sheet", (el) => { const s = el.querySelector("a")!.getAttribute("href")!.replaceAll("/", ""); toast("Service times are changed on the church’s own sheet.", { label: "Open it", href: `/admin/church/${s}/` }); }],
];
const stage = startStage(SPOTS, ed.save);

/* ---------- the sheet ---------- */
const FOR = [["both", "Both"], ["espoo", "Espoo"], ["helsinki", "Helsinki"]] as const;
/** Under an open notice: the day it comes off, and its links. */
function details(n: AnnouncementsDraft["notices"][number], i: number) {
  return h("div", {},
    text(n, "until", `notices.${i}.until`, "Take it off after", { type: "date", hint: "Leave it empty to keep it on the page." }),
    ...n.links.flatMap((l, k) => {
      const own = data.pages.some(([, to]) => to === l.href), id = `notices.${i}.links.${k}`;
      return [row(`Link ${k + 1}`, select(`${id}.to`, `Link ${k + 1} goes to`, own ? l.href : "", [...data.pages.map(([name, to]) => [to, name] as const), ["", "Another website"] as const], (to) => {
          const p = data.pages.find((x) => x[1] === to); Object.assign(l, p ? { label: p[0], href: p[1] } : { label: "", href: "https://" }); render();
        }), button("Remove", () => change("Link removed.", () => { n.links.splice(k, 1); }), "link", { "aria-label": `Remove link ${k + 1}` })),
        ...(own ? [] : [text(l, "href", `${id}.href`, "Web address", { max: 400, placeholder: "https://" })]),
        text(l, "label", `${id}.label`, "Words on the link", { max: 40, placeholder: "Sign up" })];
    }),
    n.links.length < 3 ? add("Add a link", () => { n.links.push({ label: data.pages[0]![0], href: data.pages[0]![1] }); touch(); render(); focusField(`notices.${i}.links.${n.links.length - 1}.to`); }) : null);
}
function render() {
  const d = draft, move = mover(d.notices);
  draw([
    section("notices", "Notices",
      note("Things without a date, like a weekly group. Something on one day, like a party, is an event: add it in the ", h("a", { href: "/admin/calendar/" }, "calendar"), " and it shows here by itself."),
      table("notices", ["", "Title", "When", "Text", "For", ""], d.notices.map((n, i) => {
        const gone = !!n.until && n.until < data.today, name = n.title || "new notice";
        return { cls: gone ? "gone" : "", drag: { n: i, move }, cells: [String(i + 1),
          h("div", {}, cell(n, "title", `notices.${i}.title`, "Title", { max: 120, placeholder: "Friday Night Youth" }), gone ? h("small", {}, "No longer shows") : null),
          cell(n, "when", `notices.${i}.when`, `When: ${name}`, { max: 60, placeholder: "Every Friday" }), cell(n, "text", `notices.${i}.text`, `Text: ${name}`, { max: 600 }),
          select(`notices.${i}.church`, `Who is it for: ${name}`, n.church, FOR, (v) => { n.church = v as typeof n.church; }),
          order(i, d.notices.length, move, name, () => change(`Removed “${n.title || "New notice"}”.`, () => { d.notices.splice(i, 1); }),
            button(more === n ? "Close" : `Links${n.links.length ? ` (${n.links.length})` : ""}`, () => { more = more === n ? null : n; render(); }, "link", { id: `more-${i}`, "aria-expanded": String(more === n), "aria-label": `${more === n ? "Close" : "Links and last day"}: ${name}` }))],
          more: more === n ? details(n, i) : null };
      })),
      d.notices.length < 40 ? add("Add a notice", () => { d.notices.push({ title: "", text: "", when: "", until: "", church: "both", links: [] }); touch(); render(); focusField(`notices.${d.notices.length - 1}.title`); }) : null),
    section("opening", "Opening", row("Photo", photo("at the top", d.photo, "photo", (id) => { d.photo = id; }, { focus: { get: () => d.focus, set: (v) => { d.focus = v; } } })),
      text(d, "line", "line", "Line on the photo", { max: 120 }), text(d, "series", "series", "Line beside “What’s on”", { max: 160, hint: "For example the sermon series. It can be empty." })),
    section("events", "Coming events", data.events.length ? table("events", ["Event", "When", "For"], data.events.map((e) => ({ cells: [h("p", {}, e.name), h("p", {}, e.when), h("p", {}, FOR.find(([k]) => k === e.church)![1])] }))) : note("Nothing is planned in the next eight weeks."),
      note("From the ", h("a", { href: "/admin/calendar/" }, "calendar"), ". An event leaves by itself when its day has passed.")),
  ], goBack(ed));
}
render();
ed.showState();
