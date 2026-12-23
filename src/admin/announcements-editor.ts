/** The Announcements editor: the opening, the coming events (from the calendar) and the standing notices, beside the real page. */
import type { AnnouncementsDraft } from "./announcements";
import type { FieldProblem } from "./content";
import type { PhotoChoice } from "./photos";
import { startStage, type Spot } from "./stage";
import { studioTools, type Part as Tab } from "./studio";
import { button, h, pageData, startEditor, tool, whoFor } from "./ui";

const data = pageData<{ draft: AnnouncementsDraft; version: number; live: boolean; changed: boolean; today: string; photos: PhotoChoice[]; pages: [string, string][]; events: { name: string; when: string; church: string }[] }>();
let draft = data.draft, problems: FieldProblem[] = [];

const TABS = {
  notices: { name: "Notices", icon: "bell", about: "Things without a date, like a weekly group." },
  events: { name: "Events", icon: "calendar", about: "These come from the calendar by themselves." },
  opening: { name: "Opening", icon: "photo", about: "The photo and words at the top." },
} satisfies Record<string, Tab>;
type Part = keyof typeof TABS;
const at = { part: "notices" as Part, notice: -1 };
/** Notices visitors see today, in order. */
const showing = () => draft.notices.filter((n) => !n.until || n.until >= data.today);

const ed = startEditor<AnnouncementsDraft>({
  url: "/admin/api/content/announcements/",
  get: () => draft, set: (d) => { draft = d; },
  version: data.version, live: data.live, changed: data.changed, fresh: "This is what the site shows now.",
  render: () => render(),
  refresh: () => stage.refresh(),
  problems: (l) => {
    problems = l as FieldProblem[];
    const [a, n] = problems[0]?.field.split(".") ?? [];
    if (a === "notices") { at.part = "notices"; at.notice = Number(n); } else if (a) at.part = "opening";
  },
  published: () => ({ text: "Published. Visitors see it now.", href: "/announcements/" }),
});
const { form, touch, change, toast } = ed;

/* ---------- the page ---------- */
const ROW = '[data-notes] li[data-kind="notice"]';
const rows = (doc = stage.doc()) => [...(doc?.querySelectorAll<HTMLElement>(ROW) ?? [])];
const calendar = () => toast("Events are changed in the calendar.", { label: "Open the calendar", href: "/admin/calendar/" });
const SPOTS: Spot[] = [
  [".photo-hero .line", "Change this line", () => go("opening", "line")],
  [".photo-hero", "Change the photo", () => go("opening")],
  ["#notices .sh", "Change this line", () => go("opening", "series")],
  [ROW, "Change this notice", (el) => { at.notice = draft.notices.indexOf(showing()[rows(el.ownerDocument).indexOf(el)]!); go("notices", `notices.${at.notice}.title`); }],
  ['[data-notes] li[data-kind="event"]', "This is in the calendar", calendar],
  ["#notices .sundays li", "The service time is on the church’s page", (el) => { const s = el.querySelector("a")!.getAttribute("href")!.replaceAll("/", ""); toast("Service times are changed on the church’s own page.", { label: "Open its page", href: `/admin/church/${s}/` }); }],
];
const stage = startStage(SPOTS, (d) => settle(d));
const page = (selector: string) => stage.doc()?.querySelector<HTMLElement>(selector) ?? null;
/** The open notice on the page. */
const row = () => rows()[showing().indexOf(draft.notices[at.notice]!)] ?? null;
function settle(doc = stage.doc()) {
  if (!doc) return;
  doc.querySelectorAll("[data-editing]").forEach((x) => x.removeAttribute("data-editing"));
  (at.part === "opening" ? doc.querySelector("#top") : at.part === "notices" ? rows(doc)[showing().indexOf(draft.notices[at.notice]!)] : null)?.setAttribute("data-editing", "");
}
function go(part: Part, field?: string) { at.part = part; render(); settle(); focusField(field); }

/* ---------- the form ---------- */
const { error, text, focusPick, changePhoto, draggable, drawPanel, focusField } = studioTools({ form, photos: data.photos, problems: () => problems, page, touch, render: () => render() });

function link(n: number, k: number) {
  const links = draft.notices[n]!.links, l = links[k]!, own = data.pages.some(([, to]) => to === l.href);
  return h("div", { class: "link-edit" },
    h("div", { class: "field" }, h("label", { for: `link-${k}` }, "Link to"),
      h("select", { id: `link-${k}`, onchange: (e: Event) => {
        const to = (e.target as HTMLSelectElement).value, p = data.pages.find((x) => x[1] === to);
        Object.assign(l, p ? { label: p[0], href: p[1] } : { label: "", href: "https://" });
        touch(); render(); document.getElementById(`link-${k}`)!.focus();
      } }, ...data.pages.map(([name, to]) => h("option", { value: to, selected: to === l.href }, name)), h("option", { value: "", selected: !own }, "Another website…"))),
    own ? null : text(l, "href", `notices.${n}.links.${k}.href`, "Web address", { max: 400, placeholder: "https://" }),
    text(l, "label", `notices.${n}.links.${k}.label`, "Words on the link", { max: 40, placeholder: "Sign up" }),
    h("div", { class: "tools" }, tool("bin", "Remove link", () => change("Link removed.", () => { links.splice(k, 1); }))));
}

