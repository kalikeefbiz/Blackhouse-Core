// Registry queries. Pure functions over CoreData: the CLI and the workspace both call these.
import { isKnown, type Conflict, type Defect, type KnowledgeDocument, type PrecedenceOverride, type Project, type Technology } from "@kalikeefbiz/bh-contracts";
import type { CoreData } from "./data.ts";

export interface ProjectSummary {
  id: string;
  name: string;
  kind: Project["kind"];
  status: string;
  repository: string;
  deployUrl: string | null;
  unknownFields: string[];
}

const FACT_FIELDS = ["repository", "status", "deploy", "rules", "tracker"] as const;

/** Every registered project with its status and repository; unknown values say "unknown". */
export function listProjects(data: CoreData): ProjectSummary[] {
  return data.projects.projects.map((p) => {
    const repo = isKnown(p.repository) ? p.repository.value : null;
    return {
      id: p.id,
      name: p.name,
      kind: p.kind,
      status: isKnown(p.status) ? p.status.value : "unknown",
      repository: repo ? `${repo.fullName}${repo.workBranch ? `@${repo.workBranch}` : ""}` : "unknown",
      deployUrl: isKnown(p.deploy) ? (p.deploy.value.url ?? null) : null,
      unknownFields: FACT_FIELDS.filter((f) => "unknown" in p[f]),
    };
  });
}

export interface ProjectInspection {
  project: Project;
  technologies: { owned: Technology[]; used: Technology[] };
  openDefects: Defect[];
  overrides: PrecedenceOverride[];
  conflicts: Conflict[];
  documents: KnowledgeDocument[];
}

export class NotFoundError extends Error {
  readonly suggestions: string[];
  constructor(message: string, suggestions: string[]) {
    super(message);
    this.name = "NotFoundError";
    this.suggestions = suggestions;
  }
}

/** Everything Core knows about one project, with every precedence override and source conflict surfaced. */
export function inspectProject(data: CoreData, id: string): ProjectInspection {
  const project = data.projects.projects.find((p) => p.id === id);
  if (!project) {
    const ids = data.projects.projects.map((p) => p.id);
    throw new NotFoundError(`No project "${id}". Registered: ${ids.join(", ")}.`, ids.filter((i) => i.includes(id) || id.includes(i)));
  }
  const techs = data.technologies.technologies;
  return {
    project,
    technologies: {
      owned: techs.filter((t) => t.ownerProject === id),
      used: techs.filter((t) => t.ownerProject !== id && t.usedBy.includes(id)),
    },
    openDefects: data.engineeringDefects.defects.filter((d) => d.project === id && d.status === "open"),
    overrides: project.overrides ?? [],
    conflicts: data.conflicts.conflicts.filter((c) => c.scopes.includes(id)),
    documents: data.knowledgeSources.documents.filter((d) => d.scope === id),
  };
}

/** Technologies, optionally only those a project owns or uses. */
export function listTechnologies(data: CoreData, project?: string): Technology[] {
  const all = data.technologies.technologies;
  return project ? all.filter((t) => t.ownerProject === project || t.usedBy.includes(project)) : all;
}
