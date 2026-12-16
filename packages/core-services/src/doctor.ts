// bh doctor: is this checkout healthy? Node version, workspace install, every record valid against its
// schema and consistent with the others, and every pinned source commit still present upstream.
import { access, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { SCHEMA_NAMES, type Source } from "@kalikeefbiz/bh-contracts";
import { RECORD_FILES, type CoreData } from "./data.ts";
import { readRecord, RecordError } from "./store.ts";
import { checkIntegrity, validateRecord } from "./validate.ts";
import { gitCommitExists, type CommitChecker } from "./git.ts";

/** warn: nothing is wrong with the records, but something could not be verified here (see problems). */
export type CheckStatus = "pass" | "fail" | "warn" | "skip";
export interface DoctorCheck {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
  problems: string[];
}
export interface DoctorReport {
  ok: boolean;
  checks: DoctorCheck[];
}
export interface DoctorOptions {
  /** Skip the network check of pinned commits (reported as skipped, never as passed). */
  offline?: boolean;
  nodeVersion?: string;
  commitExists?: CommitChecker;
  minimumNode?: [number, number];
}

const check = (id: string, label: string, problems: string[], pass: string, status?: CheckStatus): DoctorCheck => ({
  id, label, problems,
  status: status ?? (problems.length ? "fail" : "pass"),
  detail: status === "skip" ? pass : problems.length ? `${problems.length} problem${problems.length === 1 ? "" : "s"}` : pass,
});

export function checkNodeVersion(version: string, minimum: [number, number] = [22, 18]): DoctorCheck {
  const m = /^v?(\d+)\.(\d+)/.exec(version);
  const [maj, min] = m ? [Number(m[1]), Number(m[2])] : [0, 0];
  const ok = maj > minimum[0] || (maj === minimum[0] && min >= minimum[1]);
  return check("node", "Node version", ok ? [] : [`Node ${version} is older than the required ${minimum.join(".")}`], `Node ${version} (needs ${minimum.join(".")}+)`);
}

export async function checkWorkspaceInstall(root: string): Promise<DoctorCheck> {
  const problems: string[] = [];
  let workspaces: string[] = [];
  try {
    workspaces = JSON.parse(await readFile(join(root, "package.json"), "utf8")).workspaces ?? [];
  } catch {
    problems.push("package.json at the repository root cannot be read");
  }
  for (const ws of workspaces) {
    try {
      const name = JSON.parse(await readFile(join(root, ws, "package.json"), "utf8")).name as string;
      await access(join(root, "node_modules", name));
    } catch {
      problems.push(`workspace ${ws} is not installed (run npm ci)`);
    }
  }
  for (const dep of ["ajv", "vite", "vitest", "typescript"]) {
    try {
      await stat(join(root, "node_modules", dep));
    } catch {
      problems.push(`dependency ${dep} is not installed (run npm ci)`);
    }
  }
  return check("install", "Workspace install", problems, `${workspaces.length} workspaces linked, dependencies present`);
}

/** Validates each record file; returns the parsed data when every file is valid. */
export async function checkRecords(root: string): Promise<{ checks: DoctorCheck[]; data: CoreData | null }> {
  const checks: DoctorCheck[] = [];
  const data: Partial<CoreData> = {};
  let allValid = true;
  for (const name of SCHEMA_NAMES) {
    const file = RECORD_FILES[name];
    let problems: string[];
    try {
      const record = await readRecord(root, name);
      problems = validateRecord(name, record).errors;
      if (!problems.length) (data as Record<string, unknown>)[name] = record;
    } catch (e) {
      problems = e instanceof RecordError ? e.problems : [String(e)];
    }
    if (problems.length) allValid = false;
    checks.push(check(`schema:${name}`, `Schema: ${file}`, problems, "valid"));
  }
  if (!allValid) {
    checks.push(check("integrity", "Cross-record integrity", [], "not checked: a record is invalid", "skip"));
    return { checks, data: null };
  }
  const full = data as CoreData;
  const problems = checkIntegrity(full);
  for (const d of full.knowledgeSources.documents) {
    if (d.contentFile) {
      try {
        await access(join(root, d.contentFile));
      } catch {
        problems.push(`knowledge document ${d.id}: content file ${d.contentFile} is missing`);
      }
    }
  }
  checks.push(check("integrity", "Cross-record integrity", problems, "ids unique, every reference resolves"));
  return { checks, data: full };
}

/** Every git source cited anywhere in the records, as unique repository@commit pairs. */
export function pinnedCommits(data: CoreData): { repository: string; commit: string; citedBy: string[] }[] {
  const map = new Map<string, { repository: string; commit: string; citedBy: Set<string> }>();
  const add = (s: Source | undefined, by: string) => {
    if (!s || s.type !== "git") return;
    const key = `${s.repository.toLowerCase()}@${s.commit}`;
    const entry = map.get(key) ?? { repository: s.repository, commit: s.commit, citedBy: new Set<string>() };
    entry.citedBy.add(by);
    map.set(key, entry);
  };
  const facts = ["repository", "status", "deploy", "rules", "tracker"] as const;
  for (const p of data.projects.projects) {
    for (const f of facts) {
      const fact = p[f] as { sources?: Source[]; checked?: Source[] };
      for (const s of fact.sources ?? fact.checked ?? []) add(s, `project ${p.id}`);
    }
    for (const o of p.overrides ?? []) add(o.source, `project ${p.id}`);
    for (const r of p.related ?? []) for (const s of r.sources) add(s, `project ${p.id}`);
  }
  for (const t of data.technologies.technologies) {
    add({ type: "git", repository: t.location.repository, path: t.location.path, commit: t.location.commit }, `technology ${t.id}`);
    for (const e of t.evidence) add(e.source, `technology ${t.id}`);
  }
  for (const d of data.knowledgeSources.documents) add(d.source, `knowledge ${d.id}`);
  for (const c of data.conflicts.conflicts) for (const s of c.statements) add(s.source, `conflict ${c.id}`);
  for (const d of data.engineeringDefects.defects) add(d.source, `defect ${d.id}`);
  return [...map.values()]
    .map((e) => ({ repository: e.repository, commit: e.commit, citedBy: [...e.citedBy].sort() }))
    .sort((a, b) => a.repository.localeCompare(b.repository) || a.commit.localeCompare(b.commit));
}

export async function checkPinnedCommits(data: CoreData, exists: CommitChecker): Promise<DoctorCheck> {
  const pins = pinnedCommits(data);
  const failures: string[] = [];
  const unverified: string[] = [];
  for (const pin of pins) {
    const r = await exists(pin.repository, pin.commit);
    if (r.exists) continue;
    const where = `${pin.repository}@${pin.commit.slice(0, 7)}`;
    if (r.reason === "auth-required") unverified.push(`${where} not verified: the repository requires sign-in (private) and no credentials are configured here (cited by ${pin.citedBy.join(", ")})`);
    else failures.push(`${where} ${r.reason === "missing" ? "no longer exists" : "could not be reached"}: ${r.detail} (cited by ${pin.citedBy.join(", ")})`);
  }
  const repos = new Set(pins.map((p) => p.repository.toLowerCase())).size;
  const verified = pins.length - failures.length - unverified.length;
  if (failures.length) return check("commits", "Pinned source commits", [...failures, ...unverified], "");
  if (unverified.length) return { id: "commits", label: "Pinned source commits", status: "warn", problems: unverified, detail: `${verified} of ${pins.length} commits verified; ${unverified.length} in private repositories not verified` };
  return check("commits", "Pinned source commits", [], `${pins.length} commits in ${repos} repositories exist`);
}

export async function runDoctor(root: string, options: DoctorOptions = {}): Promise<DoctorReport> {
  const checks: DoctorCheck[] = [checkNodeVersion(options.nodeVersion ?? process.version, options.minimumNode)];
  checks.push(await checkWorkspaceInstall(root));
  const records = await checkRecords(root);
  checks.push(...records.checks);
  if (!records.data) {
    checks.push(check("commits", "Pinned source commits", [], "not checked: a record is invalid", "skip"));
  } else if (options.offline) {
    checks.push(check("commits", "Pinned source commits", [], `skipped (--offline): ${pinnedCommits(records.data).length} commits not checked`, "skip"));
  } else {
    checks.push(await checkPinnedCommits(records.data, options.commitExists ?? gitCommitExists));
  }
  // A skipped check is not a pass, but it is not a failure either: doctor fails only on "fail".
  return { ok: checks.every((c) => c.status !== "fail"), checks };
}
