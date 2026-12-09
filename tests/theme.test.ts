// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { initTheme, THEME_KEY } from "../src/scripts/theme";

const html = document.documentElement;
function setup(systemDark = false) {
  html.removeAttribute("data-theme");
  window.matchMedia = ((q: string) => ({ matches: systemDark && q.includes("dark") })) as typeof window.matchMedia;
  document.head.innerHTML = `
    <link rel="icon" href="/f-light.png" media="(prefers-color-scheme: light)" data-favicon data-light="/f-light.png" data-dark="/f-dark.png">
    <link rel="icon" href="/f-dark.png" media="(prefers-color-scheme: dark)" data-favicon data-light="/f-light.png" data-dark="/f-dark.png">`;
  document.body.innerHTML = `<button data-theme-toggle aria-pressed="false" aria-label="Switch to night mode"></button>`;
  initTheme(document);
  return document.querySelector<HTMLButtonElement>("[data-theme-toggle]")!;
}

describe("day / night toggle", () => {
  beforeEach(() => localStorage.clear());

  it("switches day to night and remembers it", () => {
    const btn = setup();
    btn.click();
    expect(html.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(btn.getAttribute("aria-label")).toBe("Switch to day mode");
  });

  it("starts from the phone or computer setting when nothing is saved", () => {
    const btn = setup(true);
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    btn.click();
    expect(html.dataset.theme).toBe("light");
    expect(btn.getAttribute("aria-label")).toBe("Switch to night mode");
  });

  it("restores a saved choice", () => {
    localStorage.setItem(THEME_KEY, "dark");
    const btn = setup(false);
    expect(html.dataset.theme).toBe("dark");
    expect(btn.getAttribute("aria-pressed")).toBe("true");
  });

  it("changes the tab icon with the day/night choice", () => {
    const btn = setup(false);
    btn.click();
    const icons = Array.from(document.querySelectorAll<HTMLLinkElement>("link[data-favicon]"));
    expect(icons.map((l) => l.getAttribute("href"))).toEqual(["/f-dark.png", "/f-dark.png"]);
    expect(icons.every((l) => !l.hasAttribute("media"))).toBe(true);
    btn.click();
    expect(icons.map((l) => l.getAttribute("href"))).toEqual(["/f-light.png", "/f-light.png"]);
  });
});
