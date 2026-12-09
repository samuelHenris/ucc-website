export const THEME_KEY = "ucc-theme";
type Theme = "light" | "dark";

/** Day / night toggle. With nothing saved, the site follows the phone or computer setting. */
export function initTheme(root: Document): void {
  const html = root.documentElement;
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]"));
  const system = (): Theme => (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  let saved: string | null = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch { /* storage blocked */ }
  if (saved === "light" || saved === "dark") html.dataset.theme = saved;

  const current = (): Theme => (html.dataset.theme === "dark" || html.dataset.theme === "light" ? html.dataset.theme : system());
  const favicons = Array.from(root.querySelectorAll<HTMLLinkElement>("link[data-favicon]"));
  const render = () => {
    const dark = current() === "dark";
    // Once the visitor picks day or night, the tab icon follows that choice instead of the device.
    if (html.dataset.theme) {
      favicons.forEach((l) => {
        l.removeAttribute("media");
        l.setAttribute("href", (dark ? l.dataset.dark : l.dataset.light) ?? l.getAttribute("href")!);
      });
    }
    buttons.forEach((b) => {
      b.setAttribute("aria-pressed", String(dark));
      b.setAttribute("aria-label", dark ? "Switch to day mode" : "Switch to night mode");
    });
  };

  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      const next: Theme = current() === "dark" ? "light" : "dark";
      html.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch { /* choice lasts this page only */ }
      render();
    }),
  );
  render();
}
