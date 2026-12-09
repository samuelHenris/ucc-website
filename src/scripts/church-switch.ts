export const STORAGE_KEY = "ucc-church";
const CHURCHES = ["espoo", "helsinki"] as const;
type Church = (typeof CHURCHES)[number];
const isChurch = (v: unknown): v is Church => CHURCHES.includes(v as Church);

function read(): string | null {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}
function save(c: Church) {
  try { localStorage.setItem(STORAGE_KEY, c); } catch { /* storage blocked: choice lasts this page only */ }
}

/**
 * Espoo | Helsinki switch. On Home it changes the page in place (html[data-church]);
 * elsewhere it is a plain link to the church page. Either way the choice is remembered.
 */
export function initChurchSwitch(root: Document): void {
  const switches = Array.from(root.querySelectorAll<HTMLElement>("[data-church-switch]"));
  if (switches.length === 0) return;
  const links = switches.flatMap((s) => Array.from(s.querySelectorAll<HTMLAnchorElement>("a[data-church]")));
  const home = switches[0].dataset.home === "true";
  const current = switches[0].dataset.current;

  const mark = (c: Church | null) =>
    links.forEach((a) => a.setAttribute("aria-current", String(a.dataset.church === c)));

  function choose(c: Church) {
    save(c);
    if (home) root.documentElement.dataset.church = c;
    mark(c);
    root.dispatchEvent(new CustomEvent("ucc:church", { detail: c }));
  }

  if (isChurch(current)) {
    choose(current);
  } else {
    const saved = read();
    if (isChurch(saved)) choose(saved);
  }

  links.forEach((a) =>
    a.addEventListener("click", (e) => {
      const c = a.dataset.church;
      if (!isChurch(c)) return;
      if (home) e.preventDefault();
      choose(c);
    }),
  );
}
