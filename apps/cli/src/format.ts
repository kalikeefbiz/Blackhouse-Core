// Plain-text rendering of service results for the terminal. No logic beyond layout.
import { isKnown, isNone, type Fact, type Source, type Defect } from "@kalikeefbiz/bh-contracts";
import type { DoctorReport, ProjectInspection, ProjectSummary, SearchHit } from "@kalikeefbiz/bh-core-services";

const short = (sha: string) => sha.slice(0, 7);

export function source(s: Source): string {
  if (s.type === "git") return `${s.repository}${s.branch ? `@${s.branch}` : ""}:${s.path}${s.lines ? `#L${s.lines[0]}-${s.lines[1]}` : ""} (${short(s.commit)})`;
  if (s.type === "external") return `${s.title} <${s.url}> rev ${s.revision}`;
  return `assignment "${s.assignment}" (${s.date})`;
}

function table(rows: string[][]): string {
  const widths = rows[0]!.map((_, i) => Math.max(...rows.map((r) => (r[i] ?? "").length)));
  return rows.map((r) => r.map((c, i) => (i === r.length - 1 ? c : c.padEnd(widths[i]!))).join("  ").trimEnd()).join("\n");
}

export function doctor(report: DoctorReport): string {
  const mark = { pass: "ok  ", fail: "FAIL", warn: "warn", skip: "skip" } as const;
  const lines = report.checks.flatMap((c) => [
    `${mark[c.status]}  ${c.label}: ${c.detail}`,
    ...c.problems.map((p) => `        - ${p}`),
  ]);
  const failed = report.checks.filter((c) => c.status === "fail").length;
  const warned = report.checks.filter((c) => c.status === "warn").length;
  lines.push("", report.ok ? (warned ? `Healthy, with ${warned} warning${warned === 1 ? "" : "s"}.` : "Healthy.") : `${failed} check${failed === 1 ? "" : "s"} failed.`);
  return lines.join("\n");
}

export function projectList(projects: ProjectSummary[]): string {
  if (!projects.length) return "No projects are registered.";
  const rows = [["ID", "STATUS", "REPOSITORY", "DEPLOY"], ...projects.map((p) => [p.id, p.status, p.repository, p.deployUrl ?? "unknown"])];
  const unknowns = projects.filter((p) => p.unknownFields.length).map((p) => `  ${p.id}: ${p.unknownFields.join(", ")}`);
  return table(rows) + (unknowns.length ? `\n\nUnknown values (see bh project inspect <id> for the reason):\n${unknowns.join("\n")}` : "");
}

function fact<T>(label: string, f: Fact<T>, show: (v: T) => string): string[] {
  if (isKnown(f)) return [`${label}: ${show(f.value)}`, ...f.sources.map((s) => `    source: ${source(s)}`), ...(f.note ? [`    note: ${f.note}`] : [])];
  if (isNone(f)) return [`${label}: none`, ...(f.note ? [`    ${f.note}`] : []), ...f.checked.map((s) => `    checked: ${source(s)}`)];
  return [`${label}: unknown`, `    why: ${f.reason}`, ...(f.checked ?? []).map((s) => `    checked: ${source(s)}`)];
}

export function projectInspection(i: ProjectInspection): string {
  const p = i.project;
  const out: string[] = [`${p.name} (${p.id}, ${p.kind})`, ""];
  out.push(...fact("Repository", p.repository, (r) => `${r.fullName}, default branch ${r.defaultBranch}${r.workBranch ? `, work branch ${r.workBranch}` : ""}${r.path ? `, path ${r.path}` : ""}${r.pinnedCommit ? `, pinned ${short(r.pinnedCommit)}` : ""}`));
  out.push(...fact("Status", p.status, (s) => s));
  out.push(...fact("Deploy", p.deploy, (d) => [d.target, d.url, d.branch && `branch ${d.branch}`, d.workflow].filter(Boolean).join(", ")));
  out.push(...fact("Rules file", p.rules, (f) => f.path));
  out.push(...fact("Tracker", p.tracker, (f) => f.path));
  for (const r of p.related ?? []) out.push(`Related: ${r.repository} (${r.relation})${r.note ? `: ${r.note}` : ""}`);

  out.push("", "Precedence overrides:");
  if (!i.overrides.length) out.push("  none recorded");
  for (const o of i.overrides) {
    out.push(`  [${o.level}] ${o.id}: applies to ${o.appliesTo}`, `    effect: ${o.effect}`, `    source: ${source(o.source)}`, `    text: "${o.excerpt}"`);
  }

  out.push("", "Technologies:");
  if (!i.technologies.owned.length && !i.technologies.used.length) out.push("  none registered");
  for (const t of i.technologies.owned) out.push(`  owns  ${t.id} (${t.status})${t.neverStandard ? " never a standard" : ""}: ${t.location.repository}:${t.location.path}`);
  for (const t of i.technologies.used) out.push(`  uses  ${t.id} (${t.status}), owned by ${t.ownerProject}`);

  out.push("", "Open defects:");
  if (!i.openDefects.length) out.push("  none in ledgers/engineering-defects.json");
  for (const d of i.openDefects) out.push(`  ${d.id} ${d.title} (${d.detection}, ${d.observation})`);

  out.push("", "Source conflicts (reported, not resolved):");
  if (!i.conflicts.length) out.push("  none recorded");
  for (const c of i.conflicts) {
    out.push(`  ${c.id}: ${c.topic}`);
    for (const s of c.statements) out.push(`    [${s.level}] ${source(s.source)}`, `      "${s.excerpt}"`);
  }

  out.push("", `Indexed documents (${i.documents.length}):`);
  for (const d of i.documents) out.push(`  ${d.kind.padEnd(12)} ${d.source.type === "git" ? `${d.source.path} (${short(d.source.commit)})` : d.source.url}`);
  return out.join("\n");
}

export function searchHits(query: string, hits: SearchHit[]): string {
  if (!hits.length) return `No matches for "${query}".`;
  return hits.map((h, n) => [
    `${n + 1}. ${h.heading}  [score ${h.score.toFixed(2)}]`,
    `   ${h.repository ? `${h.repository}:${h.path}#L${h.line} @ ${short(h.commit!)}` : `${h.title} (${h.url})`}  ${h.kind}, ${h.scope}`,
    `   ${h.snippet}`,
  ].join("\n")).join("\n\n");
}

const text = (v: Defect["cause"] | Defect["resolution"]) => v === null ? "none yet" : typeof v === "string" ? v : `unknown (${v.reason})`;

export function defectList(defects: Defect[]): string {
  if (!defects.length) return "No defects match.";
  return defects.map((d) => [
    `${d.id}  [${d.status}] ${d.project}: ${d.title}`,
    `   detection ${d.detection}; ${d.observation === "historical" ? "historical observation, not re-measured" : "measured"}${d.observedOn ? ` (${d.observedOn})` : ""}`,
    `   evidence: ${d.evidence}`,
    `   cause: ${text(d.cause)}`,
    `   resolution: ${text(d.resolution)}`,
    ...(d.regressionCase ? [`   regression case: ${d.regressionCase}`] : []),
    `   source: ${source(d.source)}`,
  ].join("\n")).join("\n\n");
}
