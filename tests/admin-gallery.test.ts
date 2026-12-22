import { describe, expect, it } from "vitest";
import { nextPainting, PAINTINGS } from "../src/admin/gallery";

describe("the sign-in page's paintings", () => {
  it("never shows the same one twice in a row, and every other one can come up", () => {
    for (const { id } of PAINTINGS) {
      const seen = new Set(PAINTINGS.map((_, i) => nextPainting(id, i / PAINTINGS.length).id));
      expect(seen.has(id)).toBe(false);
      expect(seen.size).toBe(PAINTINGS.length - 1);
    }
  });
  it("copes with a first visit and with a painting that has been taken down", () => {
    expect(nextPainting(undefined, 0)).toBeDefined();
    expect(nextPainting("gone", 0.999)).toBeDefined();
  });
});
