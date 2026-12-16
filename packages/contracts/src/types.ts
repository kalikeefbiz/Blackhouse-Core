// TypeScript mirrors of the JSON schemas in ../schemas. The schemas are the contract; these types must
// describe exactly the same shapes (test/contracts.test.ts validates fixtures typed with them).

export type Id = string;
export type Commit = string;

export interface GitSource {
  type: "git";
  repository: string;
  branch?: string;
  path: string;
  commit: Commit;
  lines?: [number, number];
}
export interface ExternalSource {
  type: "external";
  url: string;
  title: string;
  revision: string;
  section?: string;
}
export interface AssignmentSource {
  type: "assignment";
  assignment: string;
  date: string;
  quote?: string;
}
export type Source = GitSource | ExternalSource | AssignmentSource;

export interface Unknown {
  unknown: true;
  reason: string;
  checked?: Source[];
}
export interface None {
  none: true;
  note?: string;
  checked: Source[];
}
export interface Known<T> {
  value: T;
  sources: Source[];
  note?: string;
}
export type Fact<T> = Known<T> | Unknown | None;

export const isKnown = <T>(f: Fact<T>): f is Known<T> => "value" in f;
export const isUnknown = <T>(f: Fact<T>): f is Unknown => "unknown" in f;
export const isNone = <T>(f: Fact<T>): f is None => "none" in f;

export interface RepositoryValue {
  fullName: string;
  url: string;
  defaultBranch: string;
  workBranch?: string;
  path?: string;
  pinnedCommit?: Commit;
}
export interface DeployValue {
  target: string;
  url?: string;
  branch?: string;
  workflow?: string;
}
export interface FileValue {
  path: string;
  description?: string;
}
export type PrecedenceLevel = "studio" | "project" | "assignment";
export interface PrecedenceOverride {
  id: Id;
  level: PrecedenceLevel;
  appliesTo: string;
  effect: string;
  excerpt: string;
  source: GitSource;
}
export interface RelatedRepository {
  repository: string;
  relation: "frozen-predecessor" | "published-preview" | "reference";
  note?: string;
  pinnedCommit?: Commit;
  sources: Source[];
}
export type ProjectStatus = "active" | "paused" | "frozen";
export interface Project {
  id: Id;
  name: string;
  kind: "game" | "lab" | "website";
  repository: Fact<RepositoryValue>;
  status: Fact<ProjectStatus>;
  deploy: Fact<DeployValue>;
  rules: Fact<FileValue>;
  tracker: Fact<FileValue>;
  related?: RelatedRepository[];
  overrides?: PrecedenceOverride[];
  notes?: string[];
}
export interface ProjectRegistry {
  schemaVersion: 1;
  projects: Project[];
}

export type TechnologyStatus = "production" | "experimental" | "planned";
export interface Evidence {
  statement: string;
  source: Source;
}
export interface Technology {
  id: Id;
  name: string;
  version?: string;
  location: { repository: string; branch: string; path: string; commit: Commit; present: boolean; route?: string };
  status: TechnologyStatus;
  statusInSource?: string;
  ownerProject: Id;
  usedBy: Id[];
  area?: "lab" | "toolkit" | "world-engine" | "assets";
  neverStandard?: boolean;
  evidence: Evidence[];
  notes?: string[];
}
export interface TechnologyRegistry {
  schemaVersion: 1;
  technologies: Technology[];
}

export type DocumentKind =
  | "agents-rules" | "canon" | "architecture" | "standard" | "handoff" | "tracker" | "defect-log" | "spec";
export const DOCUMENT_KINDS: readonly DocumentKind[] = [
  "agents-rules", "canon", "architecture", "standard", "handoff", "tracker", "defect-log", "spec",
];
export interface KnowledgeDocument {
  id: Id;
  title: string;
  kind: DocumentKind;
  scope: Id;
  source: GitSource | ExternalSource;
  contentFile?: string;
  note?: string;
}
export interface KnowledgeSources {
  schemaVersion: 1;
  documents: KnowledgeDocument[];
}
export interface IndexedSection {
  heading: string;
  level: number;
  line: number;
  text: string;
}
export interface IndexedDocument {
  id: Id;
  sha256: string;
  sections: IndexedSection[];
}
export interface KnowledgeIndex {
  schemaVersion: 1;
  generator: string;
  documents: IndexedDocument[];
}

export interface ConflictStatement {
  level: PrecedenceLevel;
  excerpt: string;
  source: Source;
}
export interface Conflict {
  id: Id;
  topic: string;
  scopes: Id[];
  precedenceHint?: string;
  statements: ConflictStatement[];
}
export interface ConflictRegister {
  schemaVersion: 1;
  conflicts: Conflict[];
}

export type Detection = "automated" | "manual" | "agent-reported";
export const DETECTIONS: readonly Detection[] = ["automated", "manual", "agent-reported"];
export type DefectStatus = "open" | "resolved";
export const DEFECT_STATUSES: readonly DefectStatus[] = ["open", "resolved"];
export interface Defect {
  id: string;
  project: Id;
  title: string;
  detection: Detection;
  evidence: string;
  cause: string | Unknown;
  resolution: string | null | Unknown;
  regressionCase: string | null;
  status: DefectStatus;
  observation: "historical" | "measured";
  observedOn?: string;
  source: GitSource;
  notes?: string;
}
export interface DefectLedger {
  schemaVersion: 1;
  defects: Defect[];
}
