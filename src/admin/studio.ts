/** Shared by the editors that work beside the real page (Home, Espoo, Helsinki): the panel with its parts, and the photo tools. */
import type { FieldProblem } from "./content";
import { choosePhoto, type PhotoChoice } from "./photos";
import { h, icon, problemBox, textField, tool, type Icon } from "./ui";

type TextOptions = { hint?: string; rows?: number; max?: number; type?: string; placeholder?: string; /** Where the words are on the page: they follow while typing. */ on?: string; put?: (el: HTMLElement, v: string) => void };
export interface Part { name: string; icon: Icon; about: string }

export function studioTools(o: { form: HTMLElement; photos: PhotoChoice[]; problems: () => FieldProblem[]; page: (selector: string) => HTMLElement | null; touch: () => void; render: () => void }) {
  const { form, photos, page, touch, render } = o;
  const error = (id: string) => o.problems().find((p) => p.field === id)?.message;
  const thumb = (id: string) => photos.find((p) => p.id === id);

  /** A text box for obj[key]. */
  const text = <T extends object, K extends keyof T>(obj: T, key: K, id: string, label: string, { on, put, ...rest }: TextOptions = {}) => textField({
    id, label, value: obj[key] as string, error: error(id), ...rest,
    set: (v) => {
      (obj[key] as string) = v; touch();
      const el = on ? page(on) : null;
      if (el) { if (put) put(el, v); else el.textContent = v; }
    },
  });

  function photoBox(label: string, id: string, field: string, set: (id: string) => void, round = false, optional = false) {
    const p = thumb(id), choose = () => choosePhoto(photos, id, (n) => { set(n.id); touch(); render(); });
    return h("div", { class: "photo-box" },
      h("button", { type: "button", class: `photo-big${round ? " round" : ""}`, onclick: choose, "aria-label": `${p ? "Change" : "Choose"} photo: ${label}`, "aria-invalid": error(field) ? "true" : undefined },
        p ? h("img", { src: p.thumb, alt: "" }) : h("span", { class: "no-photo" }, "No photo"), h("span", { class: "photo-act" }, p ? "Change photo" : "Choose a photo")),
      optional && p ? tool("bin", "Remove", () => { set(""); touch(); render(); }, { "aria-label": `Remove photo: ${label}` }) : null);
  }

  /** A photo with a ring on the part that must stay in view. `on`: the same photo on the page. */
  function focusPick(id: string, get: () => string, set: (v: string) => void, on: () => HTMLElement | null) {
    const p = thumb(id);
    const spot = () => (get() || "50% 50%").replace("center", "50%").split(" ").map((v) => parseInt(v)) as [number, number];
    const dot = h("i", { style: `left:${spot()[0]}%;top:${spot()[1]}%` });
    const put = (x: number, y: number) => {
      const c = (n: number) => Math.round(Math.min(100, Math.max(0, n))), v = `${c(x)}% ${c(y)}%`;
      set(v); dot.style.left = `${c(x)}%`; dot.style.top = `${c(y)}%`;
      const img = on();
      if (img) img.style.objectPosition = v;
      touch();
    };
    const where = (e: MouseEvent) => { const r = big.getBoundingClientRect(); put(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100); };
    const big: HTMLElement = h("button", {
      type: "button", class: "focus-pick", "aria-label": `Part to keep in view: ${p?.alt ?? "photo"}. Click the photo, or use the arrow keys.`,
      onclick: (e: MouseEvent) => { if (e.detail) where(e); },
      onpointermove: (e: PointerEvent) => { if (e.buttons === 1) where(e); },
      onkeydown: (e: KeyboardEvent) => { const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (d) { e.preventDefault(); const [a, b] = spot(); put(a + d[0]!, b + d[1]!); } },
    }, p ? h("img", { src: p.thumb, alt: "", draggable: "false" }) : "", dot);
    return big;
  }
  const changePhoto = (label: string, id: string, set: (id: string) => void) => tool("swap", label, () => choosePhoto(photos, id, (n) => { set(n.id); touch(); render(); }));

  /** Drag handlers to put things in another order. */
  const draggable = (kind: string, n: number, move: (from: number, to: number) => void) => ({
    draggable: "true",
    ondragstart: (e: DragEvent) => e.dataTransfer!.setData("text/plain", `${kind} ${n}`), ondragover: (e: DragEvent) => e.preventDefault(),
    ondrop: (e: DragEvent) => { e.preventDefault(); const m = new RegExp(`^${kind} (\\d+)$`).exec(e.dataTransfer!.getData("text/plain")); if (m && Number(m[1]) !== n) move(Number(m[1]), n); },
  });

  let drawn = "";
  /** The parts on top, the open one under them. It keeps its place when the same part is drawn again. */
  function drawPanel<K extends string>(parts: Record<K, Part>, at: K, open: (k: K) => void, body: (Node | null)[], foot: Node | null) {
    const same = drawn === at, y = same ? (form.querySelector(".card")?.scrollTop ?? 0) : 0;
    drawn = at;
    form.replaceChildren(
      h("div", { class: "parts", role: "group", "aria-label": "Parts of the page" }, ...(Object.keys(parts) as K[]).map((k) =>
        h("button", { type: "button", "aria-pressed": String(k === at), onclick: () => { open(k); form.querySelector<HTMLElement>('.parts [aria-pressed="true"]')?.focus(); } }, icon(parts[k].icon), parts[k].name))),
      h("section", { class: `card${same ? "" : " enter"}` },
        problemBox(o.problems().map((p) => p.message)) || "",
        h("header", { class: "part-head" }, h("h2", {}, parts[at].name), h("p", {}, parts[at].about)),
        ...body.filter((x) => x !== null), foot ?? ""));
    form.querySelector(".card")!.scrollTop = y;
  }
  /** Put the cursor in a box, or show the top of the part. */
  function focusField(field?: string) {
    if (!field) return form.querySelector(".card")!.scrollTo({ top: 0 });
    const f = document.getElementById(`f-${field}`);
    f?.focus({ preventScroll: true }); f?.scrollIntoView({ block: "center" });
  }
  return { error, thumb, text, photoBox, focusPick, changePhoto, draggable, drawPanel, focusField };
}