function notices() {
  const list = draft.notices;
  const move = (from: number, to: number) => { list.splice(to, 0, ...list.splice(from, 1)); at.notice = to; touch(); render(); };
  return [
    h("ol", { class: "steps steps--notices" }, ...list.map((n, i) => {
      const open = i === at.notice, gone = !!n.until && n.until < data.today;
      const label = h("span", {}, n.title || "New notice"), when = h("small", {}, gone ? "No longer shows" : n.when);
      const typed = (key: "title" | "when" | "text", name: string, o: object) => {
        const f = text(n, key, `notices.${i}.${key}`, name, o);
        f.addEventListener("input", () => { const el = row()?.querySelector({ title: "h3", when: ".when", text: "h3 + p" }[key]); if (el) el.textContent = n[key]; label.textContent = n.title || "New notice"; if (!gone) when.textContent = n.when; });
        return f;
      };
      return h("li", { class: `${open ? "is-open" : ""}${gone ? " is-gone" : ""}`, ...draggable("notice", i, move), ...(open && { draggable: "false" }) },
        h("button", { type: "button", "aria-expanded": String(open), onclick: () => { at.notice = open ? -1 : i; render(); settle(); if (!open) { const r = row(); if (r) stage.show(`#${CSS.escape(r.id)}`); } form.querySelectorAll<HTMLElement>(".steps li > button")[i]?.focus(); } }, h("span", { class: "nt" }, label, when)),
        open ? h("div", { class: "step-body" },
          typed("title", "Title", { max: 120, placeholder: "Friday Night Youth" }),
          typed("when", "When", { max: 60, placeholder: "Every Friday" }),
          typed("text", "Text", { rows: 4, max: 600 }),
          whoFor(n.church, (k) => { n.church = k; touch(); }),
          text(n, "until", `notices.${i}.until`, "Take it off after", { type: "date", hint: "Leave it empty to keep it on the page." }),
          ...n.links.map((_, k) => link(i, k)),
          h("div", { class: "tools tools--row" }, n.links.length < 3 ? button("+ Add a link", () => { n.links.push({ label: data.pages[0]![0], href: data.pages[0]![1] }); touch(); render(); document.getElementById(`link-${n.links.length - 1}`)!.focus(); }, "chip") : null),
          h("div", { class: "tools" },
            button("↑", () => move(i, i - 1), "icon", { disabled: i === 0, "aria-label": "Move this notice up" }), button("↓", () => move(i, i + 1), "icon", { disabled: i === list.length - 1, "aria-label": "Move this notice down" }),
            tool("bin", "Remove", () => change(`Removed “${n.title || "New notice"}”.`, () => { list.splice(i, 1); at.notice = -1; })))) : null);
    })),
    list.length < 40 ? h("div", {}, button("+ Add a notice", () => { list.unshift({ title: "", text: "", when: "", until: "", church: "both", links: [] }); at.notice = 0; touch(); render(); focusField("notices.0.title"); }, "btn")) : null,
    h("p", { class: "aside" }, "Something on one day, like a party or a breakfast, is an event: add it in the calendar and it shows here too."),
  ];
}

function body(): (Node | null)[] {
  switch (at.part) {
    case "notices": return notices();
    case "events": return [
      ...(data.events.length ? data.events.map((e) => h("p", { class: `coming is-${e.church}` }, h("b", {}, e.name), h("small", {}, e.when))) : [h("p", {}, "Nothing is planned in the next eight weeks.")]),
      h("div", {}, h("a", { class: "btn", href: "/admin/calendar/" }, "Open the calendar")),
      h("p", { class: "aside" }, "Events of the next eight weeks show here, soonest first, and leave when their day has passed.")];
    case "opening": return [
      h("div", { class: "slide-edit" }, focusPick(draft.photo, () => draft.focus, (v) => { draft.focus = v; }, () => page(".photo-hero .bg")),
        h("div", { class: "tools" }, changePhoto("Change photo", draft.photo, (id) => { draft.photo = id; draft.focus = ""; })), h("small", {}, "Put the ring on what matters most, so it stays in view.")),
      error("photo") ? h("p", { class: "err" }, error("photo")!) : null,
      text(draft, "line", "line", "Line on the photo", { max: 120, on: ".photo-hero .line" }),
      text(draft, "series", "series", "Line beside “What’s on”", { max: 160, on: "#notices .sh p", hint: "For example the sermon series. It can be empty." })];
  }
}
function render() {
  drawPanel<Part>(TABS, at.part, (k) => { go(k); stage.show(k === "opening" ? "#top" : "#notices"); }, body(),
    ed.isLive() ? h("section", { class: "danger" }, button("Go back to what is on the site", () => void ed.act("discard", "Throw away the changes you have not published?"))) : null);
}
render();
ed.showState();
