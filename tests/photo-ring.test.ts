import { describe, expect, it } from "vitest";
import { cardLook, ringRadius } from "../src/scripts/photo-ring";

describe("photo ring geometry", () => {
  it("spaces cards so neighbours never overlap", () => {
    for (const n of [6, 8, 10]) {
      const w = 190;
      const r = ringRadius(n, w);
      const gap = 2 * r * Math.sin(Math.PI / n); // distance between neighbouring card centres
      expect(gap, `n=${n}`).toBeGreaterThan(w);
    }
  });

  it("shows the front card fully and dims the cards behind", () => {
    expect(cardLook(0)).toEqual({ opacity: 1, brightness: 1, z: 200 });
    const back = cardLook(180);
    expect(back.opacity).toBeCloseTo(0.35);
    expect(back.brightness).toBeCloseTo(0.55);
    expect(back.z).toBe(0);
    expect(cardLook(90).opacity).toBeGreaterThan(back.opacity);
  });
});
