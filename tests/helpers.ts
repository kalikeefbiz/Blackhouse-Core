// Shared test helpers: load record sets and make disposable copies of them.
import { cpSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { RECORD_FILES, type CoreData } from "@kalikeefbiz/bh-core-services";

export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const FIXTURE_ROOT = join(REPO_ROOT, "fixtures/core-data");

export function loadSet(root: string): CoreData {
  const out: Record<string, unknown> = {};
  for (const [k, f] of Object.entries(RECORD_FILES)) out[k] = JSON.parse(readFileSync(join(root, f), "utf8"));
  return out as unknown as CoreData;
}
export const fixtures = () => loadSet(FIXTURE_ROOT);
export const repository = () => loadSet(REPO_ROOT);

/** A temporary root holding a copy of the fixture records (and, optionally, a link to node_modules). */
export function tempRoot(opts: { install?: boolean } = {}): string {
  const dir = mkdtempSync(join(tmpdir(), "bh-test-"));
  cpSync(FIXTURE_ROOT, dir, { recursive: true });
  if (opts.install) {
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "fixture-root", workspaces: [] }));
    symlinkSync(join(REPO_ROOT, "node_modules"), join(dir, "node_modules"), "dir");
  }
  return dir;
}
export const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));
export const writeJson = (path: string, data: unknown) => writeFileSync(path, JSON.stringify(data, null, 2));
export const clone = <T>(v: T): T => structuredClone(v);
