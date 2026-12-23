/** "See the page": the real page in the place of the workbook. Point at a part to see its name, click it to go to its row. */
import { button, h } from "./ui";

/** A part of the page that can be clicked: where it is, its name, and what a click does. The first match wins. */
export type Spot = [selector: string, label: string, go: (el: HTMLElement, e: MouseEvent) => void];

const STYLE = `
  * { cursor: default !important; }
  [data-spot-box] { position: absolute; z-index: 9999; pointer-events: none; border: 3px solid #2f7de1; box-shadow: 0 0 0 2px rgba(255,255,255,.85); transition: all .16s ease-out; }
  [data-spot-box] b { position: absolute; left: -3px; top: -3px; padding: 9px 16px; background: #1f66c4; color: #fff; font: 700 17px/1.1 "Quattrocento Sans", sans-serif; white-space: nowrap; }`;

export function startStage(spots: Spot[], save: () => Promise<unknown>) {
  const root = document.querySelector<HTMLElement>("[data-editor]")!, el = root.querySelector<HTMLElement>("[data-stage]")!, see = root.querySelector<HTMLButtonElement>("[data-see]")!;
  const src = el.dataset.stage!;
  let phone = false, now: HTMLIFrameElement | null = null, next: HTMLIFrameElement | null = null, y = 0;
  const view = h("div", { class: "stage-view" });
  const pick = (p: boolean) => { phone = p; [...bar.querySelectorAll("button")].forEach((b, i) => b.setAttribute("aria-pressed", String((i === 1) === p))); size(); };
  const bar = h("div", { class: "stage-bar" }, h("p", {}, "Click any part of the page to change it."),
    h("div", { class: "segs" }, button("Computer", () => pick(false), "seg", { "aria-pressed": "true" }), button("Phone", () => pick(true), "seg", { "aria-pressed": "false" })), h("a", { href: src, target: "_blank", rel: "noopener" }, "Open in a new tab"));
  el.append(bar, view);

  /** The page keeps its true width and is shown smaller, so it looks as it does on a computer. */
  function size() {
    const w = view.clientWidth, t = view.clientHeight;
    if (!w) return;
    const small = phone || w < 700, width = small ? 390 : 1360, scale = Math.min(1, w / width, small && w >= 700 ? t / 760 : 1);
    for (const f of view.querySelectorAll("iframe")) Object.assign(f.style, { width: `${width}px`, height: `${t / scale}px`, transform: `scale(${scale})`, left: `${Math.max(0, (w - width * scale) / 2)}px` });
  }
  new ResizeObserver(size).observe(view);

  function wire(f: HTMLIFrameElement) {
    const doc = f.contentDocument!, win = f.contentWindow!;
    // Nothing waits for an entrance here.
    doc.getElementById("mission")?.classList.remove("wash");
    doc.getElementById("who-we-are")?.classList.remove("anim");
    doc.head.append(Object.assign(doc.createElement("style"), { textContent: STYLE }));
    const box = doc.createElement("div"), tag = doc.createElement("b");
    box.dataset.spotBox = ""; box.hidden = true; box.append(tag); doc.body.append(box);
    const find = (t: EventTarget | null) => {
      for (const s of spots) { const hit = (t as Element | null)?.closest?.(s[0]) as HTMLElement | null; if (hit) return { hit, s }; }
      return null;
    };
    doc.addEventListener("mousemove", (e) => {
      const f = find(e.target);
      box.hidden = !f;
      if (!f) return;
      const r = f.hit.getBoundingClientRect();
      Object.assign(box.style, { left: `${r.left + win.scrollX}px`, top: `${r.top + win.scrollY}px`, width: `${r.width}px`, height: `${r.height}px` });
      tag.textContent = f.s[1];
    });
    doc.documentElement.addEventListener("mouseleave", () => { box.hidden = true; });
    // The slideshow's own buttons still work; every other click edits.
    const own = (e: Event) => !!(e.target as Element | null)?.closest?.(".controls");
    doc.addEventListener("click", (e) => { if (own(e)) return; e.preventDefault(); e.stopPropagation(); const f = find(e.target); f?.s[2](f.hit, e); }, true);
    doc.addEventListener("submit", (e) => e.preventDefault(), true);
    doc.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !own(e)) e.preventDefault(); }, true);
  }

  /** The new version is made ready behind the old one, then takes its place: no blinking. */
  function load() {
    next?.remove();
    const f = h("iframe", { title: "The page as visitors will see it", src, tabindex: "-1" });
    next = f;
    f.addEventListener("load", () => {
      if (next !== f || !f.contentDocument?.getElementById("main")) return;
      wire(f);
      f.contentWindow!.scrollTo({ top: now?.contentWindow?.scrollY ?? 0, behavior: "instant" });
      window.setTimeout(() => {
        if (next !== f) return;
        f.contentWindow!.scrollTo({ top: now?.contentWindow?.scrollY ?? 0, behavior: "instant" });
        const old = now;
        now = f; next = null;
        f.classList.add("is-on");
        window.setTimeout(() => old?.remove(), 260);
      }, 220);
    });
    view.append(f); size();
  }

  function open(on: boolean) {
    if (on) y = scrollY;
    root.classList.toggle("seeing", on);
    see.textContent = on ? "Back to editing" : "See the page";
    if (on) { scrollTo(0, 0); void save().then(load); } else scrollTo({ top: y, behavior: "instant" });
  }
  see.addEventListener("click", () => open(!root.classList.contains("seeing")));
  return {
    /** After saving: show the new version, if the page is open. */
    refresh: () => { if (root.classList.contains("seeing")) load(); },
    close: () => { if (root.classList.contains("seeing")) open(false); },
  };
}
