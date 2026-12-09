// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { initMenu } from "../src/scripts/menu";

function key(target: EventTarget, k: string, shift = false) {
  target.dispatchEvent(new KeyboardEvent("keydown", { key: k, shiftKey: shift, bubbles: true }));
}

describe("menu overlay", () => {
  let open: HTMLButtonElement;
  let menu: HTMLElement;

  beforeEach(() => {
    document.documentElement.className = "";
    document.body.innerHTML = `
      <button data-menu-open aria-controls="site-menu" aria-expanded="false">Menu</button>
      <div id="site-menu" hidden>
        <button data-menu-close>Close</button>
        <a href="/a/" id="first">A</a>
        <a href="/b/" id="last">B</a>
      </div>`;
    open = document.querySelector("[data-menu-open]")!;
    menu = document.getElementById("site-menu")!;
    initMenu(document);
  });

  it("opens, moves focus inside and locks page scroll", () => {
    open.click();
    expect(open.getAttribute("aria-expanded")).toBe("true");
    expect(menu.hidden).toBe(false);
    expect(menu.contains(document.activeElement)).toBe(true);
    expect(document.documentElement.classList.contains("menu-open")).toBe(true);
  });

  it("closes on Escape and returns focus to the Menu button", () => {
    open.click();
    key(document, "Escape");
    expect(menu.hidden).toBe(true);
    expect(open.getAttribute("aria-expanded")).toBe("false");
    expect(document.documentElement.classList.contains("menu-open")).toBe(false);
    expect(document.activeElement).toBe(open);
  });

  it("closes from the close button", () => {
    open.click();
    (menu.querySelector("[data-menu-close]") as HTMLButtonElement).click();
    expect(menu.hidden).toBe(true);
  });

  it("keeps Tab focus inside the open menu", () => {
    open.click();
    const last = document.getElementById("last")!;
    last.focus();
    key(last, "Tab");
    expect(document.activeElement).toBe(menu.querySelector("[data-menu-close]"));
    key(document.activeElement!, "Tab", true);
    expect(document.activeElement).toBe(last);
  });
});
