// bh: the Black House Core command line. Parsing and printing only; every operation is a call into
// @kalikeefbiz/bh-core-services. Exit codes: 0 success, 1 failure, 2 usage error.
import { parseArgs } from "node:util";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  appendDefect, inspectProject, LedgerInputError, listDefects, listProjects, loadCoreData, NotFoundError,
  RecordError, runDoctor, searchKnowledge, type DoctorOptions,
} from "@kalikeefbiz/bh-core-services";
import { DETECTIONS, DOCUMENT_KINDS, DEFECT_STATUSES, type DefectStatus, type Detection, type DocumentKind } from "@kalikeefbiz/bh-contracts";
import * as fmt from "./format.ts";

export interface IO {
  out(text: string): void;
  err(text: string): void;
  root?: string;
  doctor?: DoctorOptions;
}
const defaultIO: IO = { out: (t) => process.stdout.write(t + "\n"), err: (t) => process.stderr.write(t + "\n") };

const USAGE = `bh: Black House Core

Usage:
  bh doctor [--offline]                         check Node, install, records and pinned commits
  bh project list                               registered projects with status and repository
  bh project inspect <id>                       one project: repository, deploy, rules, technologies,
                                                open defects, precedence overrides and source conflicts
  bh knowledge search <query> [--limit n] [--scope id] [--kind kind]
                                                ranked matches with repository, path, commit and heading
  bh ledger list [--project id] [--status open|resolved]
  bh ledger add --project id --title text --detection automated|manual|agent-reported
                --evidence path-or-link --status open|resolved
                --source-repo owner/name --source-path path --source-commit sha
                [--cause text] [--resolution text] [--regression text] [--observed-on YYYY-MM-DD]
                [--observation historical|measured] [--notes text]

Every command accepts --json and --root <dir> (default: the Core checkout containing this CLI).`;

class UsageError extends Error {}

/** The repository root: --root, then BH_ROOT, then the checkout this CLI lives in, then the working directory. */
export function findRoot(explicit?: string): string {
  if (explicit) return resolve(explicit);
  if (process.env.BH_ROOT) return resolve(process.env.BH_ROOT);
  for (const start of [dirname(fileURLToPath(import.meta.url)), process.cwd()]) {
    let dir = start;
    for (;;) {
      if (existsSync(join(dir, "registry", "projects.json"))) return dir;
      const up = dirname(dir);
      if (up === dir) break;
      dir = up;
    }
  }
  return process.cwd();
}

function pick<T extends string>(value: string | undefined, allowed: readonly T[], flag: string): T | undefined {
  if (value === undefined) return undefined;
  if (!allowed.includes(value as T)) throw new UsageError(`${flag} must be one of: ${allowed.join(", ")}`);
  return value as T;
}
function required(values: Record<string, unknown>, names: string[]) {
  const missing = names.filter((n) => typeof values[n] !== "string" || !(values[n] as string).trim());
  if (missing.length) throw new UsageError(`missing ${missing.map((m) => `--${m}`).join(", ")}`);
}

