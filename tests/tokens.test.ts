import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const tokens: Record<string, string> = {
  "--navy": "#314660",
  "--navy-deep": "#18222f",
  "--slate": "#597291",
  "--mist": "#e1e5ea",
  "--soft": "#c2cbd6",
  "--ink": "#4d4d4d",
  "--white": "#ffffff",
};

it("defines every Figma colour token with its exact value", () => {
  const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8").toLowerCase();
  for (const [name, value] of Object.entries(tokens)) {
    expect(css, name).toMatch(new RegExp(`${name}:\\s*${value};`));
  }
});
