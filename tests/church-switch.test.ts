// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { initChurchSwitch, STORAGE_KEY } from "../src/scripts/church-switch";

function page(home: boolean, current = "") {
  document.documentElement.removeAttribute("data-church");
  document.body.innerHTML = `
    <div data-church-switch data-home="${home}" data-current="${current}">
      <a href="/ucc-website/espoo/" data-church="espoo" aria-current="false">Espoo</a>
      <a href="/ucc-website/helsinki/" data-church="helsinki" aria-current="false">Helsinki</a>
    </div>`;
}
const link = (c: string) => document.querySelector<HTMLAnchorElement>(`a[data-church="${c}"]`)!;
const click = (el: HTMLElement) => {
  const e = new MouseEvent("click", { bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e;
};

describe("church switch", () => {
  beforeEach(() => localStorage.clear());

  it("on Home, switches the page in place and remembers the choice", () => {
    page(true);
    initChurchSwitch(document);
    const e = click(link("helsinki"));
    expect(e.defaultPrevented).toBe(true);
    expect(document.documentElement.dataset.church).toBe("helsinki");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("helsinki");
    expect(link("helsinki").getAttribute("aria-current")).toBe("true");
    expect(link("espoo").getAttribute("aria-current")).toBe("false");
  });

  it("tells the page which church was chosen", () => {
    page(true);
    initChurchSwitch(document);
    let got = "";
    document.addEventListener("ucc:church", (e) => { got = (e as CustomEvent<string>).detail; });
    click(link("espoo"));
    expect(got).toBe("espoo");
  });

  it("on other pages, follows the link and remembers the choice", () => {
    page(false);
    initChurchSwitch(document);
    const e = click(link("espoo"));
    expect(e.defaultPrevented).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBe("espoo");
  });

  it("opens Home with neither church selected, even after an earlier visit", () => {
    localStorage.setItem(STORAGE_KEY, "helsinki");
    page(true);
    initChurchSwitch(document);
    expect(document.documentElement.dataset.church).toBeUndefined();
    expect(link("helsinki").getAttribute("aria-current")).toBe("false");
    expect(link("espoo").getAttribute("aria-current")).toBe("false");
  });

  it("opens other pages with neither church selected", () => {
    localStorage.setItem(STORAGE_KEY, "espoo");
    page(false);
    initChurchSwitch(document);
    expect(link("espoo").getAttribute("aria-current")).toBe("false");
  });

  it("on a church page, marks that church and remembers it", () => {
    page(false, "espoo");
    initChurchSwitch(document);
    expect(link("espoo").getAttribute("aria-current")).toBe("true");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("espoo");
  });

  it("ignores a saved value that is not a church", () => {
    localStorage.setItem(STORAGE_KEY, "tampere");
    page(true);
    initChurchSwitch(document);
    expect(document.documentElement.dataset.church).toBeUndefined();
  });
});
