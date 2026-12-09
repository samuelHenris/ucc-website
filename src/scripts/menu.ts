const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Wire the full-screen menu: open/close, Escape, focus trap and scroll lock. */
export function initMenu(root: Document): void {
  const menu = root.getElementById("site-menu");
  const openers = Array.from(root.querySelectorAll<HTMLElement>("[data-menu-open]"));
  if (!menu || openers.length === 0) return;
  let returnTo: HTMLElement | null = null;

  const focusables = () => Array.from(menu.querySelectorAll<HTMLElement>(FOCUSABLE));

  function open(trigger: HTMLElement) {
    returnTo = trigger;
    menu!.hidden = false;
    root.documentElement.classList.add("menu-open");
    openers.forEach((o) => o.setAttribute("aria-expanded", "true"));
    focusables()[0]?.focus();
  }

  function close() {
    if (menu!.hidden) return;
    menu!.hidden = true;
    root.documentElement.classList.remove("menu-open");
    openers.forEach((o) => o.setAttribute("aria-expanded", "false"));
    returnTo?.focus();
  }

  openers.forEach((o) => o.addEventListener("click", () => open(o)));
  menu.querySelectorAll("[data-menu-close]").forEach((c) => c.addEventListener("click", close));
  // Following an in-page link (e.g. About#beliefs) should reveal the page.
  menu.querySelectorAll("a[href]").forEach((a) => a.addEventListener("click", close));

  root.addEventListener("keydown", (e) => {
    if (menu.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && root.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && root.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}
