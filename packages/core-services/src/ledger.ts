// The engineering defect ledger: read and query (pure) and the input checks for appending.
import { DETECTIONS, DEFECT_STATUSES, type Defect, type DefectStatus, type Detection, type GitSource } from "@kalikeefbiz/bh-contracts";
import type { CoreData } from "./data.ts";

export interface LedgerFilter {
  project?: string;
  status?: DefectStatus;
}

export function listDefects(data: CoreData, filter: LedgerFilter = {}): Defect[] {
  return data.engineeringDefects.defects.filter(
    (d) => (!filter.project || d.project === filter.project) && (!filter.status || d.status === filter.status),
  );
}

export function nextDefectId(defects: readonly Defect[]): string {
  const max = defects.reduce((m, d) => Math.max(m, Number(d.id.slice(4)) || 0), 0);
  return `ENG-${String(max + 1).padStart(4, "0")}`;
}

/** What a caller supplies to record a defect. The ledger assigns the id. */
export interface DefectInput {
  project: string;
  title: string;
  detection: Detection;
  evidence: string;
  cause?: string;
  resolution?: string;
  regressionCase?: string;
  status: DefectStatus;
  /** historical: copied from a source as stated, not re-measured. Default: measured. */
  observation?: "historical" | "measured";
  observedOn?: string;
  source: GitSource;
  notes?: string;
}

/** Builds the ledger entry for an input. Missing cause is recorded as unknown, with the reason. */
export function buildDefect(data: CoreData, input: DefectInput): Defect {
  const problems: string[] = [];
  if (!data.projects.projects.some((p) => p.id === input.project)) problems.push(`project "${input.project}" is not registered`);
  if (!DETECTIONS.includes(input.detection)) problems.push(`detection must be one of ${DETECTIONS.join(", ")}`);
  if (!DEFECT_STATUSES.includes(input.status)) problems.push(`status must be one of ${DEFECT_STATUSES.join(", ")}`);
  if (input.status === "resolved" && !input.resolution) problems.push("a resolved defect needs --resolution");
  if (problems.length) throw new LedgerInputError(problems);
  const defect: Defect = {
    id: nextDefectId(data.engineeringDefects.defects),
    project: input.project,
    title: input.title,
    detection: input.detection,
    evidence: input.evidence,
    cause: input.cause ?? { unknown: true, reason: "No cause was given when this defect was recorded." },
    resolution: input.resolution ?? null,
    regressionCase: input.regressionCase ?? null,
    status: input.status,
    observation: input.observation ?? "measured",
    source: input.source,
  };
  if (input.observedOn) defect.observedOn = input.observedOn;
  if (input.notes) defect.notes = input.notes;
  return defect;
}

export class LedgerInputError extends Error {
  readonly problems: string[];
  constructor(problems: string[]) {
    super(`Invalid defect: ${problems.join("; ")}`);
    this.name = "LedgerInputError";
    this.problems = problems;
  }
}
