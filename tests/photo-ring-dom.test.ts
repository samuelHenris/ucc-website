// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { initPhotoRing } from "../src/scripts/photo-ring";

function setup() {
  document.body.innerHTML = `
    <div class="ring-wrap">
      <div data-photo-ring tabindex="0"><div data-tilt><div data-ring>
        ${'<figure class="ring-card"></figure>'.repeat(6)}
      </div></div></div>
      <button role="switch" aria-checked="false" data-ring-zoom>Zoom</button>
    </div>`;
  const stage = document.querySelector<HTMLElement>("[data-photo-ring]")!;
  initPhotoRing(stage);
  return { stage, zoom: document.querySelector<HTMLButtonElement>("[data-ring-zoom]")! };
}

describe("photo ring zoom", () => {
  beforeEach(() => {
    // Reduced motion: no animation loop, so the test needs no browser layout.
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} }));
  });

  it("makes the photos bigger and back again", () => {
    const { stage, zoom } = setup();
    zoom.click();
    expect(zoom.getAttribute("aria-checked")).toBe("true");
    expect(stage.classList.contains("zoomed")).toBe(true);
    zoom.click();
    expect(zoom.getAttribute("aria-checked")).toBe("false");
    expect(stage.classList.contains("zoomed")).toBe(false);
  });
});