export async function main(argv: string[], io: IO = defaultIO): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      strict: true,
      options: {
        json: { type: "boolean" }, help: { type: "boolean", short: "h" }, root: { type: "string" },
        offline: { type: "boolean" }, limit: { type: "string" }, scope: { type: "string" }, kind: { type: "string" },
        project: { type: "string" }, status: { type: "string" }, title: { type: "string" }, detection: { type: "string" },
        evidence: { type: "string" }, cause: { type: "string" }, resolution: { type: "string" }, regression: { type: "string" },
        "observed-on": { type: "string" }, observation: { type: "string" }, notes: { type: "string" },
        "source-repo": { type: "string" }, "source-path": { type: "string" }, "source-commit": { type: "string" },
      },
    });
  } catch (e) {
    io.err(`bh: ${(e as Error).message}\n\n${USAGE}`);
    return 2;
  }
  const { values, positionals } = parsed;
  const json = Boolean(values.json);
  const print = (data: unknown, text: string) => io.out(json ? JSON.stringify(data, null, 2) : text);
  const [group, action, ...rest] = positionals;
  if (values.help || !group) {
    io.out(USAGE);
    return values.help ? 0 : 2;
  }
  const root = io.root ?? findRoot(values.root);

  try {
    if (group === "doctor" && !action) {
      const report = await runDoctor(root, { ...io.doctor, offline: Boolean(values.offline) || io.doctor?.offline });
      print(report, fmt.doctor(report));
      return report.ok ? 0 : 1;
    }
    if (group === "project" && action === "list" && !rest.length) {
      const projects = listProjects(await loadCoreData(root));
      print({ projects }, fmt.projectList(projects));
      return 0;
    }
    if (group === "project" && action === "inspect") {
      if (rest.length !== 1) throw new UsageError("bh project inspect takes exactly one project id");
      const inspection = inspectProject(await loadCoreData(root), rest[0]!);
      print(inspection, fmt.projectInspection(inspection));
      return 0;
    }
    if (group === "knowledge" && action === "search") {
      const query = rest.join(" ").trim();
      if (!query) throw new UsageError("bh knowledge search needs a query");
      const limit = values.limit === undefined ? 10 : Number(values.limit);
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new UsageError("--limit must be a whole number from 1 to 100");
      const kind = pick<DocumentKind>(values.kind, DOCUMENT_KINDS, "--kind");
      const hits = searchKnowledge(await loadCoreData(root), query, { limit, ...(values.scope ? { scope: values.scope } : {}), ...(kind ? { kind } : {}) });
      print({ query, hits }, fmt.searchHits(query, hits));
      return 0;
    }
    if (group === "ledger" && action === "list" && !rest.length) {
      const status = pick<DefectStatus>(values.status, DEFECT_STATUSES, "--status");
      const defects = listDefects(await loadCoreData(root), { ...(values.project ? { project: values.project } : {}), ...(status ? { status } : {}) });
      print({ defects }, fmt.defectList(defects));
      return 0;
    }
    if (group === "ledger" && action === "add" && !rest.length) {
      required(values, ["project", "title", "detection", "evidence", "status", "source-repo", "source-path", "source-commit"]);
      const observation = pick(values.observation, ["historical", "measured"] as const, "--observation");
      const defect = await appendDefect(root, {
        project: values.project!,
        title: values.title!,
        detection: pick<Detection>(values.detection, DETECTIONS, "--detection")!,
        evidence: values.evidence!,
        status: pick<DefectStatus>(values.status, DEFECT_STATUSES, "--status")!,
        source: { type: "git", repository: values["source-repo"]!, path: values["source-path"]!, commit: values["source-commit"]! },
        ...(values.cause ? { cause: values.cause } : {}),
        ...(values.resolution ? { resolution: values.resolution } : {}),
        ...(values.regression ? { regressionCase: values.regression } : {}),
        ...(values["observed-on"] ? { observedOn: values["observed-on"] } : {}),
        ...(observation ? { observation } : {}),
        ...(values.notes ? { notes: values.notes } : {}),
      });
      print({ added: defect }, `Recorded ${defect.id} in ledgers/engineering-defects.json\n\n${fmt.defectList([defect])}`);
      return 0;
    }
    throw new UsageError(`unknown command: ${positionals.join(" ")}`);
  } catch (e) {
    if (e instanceof UsageError) {
      io.err(`bh: ${e.message}\n\n${USAGE}`);
      return 2;
    }
    const error = e instanceof NotFoundError
      ? { error: "not-found", message: e.message, suggestions: e.suggestions }
      : e instanceof LedgerInputError
        ? { error: "invalid-input", message: e.message, problems: e.problems }
        : e instanceof RecordError
          ? { error: "invalid-record", message: e.message, file: e.file, problems: e.problems }
          : { error: "failed", message: (e as Error).message ?? String(e) };
    if (json) io.out(JSON.stringify(error, null, 2));
    else io.err(`bh: ${error.message}`);
    return 1;
  }
}
