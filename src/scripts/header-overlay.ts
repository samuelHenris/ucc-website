/** True while the header (height `headerH`) still sits over the video that ends at `heroBottom`. */
export function overVideo(scrollY: number, heroBottom: number, headerH: number): boolean {
  return scrollY + headerH < heroBottom;
}

/** See-through header over the opening video; white once you scroll past it. */
export function initHeaderOverlay(header: HTMLElement): void {
  const hero = document.querySelector<HTMLElement>("main .hero");
  if (!hero) return;
  let queued = false;
  const update = () => {
    queued = false;
    const heroBottom = hero.getBoundingClientRect().bottom + window.scrollY;
    header.dataset.overlay = overVideo(window.scrollY, heroBottom, header.offsetHeight) ? "on" : "off";
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  update();
}
