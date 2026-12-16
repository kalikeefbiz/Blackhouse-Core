// Regenerates knowledge/index.json from knowledge/sources.json. Each git document is read at its pinned
// commit (git show <commit>:<path>) from a local clone; external documents are read from their content file.
// The text is split into sections by core-services' indexMarkdown and stored verbatim.
//
//   node scripts/build-knowledge.ts --clone kalikeefbiz/BHLab=/path/to/clone [--clone ...] [--check]
//
// A repository may be given several clones (for a commit on another branch); the first that has the commit
// is used. --check rebuilds in memory and fails if knowledge/index.json differs.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { indexMarkdown, validateRecord } from "@kalikeefbiz/bh-core-services";
import type { KnowledgeIndex, KnowledgeSources } from "@kalikeefbiz/bh-contracts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const { values } = parseArgs({ options: { clone: { type: "string", multiple: true }, check: { type: "boolean" } } });
const clones = new Map<string, string[]>();
for (const spec of values.clone ?? []) {
  const [repo, path] = spec.split("=");
  if (!repo || !path) throw new Error(`--clone needs owner/name=path, got ${spec}`);
  const key = repo.toLowerCase();
  clones.set(key, [...(clones.get(key) ?? []), path]);
}

function readAtCommit(repo: string, commit: string, path: string): string {
  const candidates = clones.get(repo.toLowerCase()) ?? [];
  if (!candidates.length) throw new Error(`no --clone given for ${repo}`);
  for (const dir of candidates) {
    try {
      execFileSync("git", ["-C", dir, "cat-file", "-e", `${commit}^{commit}`], { stdio: "ignore" });
    } catch {
      continue;
    }
    return execFileSync("git", ["-C", dir, "show", `${commit}:${path}`], { encoding: "utf8", maxBuffer: 32 << 20 });
  }
  throw new Error(`${repo}@${commit} is not in any clone given (${candidates.join(", ")})`);
}

const sources = JSON.parse(readFileSync(join(ROOT, "knowledge/sources.json"), "utf8")) as KnowledgeSources;
const sourcesCheck = validateRecord("knowledgeSources", sources);
if (!sourcesCheck.ok) throw new Error(`knowledge/sources.json is invalid:\n${sourcesCheck.errors.join("\n")}`);

const index: KnowledgeIndex = { schemaVersion: 1, generator: "scripts/build-knowledge.ts (indexMarkdown, verbatim sections)", documents: [] };
for (const doc of sources.documents) {
  const text = doc.source.type === "git"
    ? readAtCommit(doc.source.repository, doc.source.commit, doc.source.path)
    : readFileSync(join(ROOT, doc.contentFile!), "utf8");
  index.documents.push({
    id: doc.id,
    sha256: createHash("sha256").update(text).digest("hex"),
    sections: indexMarkdown(text, doc.title),
  });
}
const check = validateRecord("knowledgeIndex", index);
if (!check.ok) throw new Error(`generated index is invalid:\n${check.errors.join("\n")}`);
const out = JSON.stringify(index, null, 1) + "\n";
const target = join(ROOT, "knowledge/index.json");
if (values.check) {
  const current = readFileSync(target, "utf8");
  if (current !== out) {
    console.error("knowledge/index.json is out of date: run scripts/build-knowledge.ts");
    process.exit(1);
  }
  console.log("knowledge/index.json is up to date");
} else {
  writeFileSync(target, out);
  const sections = index.documents.reduce((n, d) => n + d.sections.length, 0);
  console.log(`Indexed ${index.documents.length} documents, ${sections} sections -> knowledge/index.json (${(out.length / 1024).toFixed(0)} KB)`);
}
