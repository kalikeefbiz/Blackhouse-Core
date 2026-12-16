// The Core records as one object. Git is the source of truth: these are the files in the repository.
import type {
  ConflictRegister, DefectLedger, KnowledgeIndex, KnowledgeSources, ProjectRegistry, TechnologyRegistry,
} from "@kalikeefbiz/bh-contracts";
import type { SchemaName } from "@kalikeefbiz/bh-contracts";

export interface CoreData {
  projects: ProjectRegistry;
  technologies: TechnologyRegistry;
  knowledgeSources: KnowledgeSources;
  knowledgeIndex: KnowledgeIndex;
  conflicts: ConflictRegister;
  engineeringDefects: DefectLedger;
}

/** Where each record lives, relative to the repository root, and the schema that validates it. */
export const RECORD_FILES: Record<SchemaName, string> = {
  projects: "registry/projects.json",
  technologies: "registry/technologies.json",
  knowledgeSources: "knowledge/sources.json",
  knowledgeIndex: "knowledge/index.json",
  conflicts: "knowledge/conflicts.json",
  engineeringDefects: "ledgers/engineering-defects.json",
};
