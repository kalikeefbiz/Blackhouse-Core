import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { contrast, palette, tokens } from "@kalikeefbiz/bh-tokens";

const css = readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8");
/** Custom properties declared in the first :root block (the default, outside media queries). */
function rootVars(): Record<string, string> {
  const block = /:root\s*\{([\s\S]*?)\n\}/.exec(css)![1]!;
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--([\w-]+):\s*([^;]+);/g)) out[m[1]!] = m[2]!.trim();
  return out;
}

describe("tokens", () => {
  it("the TypeScript export equals the stylesheet, name for name and value for value", () => {
    expect(rootVars()).toEqual(tokens);
  });
  it("uses exactly the Black House Industrial palette", () => {
    expect(palette).toEqual({
      obsidian: "#101010", graphite: "#191919", carbon: "#242424", alloy: "#353535",
      ivory: "#ece6da", brass: "#b2a18a", operational: "#739480", critical: "#a65b50",
    });
  });
  it("keeps BH Lab's spacing, type sizes and radii", () => {
    expect([tokens["bh-1"], tokens["bh-2"], tokens["bh-3"], tokens["bh-4"], tokens["bh-6"], tokens["bh-8"], tokens["bh-12"]]).toEqual(["4px", "8px", "12px", "16px", "24px", "32px", "48px"]);
    expect([tokens["bh-fs-micro"], tokens["bh-fs-xs"], tokens["bh-fs-sm"], tokens["bh-fs-md"], tokens["bh-fs-lg"], tokens["bh-fs-xl"]]).toEqual(["10.5px", "11.5px", "12.5px", "14px", "17px", "22px"]);
    expect([tokens["bh-radius-sm"], tokens["bh-radius"], tokens["bh-radius-lg"]]).toEqual(["2px", "3px", "5px"]);
  });
  it("text meets WCAG AA contrast on every panel surface", () => {
    for (const surface of [tokens["bh-surface-0"], tokens["bh-surface-1"], tokens["bh-surface-2"]]) {
      expect(contrast(tokens["bh-text"], surface)).toBeGreaterThanOrEqual(7);
      expect(contrast(tokens["bh-text-2"], surface)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(tokens["bh-text-3"], tokens["bh-surface-1"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens["bh-brass-ink"], tokens["bh-brass"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens["bh-critical-text"], tokens["bh-surface-1"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens["bh-operational-text"], tokens["bh-surface-1"])).toBeGreaterThanOrEqual(4.5);
  });
});
