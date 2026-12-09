/** Ring radius for `n` cards of width `w`: wide enough that neighbours never touch. */
export function ringRadius(n: number, w: number): number {
  return Math.round(Math.max((w / 2) / Math.tan(Math.PI / n) * 1.5, w * 1.55));
}

/** How a card looks at `deg` degrees round the ring (0 = facing the visitor). */
export function cardLook(deg: number): { opacity: number; brightness: number; z: number } {
  const t = (Math.cos((deg * Math.PI) / 180) + 1) / 2; // 1 at the front, 0 at the back
  const r3 = (x: number) => Number(x.toFixed(3));
  return { opacity: r3(0.35 + 0.65 * t), brightness: r3(0.55 + 0.45 * t), z: Math.round(t * 200) };
}

/**
 * A slowly turning 3D ring of photos. Without JavaScript, or for visitors who prefer
 * less motion, the same cards stay a still, swipeable row.
 */
export function initPhotoRing(stage: HTMLElement): void {
  const ring = stage.querySelector<HTMLElement>("[data-ring]");
  const tilt = stage.querySelector<HTMLElement>("[data-tilt]");
  const cards = Array.from(stage.querySelectorAll<HTMLElement>(".ring-card"));
  if (!ring || !tilt || cards.length < 3) return;
  // Zoom switch: bigger photos, like the template's ZOOM.
  const zoom = stage.parentElement?.querySelector<HTMLElement>("[data-ring-zoom]");
  zoom?.addEventListener("click", () => {
    const on = zoom.getAttribute("aria-checked") !== "true";
    zoom.setAttribute("aria-checked", String(on));
    stage.classList.toggle("zoomed", on);
  });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    // Still row: arrow keys scroll it one card at a time.
    stage.addEventListener("keydown", (e) => {
      const dir = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (!dir) return;
      e.preventDefault();
      ring.scrollBy({ left: dir * (cards[0].offsetWidth + 16) });
    });
    return;
  }

  const n = cards.length;
  const w = cards[0].offsetWidth || 190;
  const r = ringRadius(n, w);
  const step = 360 / n;
  cards.forEach((c, i) => {
    c.style.setProperty("--a", `${step * i}deg`);
    c.style.setProperty("--r", `${r}px`);
  });
  stage.classList.add("is-3d");

  const fit = () => {
    const s = Math.max(0.62, Math.min(1, stage.clientWidth / (r * 2 + w + 40)));
    tilt.style.setProperty("--s", s.toFixed(3));
  };
  fit();
  new ResizeObserver(fit).observe(stage);

  let rot = 0, vel = 0, dragging = false, lastX = 0, hover = false, visible = true, raf = 0;
  stage.addEventListener("pointerenter", () => (hover = true));
  stage.addEventListener("pointerleave", () => (hover = false));
  stage.addEventListener("pointerdown", (e) => {
    dragging = true; lastX = e.clientX; vel = 0;
    stage.classList.add("dragging");
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const d = (e.clientX - lastX) * 0.32;
    lastX = e.clientX; rot += d; vel = Math.max(-7, Math.min(7, d));
  });
  const end = () => { dragging = false; stage.classList.remove("dragging"); };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);

  const nudge = (dir: number) => { vel += dir * step * 0.1; start(); };
  stage.addEventListener("keydown", (e) => {
    const dir = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!dir) return;
    e.preventDefault();
    nudge(dir);
  });

  function frame() {
    raf = 0;
    if (!dragging) {
      rot += (hover ? 0 : 0.12) + vel;
      vel *= 0.94;
      if (Math.abs(vel) < 0.002) vel = 0;
    }
    ring!.style.transform = `rotateY(${rot.toFixed(2)}deg)`;
    cards.forEach((c, i) => {
      const look = cardLook(step * i + rot);
      c.style.opacity = String(look.opacity);
      c.style.filter = `brightness(${look.brightness})`;
      c.style.zIndex = String(look.z);
    });
    if (visible) raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  // Only animate while the ring is on screen, to save battery.
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(stage);
  start();
}
