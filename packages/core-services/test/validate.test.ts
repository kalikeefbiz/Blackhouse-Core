import { describe, expect, it } from "vitest";
import { checkIntegrity, validateRecord } from "@kalikeefbiz/bh-core-services";
import { clone, fixtures, repository } from "../../../tests/helpers.ts";

describe("validateRecord", () => {
  it("reports each error once with its path", () => {
    const r = validateRecord("projects", { schemaVersion: 1, projects: [{ id: "Bad Id" }] });
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => e.startsWith("/projects/0/id"))).toBe(true);
    expect(new Set(r.errors).size).toBe(r.errors.length);
  });
});

describe("checkIntegrity", () => {
  it("passes on the fixture and repository records", () => {
    expect(checkIntegrity(fixtures())).toEqual([]);
    expect(checkIntegrity(repository())).toEqual([]);
  });
  it("finds duplicate ids and dangling references", () => {
    const d = clone(fixtures());
    d.projects.projects.push(clone(d.projects.projects[0]!));
    d.technologies.technologies[0]!.ownerProject = "ghost";
    d.technologies.technologies[0]!.usedBy = ["ghost"];
    d.engineeringDefects.defects[0]!.project = "ghost";
    d.knowledgeSources.documents[0]!.scope = "ghost";
    d.conflicts.conflicts[0]!.scopes = ["ghost"];
    const p = checkIntegrity(d);
    expect(p).toContain('registry/projects.json: duplicate id "harbor-run"');
    expect(p.filter((x) => x.includes('"ghost"'))).toHaveLength(5);
  });
  it("finds documents missing from the index and index entries without a source", () => {
    const d = clone(fixtures());
    d.knowledgeIndex.documents[0]!.id = "orphan";
    const p = checkIntegrity(d);
    expect(p).toContain("knowledge document harbor-agents is listed in sources.json but missing from index.json");
    expect(p).toContain('knowledge index has "orphan", which sources.json does not list');
  });
});
