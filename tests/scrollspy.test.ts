import { describe, expect, it } from "vitest";
import { pickActive } from "../src/scripts/scrollspy";

describe("section bar highlight", () => {
  const sections = [{ id: "mission", top: 600 }, { id: "beliefs", top: 1500 }, { id: "story", top: 2600 }];

  it("highlights nothing above the first section", () => {
    expect(pickActive(sections, 200, 150)).toBeUndefined();
  });

  it("highlights the last section whose top has passed the bar", () => {
    expect(pickActive(sections, 500, 150)).toBe("mission");
    expect(pickActive(sections, 1400, 150)).toBe("beliefs");
    expect(pickActive(sections, 5000, 150)).toBe("story");
  });
});
