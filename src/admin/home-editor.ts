/** The Home page editor, in the order of the page itself. */
import type { FieldProblem, HomeDraft } from "./content";
import { choosePhoto, type PhotoChoice } from "./photos";
import { button, card, h, pageData, problemBox, startEditor, textField } from "./ui";

const data = pageData<{ draft: HomeDraft; version: number; live: boolean; changed: boolean; photos: PhotoChoice[] }>();
let draft = data.draft, problems: FieldProblem[] = [];
const ed = startEditor<HomeDraft>({
  url: "/admin/api/content/home/",
  get: () => draft, set: (d) => { draft = d; },
  version: data.version, live: data.live, changed: data.changed, fresh: "This is what the site shows now.",
  render: () => render(),
  problems: (l) => { problems = l as FieldProblem[]; },
  published: () => ({ text: "Published. Visitors see it now.", href: "/" }),
});
const { form, touch, change } = ed;

const error = (id: string) => problems.find((p) => p.field === id)?.message;
const thumb = (id: string) => data.photos.find((p) => p.id === id);
/** A text box for obj[key]. */
const text = <T extends object, K extends keyof T>(obj: T, key: K, id: string, label: string, o: { hint?: string; rows?: number; max?: number; placeholder?: string } = {}) =>
  textField({ id, label, value: obj[key] as string, set: (v) => { (obj[key] as string) = v; touch(); }, error: error(id), ...o });
/** A part of the page: working in it brings that part into view in the preview. */
function part(title: string, anchor: string, ...kids: Parameters<typeof card>[1][]) {
  const c = card(title, ...kids);
  c.addEventListener("focusin", () => { if (seen !== anchor) { seen = anchor; ed.frame?.contentDocument?.getElementById(anchor)?.scrollIntoView({ behavior: "smooth" }); } });
  return c;
}
let seen = "";

function photoBox(label: string, id: string, field: string, set: (id: string) => void, round = false, optional = false) {
  const p = thumb(id);
  return h("div", { class: "photo-box" },
    h("span", { class: "photo-label" }, label),
    p ? h("img", { src: p.thumb, alt: p.alt, class: round ? "round" : undefined }) : h("span", { class: `no-photo${round ? " round" : ""}` }, "No photo"),
    h("div", {}, button(p ? "Change photo" : "Choose a photo", () => choosePhoto(data.photos, id, (n) => { set(n.id); touch(); render(); }), "link", { "aria-label": `${p ? "Change" : "Choose"} photo: ${label}`, "aria-invalid": error(field) ? "true" : undefined }),
      optional && p ? button("Remove", () => { set(""); touch(); render(); }, "link", { "aria-label": `Remove photo: ${label}` }) : null));
}

/** The opening photos: click a photo where the faces are, and that part stays in view on every screen. */
function slide(s: HomeDraft["slides"][number], i: number) {
  const p = thumb(s.photo), list = draft.slides;
  const [x, y] = (s.focus || "50% 50%").replace("center", "50%").split(" ").map((v) => parseInt(v)) as [number, number];
  const dot = h("i", { style: `left:${x}%;top:${y}%` });
  const put = (nx: number, ny: number) => {
    const c = (n: number) => Math.round(Math.min(100, Math.max(0, n)));
    s.focus = `${c(nx)}% ${c(ny)}%`; dot.style.left = `${c(nx)}%`; dot.style.top = `${c(ny)}%`; touch();
  };
  const now = () => s.focus ? s.focus.replace("center", "50%").split(" ").map((v) => parseInt(v)) as [number, number] : [50, 50];
  const name = p?.alt ?? `Photo ${i + 1}`;
  const move = (to: number) => { list.splice(to, 0, ...list.splice(i, 1)); touch(); render(); form.querySelectorAll<HTMLElement>(".slide-edit")[to]?.querySelector<HTMLElement>("button:not(:disabled)")?.focus(); };
  return h("li", { class: "slide-edit" },
    h("button", {
      type: "button", class: "focus-pick", "aria-label": `Part to keep in view: ${name}. Click the photo, or use the arrow keys.`,
      onclick: (e: MouseEvent) => { if (!e.detail) return; const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); put(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100); },
      onkeydown: (e: KeyboardEvent) => { const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (d) { e.preventDefault(); const [a, b] = now(); put(a + d[0]!, b + d[1]!); } },
    }, p ? h("img", { src: p.thumb, alt: "" }) : "", dot),
    h("div", { class: "tools" },
      button("←", () => move(i - 1), "icon", { disabled: i === 0, "aria-label": `Move earlier: ${name}` }),
      button("→", () => move(i + 1), "icon", { disabled: i === list.length - 1, "aria-label": `Move later: ${name}` }),
      button("Change", () => choosePhoto(data.photos, s.photo, (n) => { s.photo = n.id; s.focus = ""; touch(); render(); }), "link", { "aria-label": `Change: ${name}` }),
      button("✕", () => change("Photo taken out of the opening.", () => list.splice(i, 1)), "icon", { "aria-label": `Remove: ${name}` })));
}

