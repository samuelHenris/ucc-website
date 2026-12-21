import { HERO_SELECTOR } from "./header-overlay";

const NAVY = "#18222f";

/** The colour for the phone's top strip (clock, battery): navy while the event strip or a photo is at the top, else the page colour. */
export function topColour(stripShown: boolean, hasHero: boolean, pageColour: string): string {
  return stripShown || hasHero ? NAVY : pageColour;
}

export function initTopColour(root: Document): void {
  const meta = root.querySelector<HTMLMetaElement>("meta[data-theme-color]");
  if (!meta) return;
  const strip = root.querySelector<HTMLElement>("[data-notice-strip]");
  const hasHero = !!root.querySelector(HERO_SELECTOR);
  const update = () => {
    // How far the opening photo is pulled up under the header (its height depends on whether the event strip shows).
    const header = root.querySelector<HTMLElement>("header.header");
    if (header) root.documentElement.style.setProperty("--header-pull", `${header.offsetHeight}px`);
    const page = getComputedStyle(root.body).backgroundColor || "#ffffff";
    meta.content = topColour(!!strip && !strip.hidden, hasHero, page);
  };
  const watch = new MutationObserver(update);
  if (strip) watch.observe(strip, { attributes: true, attributeFilter: ["hidden"] });
  watch.observe(root.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener("resize", update);
  update();
}
