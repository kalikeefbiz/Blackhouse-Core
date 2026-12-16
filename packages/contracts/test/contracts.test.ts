import { describe, expect, it } from "vitest";
import { SCHEMA_NAMES, schemas } from "@kalikeefbiz/bh-contracts";
import { validateRecord } from "@kalikeefbiz/bh-core-services";
import { clone, fixtures, repository } from "../../../tests/helpers.ts";

describe("schemas", () => {
  it("every schema declares the 2020-12 dialect and a unique $id", () => {
    const ids = new Set<string>();
    for (const s of Object.values(schemas)) {
      expect(s.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
      expect(ids.has(s.$id)).toBe(false);
      ids.add(s.$id);
    }
  });

  for (const [label, load] of [["repository records", repository], ["fixture records", fixtures]] as const) {
    it(`accepts the ${label}`, () => {
      const data = load();
      for (const name of SCHEMA_NAMES) expect(validateRecord(name, data[name]).errors, name).toEqual([]);
    });
  }

  it("rejects a project status outside the vocabulary", () => {
    const d = clone(fixtures().projects);
    (d.projects[0]!.status as { value: string }).value = "done";
    const r = validateRecord("projects", d);
    expect(r.ok).toBe(false);
  });

  it("rejects a fact with neither sources nor a reason", () => {
    const d = clone(fixtures().projects) as unknown as { projects: Record<string, unknown>[] };
    d.projects[0]!.deploy = { value: { target: "x" }, sources: [] };
    expect(validateRecord("projects", d).ok).toBe(false);
    d.projects[0]!.deploy = { unknown: true, reason: "short" };
    expect(validateRecord("projects", d).ok).toBe(false);
  });

  it("rejects an abbreviated commit", () => {
    const d = clone(fixtures().technologies);
    d.technologies[0]!.location.commit = "1111111";
    expect(validateRecord("technologies", d).ok).toBe(false);
  });

  it("rejects a technology status outside production, experimental, planned", () => {
    const d = clone(fixtures().technologies) as unknown as { technologies: { status: string }[] };
    d.technologies[0]!.status = "active";
    expect(validateRecord("technologies", d).ok).toBe(false);
  });

  it("rejects a knowledge document of an unknown kind", () => {
    const d = clone(fixtures().knowledgeSources) as unknown as { documents: { kind: string }[] };
    d.documents[0]!.kind = "summary";
    expect(validateRecord("knowledgeSources", d).ok).toBe(false);
  });

  it("rejects a conflict with only one side", () => {
    const d = clone(fixtures().conflicts);
    d.conflicts[0]!.statements = d.conflicts[0]!.statements.slice(0, 1);
    expect(validateRecord("conflicts", d).ok).toBe(false);
  });

  it("rejects a defect without a source commit or with a bad id", () => {
    const d = clone(fixtures().engineeringDefects) as unknown as { defects: Record<string, unknown>[] };
    const good = clone(d.defects[0]!);
    delete d.defects[0]!.source;
    expect(validateRecord("engineeringDefects", d).ok).toBe(false);
    d.defects[0] = { ...good, id: "BUG-1" };
    expect(validateRecord("engineeringDefects", d).ok).toBe(false);
    d.defects[0] = { ...good, detection: "guessed" };
    expect(validateRecord("engineeringDefects", d).ok).toBe(false);
  });
});