function render() {
  const d = draft;
  const open = [...form.querySelectorAll<HTMLDetailsElement>("details[data-k]")].filter((x) => x.open).map((x) => x.dataset.k);
  const fold = (k: string, title: string, ...kids: Parameters<typeof card>[1][]) =>
    h("details", { class: "fold-edit", "data-k": k, open: open.includes(k) || problems.some((p) => p.field.startsWith(k)) }, h("summary", {}, title), ...kids);
  const churchPart = (s: "espoo" | "helsinki", name: string) => {
    const c = d.churches[s], k = `churches.${s}`;
    return fold(k, `UCC ${name}`,
      photoBox("Photo", c.photo, `${k}.photo`, (id) => { c.photo = id; }, true),
      text(c, "tagline", `${k}.tagline`, "Short description", { hint: "Also under the name on the church’s own page." }),
      text(c.details, 0, `${k}.0`, "Practical line 1"), text(c.details, 1, `${k}.1`, "Practical line 2"));
  };
  form.replaceChildren(
    problemBox(problems.map((p) => p.message)) || "",
    part("Opening", "hero",
      h("p", {}, "The photos change every 6 seconds. Click on a photo where the faces are, so they stay in view on every screen."),
      h("ul", { class: "slides-edit" }, ...d.slides.map(slide)),
      error("slides") ? h("p", { class: "err" }, error("slides")!) : null,
      d.slides.length < 8 ? h("div", {}, button("+ Add a photo", () => choosePhoto(data.photos, "", (n) => { d.slides.push({ photo: n.id, focus: "" }); touch(); render(); }), "chip")) : null,
      text(d, "line", "line", "Line under the church’s name", { max: 120 })),
    part("Our mission", "mission", text(d, "mission", "mission", "Mission statement", { rows: 5, max: 1000, hint: "Also on the About page. The words Christ, community and creation are highlighted by themselves." })),
    part("Who we are", "who-we-are",
      text(d.who, "lead", "who.lead", "Opening sentence", { rows: 2, max: 160 }),
      ...d.who.items.map((it, i) => fold(`who.${i}`, it.title,
        text(it, "tagline", `who.${i}.tagline`, "Short line inside the circle", { max: 34, hint: "Up to 34 letters, so it fits the circle." }),
        text(it, "heading", `who.${i}.heading`, "Heading", { max: 60 }), text(it, "text", `who.${i}.text`, "Text", { rows: 4, max: 600 })))),
    part("Our churches", "churches", text(d.churches, "line", "churches.line", "Line under the title", { max: 120 }), churchPart("espoo", "Espoo"), churchPart("helsinki", "Helsinki"),
      h("p", { class: "aside" }, "Service times and addresses will be edited with the church pages.")),
    part("Ministries", "ministries",
      photoBox("Background", d.ministries.photo, "ministries.photo", (id) => { d.ministries.photo = id; }),
      text(d.ministries, "verse", "ministries.verse", "Bible verse", { rows: 2, max: 300 }), text(d.ministries, "ref", "ministries.ref", "Where it is from", { max: 60, placeholder: "1 Corinthians 12:27" }),
      ...d.ministries.items.map((m, i) => fold(`ministries.${i}.`, m.label || `Circle ${i + 1}`,
        h("div", { class: "two" }, text(m, "label", `ministries.${i}.label`, "Name", { max: 28 }), text(m, "when", `ministries.${i}.when`, "When", { max: 24, placeholder: "Fridays" })),
        photoBox("Photo in the circle", m.photo, `ministries.${i}.photo`, (id) => { m.photo = id; }, true, true)))),
    h("section", { class: "card" }, h("h2", {}, "Calendar"), h("p", {}, "The events at the bottom of Home have their own page, because they also show on the church and ministry pages."), h("div", {}, h("a", { class: "btn btn--quiet", href: "/admin/calendar/" }, "Edit the calendar"))),
    ed.isLive() ? h("section", { class: "danger" }, button("Go back to what is on the site", () => void ed.act("discard", "Throw away the changes you have not published?"))) : "",
  );
}
render();
ed.showState();
