// The published reference screens must contain fixture data only. This fails if any Black House record
// (a registered project's name or id, a repository name, a pinned commit, an indexed document id) appears
// anywhere in the reference build.
//
//   node scripts/check-reference-build.ts [apps/workspace/dist-reference]
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pinnedCommits, loadCoreData } from "@kalikeefbiz/bh-core-services";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(ROOT, process.argv[2] ?? "apps/workspace/dist-reference");
const data = await loadCoreData(ROOT);

const needles = new Set<string>();
for (const p of data.projects.projects) {
  needles.add(p.name);
  needles.add(p.id);
}
for (const pin of pinnedCommits(data)) {
  needles.add(pin.repository);
  needles.add(pin.commit);
}
for (const d of data.knowledgeSources.documents) needles.add(d.id);
for (const t of data.technologies.technologies) needles.add(t.id);

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
const text = files(dist).filter((f) => /\.(html|js|css|json)$/.test(f)).map((f) => [f, readFileSync(f, "utf8")] as const);
if (!text.length) {
  console.error(`No reference build at ${dist}. Run npm run build:reference first.`);
  process.exit(1);
}
const found: string[] = [];
for (const n of needles) for (const [f, t] of text) if (t.includes(n)) found.push(`${n} in ${f.slice(ROOT.length + 1)}`);
const banner = text.some(([, t]) => t.includes("Reference screens: fixture data only."));
if (!banner) found.push("the fixture-data banner is missing");
if (found.length) {
  console.error(`Reference build contains real records:\n  ${found.join("\n  ")}`);
  process.exit(1);
}
console.log(`Reference build is fixture-only: ${text.length} files checked against ${needles.size} record identifiers.`);
