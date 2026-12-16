// Schema validation (Ajv, JSON Schema 2020-12) and the cross-record checks a schema can't express.
import Ajv2020 from "ajv/dist/2020.js";
import type { ErrorObject } from "ajv";
import { schemas, SCHEMA_NAMES, type SchemaName } from "@kalikeefbiz/bh-contracts";
import type { CoreData } from "./data.ts";

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

let ajv: InstanceType<typeof Ajv2020> | undefined;
function instance() {
  if (!ajv) {
    ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, allowUnionTypes: true });
    ajv.addSchema(schemas.common);
    for (const name of SCHEMA_NAMES) ajv.addSchema(schemas[name]);
  }
  return ajv;
}

const fmt = (e: ErrorObject) => `${e.instancePath || "/"} ${e.message ?? "is invalid"}${e.params && "allowedValues" in e.params ? ` (${(e.params.allowedValues as unknown[]).join(", ")})` : ""}`;

/** Validates one record against its schema. */
export function validateRecord(name: SchemaName, data: unknown): ValidationResult {
  const validate = instance().getSchema(schemas[name].$id);
  if (!validate) return { ok: false, errors: [`no schema registered for ${name}`] };
  const ok = validate(data) as boolean;
  // oneOf failures repeat every branch's errors; keep each message once.
  const errors = ok ? [] : [...new Set((validate.errors ?? []).map(fmt))];
  return { ok, errors };
}

/** Cross-record integrity: unique ids and every reference resolving. Returns one message per problem. */
export function checkIntegrity(data: CoreData): string[] {
  const problems: string[] = [];
  const dupes = (label: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) problems.push(`${label}: duplicate id "${id}"`);
      seen.add(id);
    }
    return seen;
  };
  const projectIds = dupes("registry/projects.json", data.projects.projects.map((p) => p.id));
  dupes("registry/technologies.json", data.technologies.technologies.map((t) => t.id));
  const docIds = dupes("knowledge/sources.json", data.knowledgeSources.documents.map((d) => d.id));
  dupes("knowledge/conflicts.json", data.conflicts.conflicts.map((c) => c.id));
  dupes("ledgers/engineering-defects.json", data.engineeringDefects.defects.map((d) => d.id));

  const scopeOk = (s: string) => s === "studio" || projectIds.has(s);
  for (const t of data.technologies.technologies) {
    if (!projectIds.has(t.ownerProject)) problems.push(`technology ${t.id}: owner project "${t.ownerProject}" is not registered`);
    for (const u of t.usedBy) if (!projectIds.has(u)) problems.push(`technology ${t.id}: usedBy "${u}" is not registered`);
  }
  for (const d of data.knowledgeSources.documents) {
    if (!scopeOk(d.scope)) problems.push(`knowledge document ${d.id}: scope "${d.scope}" is neither studio nor a project`);
  }
  const indexed = new Set(data.knowledgeIndex.documents.map((d) => d.id));
  for (const id of docIds) if (!indexed.has(id)) problems.push(`knowledge document ${id} is listed in sources.json but missing from index.json`);
  for (const id of indexed) if (!docIds.has(id)) problems.push(`knowledge index has "${id}", which sources.json does not list`);
  for (const c of data.conflicts.conflicts) {
    for (const s of c.scopes) if (!scopeOk(s)) problems.push(`conflict ${c.id}: scope "${s}" is neither studio nor a project`);
  }
  for (const d of data.engineeringDefects.defects) {
    if (!projectIds.has(d.project)) problems.push(`defect ${d.id}: project "${d.project}" is not registered`);
  }
  return problems;
}
