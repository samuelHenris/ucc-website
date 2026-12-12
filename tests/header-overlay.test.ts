import { describe, expect, it } from "vitest";
import { overVideo, HERO_SELECTOR } from "../src/scripts/header-overlay";

describe("see-through header", () => {
  // The header (80px) stays see-through while it sits over the video (900px tall).
  it("is see-through at the top of the page", () => {
    expect(overVideo(0, 900, 80)).toBe(true);
  });
  it("stays see-through while the video is still behind it", () => {
    expect(overVideo(819, 900, 80)).toBe(true);
  });
  it("turns white once the header reaches the end of the video", () => {
    expect(overVideo(820, 900, 80)).toBe(false);
    expect(overVideo(2000, 900, 80)).toBe(false);
  });
});

describe("which opening pictures the header watches", () => {
  it("covers every kind of hero, so the header turns white after the picture on every page", () => {
    for (const cls of [".hero", ".photo-hero", ".page-hero"]) expect(HERO_SELECTOR).toContain(`main ${cls}`);
  });
});
