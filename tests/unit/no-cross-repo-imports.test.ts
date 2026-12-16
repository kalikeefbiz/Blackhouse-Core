// Core never imports another repository's source. Every import in packages/, apps/ and scripts/ must be a
// relative path that stays inside this repository, a node: built-in, a workspace package (@kalikeefbiz/bh-*),
// a dependency declared in a package.json here, or a virtual module.
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { REPO_ROOT } from "../helpers.ts";

const CODE = /\.(ts|tsx|js|mjs|cjs)$/;
function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === "node_modules" || e.name.startsWith("dist") || e.name.startsWith(".")) return [];
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : CODE.test(e.name) ? [p] : [];
  });
}
const sourceFiles = ["packages", "apps", "scripts", "tests"].flatMap((d) => walk(join(REPO_ROOT, d)));

const declared = new Set<string>();
for (const pkg of ["package.json", ...["packages", "apps"].flatMap((d) => readdirSync(join(REPO_ROOT, d)).map((n) => join(d, n, "package.json")))]) {
  try {
    const json = JSON.parse(readFileSync(join(REPO_ROOT, pkg), "utf8"));
    for (const k of ["dependencies", "devDependencies"]) for (const dep of Object.keys(json[k] ?? {})) declared.add(dep);
  } catch { /* not a package */ }
}
const builtins = new Set(builtinModules);

export function importSpecifiers(source: string): string[] {
  const out: string[] = [];
  const re = /(?:import|export)\s[^'"]*?from\s*["']([^"']+)["']|import\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)|require\(\s*["']([^"']+)["']\s*\)/g;
  for (const m of source.matchAll(re)) out.push((m[1] ?? m[2] ?? m[3] ?? m[4])!);
  return out;
}

export function violation(file: string, spec: string): string | null {
  if (spec.startsWith("node:") || builtins.has(spec) || spec.startsWith("virtual:")) return null;
  if (spec.startsWith(".") || spec.startsWith("/")) {
    const target = resolve(dirname(file), spec);
    const rel = relative(REPO_ROOT, target);
    if (rel.startsWith("..") || resolve(REPO_ROOT, rel) !== target) return `${spec} resolves outside the repository`;
    if (/(^|\/)node_modules\//.test(rel)) return `${spec} reaches into node_modules by path`;
    return null;
  }
  const name = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]!;
  if (name.startsWith("@kalikeefbiz/bh-")) return null;
  return declared.has(name) ? null : `${spec} is not a declared dependency`;
}

describe("no imports from another repository", () => {
  it("scans the source", () => expect(sourceFiles.length).toBeGreaterThan(20));
  it("every import stays inside this repository or its declared dependencies", () => {
    const problems = sourceFiles.flatMap((f) =>
      importSpecifiers(readFileSync(f, "utf8")).map((s) => violation(f, s)).filter(Boolean).map((v) => `${relative(REPO_ROOT, f)}: ${v}`));
    expect(problems).toEqual([]);
  });
  it("catches the cases it exists for", () => {
    const f = join(REPO_ROOT, "packages/core-services/src/x.ts");
    expect(violation(f, "../../../../kalikeefbiz/bhlab/src/platform/tokens.css")).toMatch(/outside/);
    expect(violation(f, "/home/claude/kalikeefbiz/hood-hero-lab/src/sim/engine.ts")).toMatch(/outside/);
    expect(violation(f, "hood-hero-lab/src/sim")).toMatch(/not a declared dependency/);
    expect(violation(f, "../../../node_modules/x/y.js")).toMatch(/node_modules/);
    expect(violation(f, "./data.ts")).toBeNull();
    expect(violation(f, "@kalikeefbiz/bh-contracts")).toBeNull();
    expect(violation(f, "node:fs")).toBeNull();
  });
});
