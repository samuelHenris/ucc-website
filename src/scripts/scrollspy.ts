/** The last section whose top has scrolled past the sticky bar (y + offset), if any. */
export function pickActive(sections: { id: string; top: number }[], y: number, offset: number): string | undefined {
  let active: string | undefined;
  for (const s of sections) if (s.top <= y + offset) active = s.id;
  return active;
}

/** Highlight the section-bar link for the section being read. */
export function initScrollspy(root: Document): void {
  const bar = root.querySelector<HTMLElement>("[data-subnav]");
  if (!bar) return;
  const links = Array.from(bar.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));
  const targets = links.map((a) => root.getElementById(a.hash.slice(1))).filter((t): t is HTMLElement => !!t);
  let ticking = false;
  let last: string | undefined;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    // A bar along the top: a section counts once it reaches the bar's bottom edge.
    // A tall contents column at the side: once it reaches a quarter of the way down the screen.
    const r = bar.getBoundingClientRect();
    const offset = r.height > 120 ? window.innerHeight * 0.25 : r.bottom + 24;
    const id = pickActive(targets.map((t) => ({ id: t.id, top: t.getBoundingClientRect().top + y })), y, offset);
    if (id === last) return;
    last = id;
    links.forEach((a) => {
      const on = a.hash === `#${id}`;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      // Keep the active link visible when the bar scrolls sideways on phones.
      if (on && bar.scrollWidth > bar.clientWidth) a.scrollIntoView({ block: "nearest", inline: "center" });
    });
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}
