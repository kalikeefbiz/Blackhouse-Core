// Design rules that can be checked mechanically: components are built only from tokens (no raw colours
// outside tokens.css), no gradients, glow or blur, and near-square geometry.
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { REPO_ROOT } from "../helpers.ts";

function files(dir: string, ext: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === "node_modules" || e.name.startsWith("dist")) return [];
    const p = join(dir, e.name);
    return e.isDirectory() ? files(p, ext) : p.endsWith(ext) ? [p] : [];
  });
}
const styles = [...files(join(REPO_ROOT, "packages"), ".css"), ...files(join(REPO_ROOT, "apps"), ".css")]
  .filter((f) => !f.endsWith("tokens.css"));

describe("design rules", () => {
  it("finds the stylesheets", () => expect(styles.length).toBeGreaterThanOrEqual(3));
  for (const file of styles) {
    const name = relative(REPO_ROOT, file);
    const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    it(`${name}: no raw colours`, () => {
      expect(css.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi) ?? []).toEqual([]);
    });
    it(`${name}: no gradients, glow or blur`, () => {
      expect(css.match(/gradient\(|backdrop-filter|filter:\s*blur|text-shadow/gi) ?? []).toEqual([]);
    });
    it(`${name}: radii stay near-square`, () => {
      for (const m of css.matchAll(/border-radius:\s*([^;]+);/g)) {
        for (const v of m[1]!.split(/\s+/)) {
          if (v.startsWith("var(") || v === "0" || v === "50%") continue;
          expect(Number.parseFloat(v), `${name}: border-radius ${m[1]}`).toBeLessThanOrEqual(5);
        }
      }
    });
  }
});
