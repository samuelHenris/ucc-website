/** True while the header (height `headerH`) still sits over the video that ends at `heroBottom`. */
export function overVideo(scrollY: number, heroBottom: number, headerH: number): boolean {
  return scrollY + headerH < heroBottom;
}

/** Every kind of opening picture a page can start with: the Home and church heroes, About's, and the PageHero ones (Giving, Contact, What We Believe). */
export const HERO_SELECTOR = "main .hero, main .photo-hero, main .page-hero";

/** See-through header over the opening picture; white once you scroll past it. */
export function initHeaderOverlay(header: HTMLElement): void {
  const hero = document.querySelector<HTMLElement>(HERO_SELECTOR);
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
