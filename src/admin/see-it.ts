/** A page as visitors will see it, on a computer or a phone, in a window over the editor. An event also has its pop-up. */
import { button, h } from "./ui";

/** The switch at the top of an editor that has no page of its own to click on: Computer and Phone open the window, Edit closes it. */
export function seeButtons(src: string, before: () => Promise<unknown>) {
  document.querySelectorAll<HTMLButtonElement>(".edit-top [data-see]:not([data-see=edit])").forEach((b) => b.addEventListener("click", () => void before().then(() => seeIt(src, { phone: b.dataset.see === "phone" }))));
}

export function seeIt(src: string, o: { phone?: boolean; title?: string; /** Which to show first, for an event with a pop-up. */ popup?: "popup" | "page" } = {}) {
  let phone = !!o.phone, view = o.popup ?? "page";
  const frame = h("iframe", { title: "As visitors will see it" }), space = h("div", { class: "see-space" }, frame);
  const go = (v: typeof view) => { view = v; frame.src = v === "popup" ? `${src}?popup` : src; mark(); };
  const seg = (label: string, on: () => boolean, run: () => void) => { const b = button(label, () => { run(); mark(); }, "seg"); marks.push(() => b.setAttribute("aria-pressed", String(on()))); return b; };
  const marks: (() => void)[] = [];
  const mark = () => { marks.forEach((m) => m()); size(); };
  const size = () => {
    const w = space.clientWidth, t = space.clientHeight, width = phone ? 390 : 1280, k = Math.min(1, phone ? t / 780 : w / width);
    Object.assign(frame.style, { width: `${width}px`, height: `${t / k}px`, transform: `scale(${k})`, left: `${Math.max(0, (w - width * k) / 2)}px` });
  };
  // It is only for looking: links stay put, the pop-up's own buttons work.
  frame.addEventListener("load", () => frame.contentDocument?.addEventListener("click", (e) => { if ((e.target as Element).closest?.("a")) e.preventDefault(); }, true));
  const views = document.querySelector<HTMLElement>(".edit-top .switch")!.cloneNode(true) as HTMLElement;
  views.querySelectorAll<HTMLButtonElement>("[data-see]").forEach((b) => {
    const to = b.dataset.see;
    b.addEventListener("click", () => { if (to === "edit") box.close(); else { phone = to === "phone"; mark(); } });
    marks.push(() => b.setAttribute("aria-pressed", String(to === (phone ? "phone" : "computer"))));
  });
  const watch = new ResizeObserver(size);
  const box = h("dialog", { class: "see", "aria-label": "As visitors will see it", onclose: () => { watch.disconnect(); box.remove(); }, onclick: (e: MouseEvent) => { if (e.target === box) box.close(); } },
    h("div", { class: "see-top" },
      o.popup ? h("div", { class: "segs" }, seg("Pop-up", () => view === "popup", () => go("popup")), seg("Its page", () => view === "page", () => go("page"))) : h("h2", {}, o.title ?? "What visitors will see"),
      views,
      button("✕", () => box.close(), "icon", { "aria-label": "Close" })),
    space);
  document.body.append(box);
  box.showModal();
  watch.observe(space);
  go(view);
}
