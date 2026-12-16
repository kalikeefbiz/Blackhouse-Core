export * from "./types.ts";
import common from "../schemas/common.schema.json" with { type: "json" };
import projects from "../schemas/projects.schema.json" with { type: "json" };
import technologies from "../schemas/technologies.schema.json" with { type: "json" };
import knowledgeSources from "../schemas/knowledge-sources.schema.json" with { type: "json" };
import knowledgeIndex from "../schemas/knowledge-index.schema.json" with { type: "json" };
import conflicts from "../schemas/conflicts.schema.json" with { type: "json" };
import engineeringDefects from "../schemas/engineering-defects.schema.json" with { type: "json" };

/** Every record schema, keyed by the record it validates. `common` holds shared definitions. */
export const schemas = {
  common,
  projects,
  technologies,
  knowledgeSources,
  knowledgeIndex,
  conflicts,
  engineeringDefects,
} as const;

export type SchemaName = Exclude<keyof typeof schemas, "common">;
export const SCHEMA_NAMES: readonly SchemaName[] = [
  "projects", "technologies", "knowledgeSources", "knowledgeIndex", "conflicts", "engineeringDefects",
];
