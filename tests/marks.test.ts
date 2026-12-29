import { describe, expect, it } from "vitest";
import { applyHome, homeOf, homeSchema } from "../src/admin/content";
import { content } from "../src/content/site";
import { markedParts, moveMarks, runs, usualMarks, words } from "../src/lib/marks";

const S = "Proclaiming Christ, forming disciples in community.";
const lit = (s: string, m: number[]) => markedParts(s, m).filter((p) => p.key).map((p) => p.text);

describe("highlighted words of the mission", () => {
  it("starts with Christ, community and creation, without the commas", () => {
    const h = homeOf(content);
    expect(lit(h.mission, h.marks)).toEqual(["Christ", "community", "creation"]);
    expect(lit(S, usualMarks(S, ["Christ", "Community"]))).toEqual(["Christ", "community"]);
  });
  it("joins words side by side, and never loses a letter", () => {
    expect(lit(S, [2, 3])).toEqual(["forming disciples"]);
    expect(lit(S, [1, 2])).toEqual(["Christ, forming"]);
    for (const m of [[], [0], [1, 2, 5], [5], [99]]) expect(markedParts(S, m).map((p) => p.text).join("")).toBe(S);
    expect(runs([1, 2, 5])).toBe(2);
  });
  it("follows the words when the text changes", () => {
    const m = [1, 5];
    const to = (s: string) => lit(s, moveMarks(S, s, m));
    expect(to("We are proclaiming Christ, forming disciples in community.")).toEqual(["Christ", "community"]);
    expect(to("Forming disciples in community.")).toEqual(["community"]);
    expect(to("A family, proclaiming Christ and living in community together.")).toEqual(["Christ", "community"]);
    expect(to("Something else entirely.")).toEqual([]);
  });
  it("keeps a highlight while its word is being corrected", () => {
    const typo = S.replace("Christ", "Chris");
    expect(lit(typo, moveMarks(S, typo, [1]))).toEqual(["Chris"]);
  });
  it("keeps the choice through saving and onto the site, also none at all", () => {
    const h = homeOf(content);
    for (const marks of [[], [2, 4]]) {
      const c = applyHome(content, homeSchema.parse({ ...h, marks }));
      expect(c.mission.value.marks).toEqual(marks);
      expect(homeOf(c).marks).toEqual(marks);
    }
  });
  it("gives a Home saved before this its usual three words", () => {
    const { marks: _, ...old } = homeOf(content);
    const h = homeSchema.parse({ ...old, mission: S });
    expect(h.marks.map((i) => words(S)[i])).toEqual(["Christ,", "community."]);
  });
});
