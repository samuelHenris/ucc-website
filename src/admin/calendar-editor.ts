/** The calendar: events on Home, the church pages and the ministry pages. */
import type { CalendarDraft, FieldProblem } from "./content";
import { button, h, pageData, problemBox, startEditor, textField } from "./ui";

type Ev = CalendarDraft["events"][number];
const data = pageData<{ draft: CalendarDraft; version: number; live: boolean; changed: boolean; today: string; ministries: { slug: string; name: string }[] }>();
let draft = data.draft, problems: FieldProblem[] = [];
/** The event being edited stays open while the list is drawn again. */
let open: Ev | null = null;
const ed = startEditor<CalendarDraft>({
  url: "/admin/api/content/calendar/",
  get: () => draft, set: (d) => { draft = d; open = null; },
  version: data.version, live: data.live, changed: data.changed, fresh: "This is what the site shows now.",
  render: () => render(),
  problems: (l) => { problems = l as FieldProblem[]; if (problems[0]) open = draft.events[Number(problems[0].field.split(".")[0])] ?? null; },
  published: () => ({ text: "Published. Visitors see it now.", href: "/#events" }),
});
const { form, touch, change } = ed;
const WHERE = { both: "Both churches", espoo: "Espoo", helsinki: "Helsinki" } as const;
const day = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", ...(iso.slice(0, 4) !== data.today.slice(0, 4) && { year: "numeric" }) }) : "No date yet");

function row(e: Ev) {
  const i = draft.events.indexOf(e), name = e.name || "New event";
  const f = (key: "name" | "date" | "start" | "end" | "place", label: string, o: { type?: string; hint?: string; max?: number; placeholder?: string } = {}) =>
    textField({ id: `${i}.${key}`, label, value: e[key], set: (v) => { e[key] = v; touch(); }, error: problems.find((p) => p.field === `${i}.${key}`)?.message, ...o });
  const pick = (id: string, label: string, value: string, options: [string, string][], set: (v: string) => void, hint?: string) =>
    h("div", { class: "field" }, h("label", { for: id }, label), h("select", { id, onchange: (x: Event) => { set((x.target as HTMLSelectElement).value); touch(); } }, ...options.map(([v, l]) => h("option", { value: v, selected: v === value }, l))), hint ? h("small", {}, hint) : null);
  const sum = h("summary", {}, h("span", { class: "ev-day" }, day(e.date)), h("b", {}, name), h("span", { class: "ev-more" }, [e.start, WHERE[e.church]].filter(Boolean).join(" · ")));
  const box = h("details", { class: "ev", open: e === open }, sum,
    f("name", "Name", { max: 120 }),
    h("div", { class: "three" }, f("date", "Date", { type: "date" }), f("start", "Starts", { type: "time" }), f("end", "Ends", { type: "time" })),
    f("place", "Place", { max: 160, placeholder: "UCC Offices" }),
    h("div", { class: "two" },
      pick(`c-${i}`, "Who is it for?", e.church, Object.entries(WHERE), (v) => { e.church = v as Ev["church"]; }, "Decides which church page shows it."),
      pick(`m-${i}`, "Ministry", e.ministry, [["", "None"], ...data.ministries.map((m): [string, string] => [m.slug, m.name])], (v) => { e.ministry = v; }, "Also shows it on that ministry’s page.")),
    h("div", { class: "quick" },
      button("Make a copy a week later", () => {
        const d = new Date(`${e.date || data.today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 7);
        change(`Copied “${name}” to the week after.`, () => { open = { ...structuredClone(e), date: d.toISOString().slice(0, 10) }; draft.events.push(open); });
      }), button("Remove this event", () => change(`Removed “${name}”.`, () => { open = null; draft.events.splice(draft.events.indexOf(e), 1); }))));
  box.addEventListener("toggle", () => { if (box.open) open = e; else if (open === e) { open = null; if (ed) render(); } });
  return box;
}

function render() {
  const sorted = [...draft.events].sort((a, b) => (a.date || "0").localeCompare(b.date || "0") || a.start.localeCompare(b.start));
  const coming = sorted.filter((e) => !e.date || e.date >= data.today || e === open), past = sorted.filter((e) => !coming.includes(e)).reverse();
  form.replaceChildren(
    problemBox(problems.map((p) => p.message)) || "",
    h("div", {}, button("+ Add an event", () => {
      open = { name: "", date: "", start: "", end: "", place: "", church: "both", ministry: "" };
      draft.events.push(open); touch(); render();
      form.querySelector<HTMLElement>(".ev[open] input")?.focus();
    }, "btn")),
    h("section", { class: "card" }, h("h2", {}, "Coming up"),
      h("p", {}, "Home shows up to six events from the next four weeks. An event leaves the site by itself when its day has passed."),
      coming.length ? h("div", { class: "evs" }, ...coming.map(row)) : h("p", {}, "Nothing planned yet.")),
    past.length ? h("section", { class: "card" }, h("details", {}, h("summary", {}, `Past events (${past.length})`), h("div", { class: "evs" }, ...past.map(row)))) : "",
    ed.isLive() ? h("section", { class: "danger" }, button("Go back to what is on the site", () => void ed.act("discard", "Throw away the changes you have not published?"))) : "",
  );
}
render();
ed.showState();
