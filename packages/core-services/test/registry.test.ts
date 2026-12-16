import { describe, expect, it } from "vitest";
import { inspectProject, listProjects, listTechnologies, NotFoundError } from "@kalikeefbiz/bh-core-services";
import { fixtures, repository } from "../../../tests/helpers.ts";

describe("listProjects", () => {
  it("lists every project with status, repository and unknown fields", () => {
    const list = listProjects(fixtures());
    expect(list.map((p) => p.id)).toEqual(["harbor-run", "field-lab", "example-site"]);
    expect(list[0]).toMatchObject({ status: "active", repository: "example-studio/harbor-run", deployUrl: "https://example.com/harbor-run/", unknownFields: [] });
    expect(list[1]).toMatchObject({ status: "unknown", unknownFields: ["status"] });
    expect(list[2]).toMatchObject({ status: "paused", deployUrl: null, unknownFields: ["deploy"] });
  });
  it("shows a work branch with the repository", () => {
    const hellmaw = listProjects(repository()).find((p) => p.id === "hellmaw")!;
    expect(hellmaw.repository).toBe("kalikeefbiz/BlackHouse@hellmaw-game");
  });
});

describe("inspectProject", () => {
  it("collects technologies, open defects, overrides, conflicts and documents", () => {
    const i = inspectProject(fixtures(), "harbor-run");
    expect(i.technologies.owned.map((t) => t.id)).toEqual(["tide-sim", "fixture-engine"]);
    expect(i.openDefects.map((d) => d.id)).toEqual(["ENG-0001"]);
    expect(i.overrides.map((o) => o.id)).toEqual(["fixture-override"]);
    expect(i.conflicts.map((c) => c.id)).toEqual(["fixture-clock"]);
    expect(i.documents.map((d) => d.id)).toEqual(["harbor-agents", "harbor-tracker"]);
  });
  it("lists technologies a project uses but does not own", () => {
    const data = fixtures();
    data.technologies.technologies[1]!.usedBy = ["harbor-run"];
    expect(inspectProject(data, "harbor-run").technologies.used.map((t) => t.id)).toEqual(["gait-bench"]);
  });
  it("surfaces Hood Hero's Astra exemption as a project-level override", () => {
    const i = inspectProject(repository(), "hood-hero");
    const o = i.overrides.find((x) => x.id === "astra-exemption")!;
    expect(o.level).toBe("project");
    expect(o.excerpt).toContain("GPT-6.3 Astra");
    expect(o.source).toMatchObject({ repository: "kalikeefbiz/Hood-Hero-Lab", path: "AGENTS.md", lines: [1, 9] });
    expect(i.conflicts.map((c) => c.id)).toContain("astra-exemption");
  });
  it("throws NotFoundError naming the registered ids", () => {
    expect(() => inspectProject(fixtures(), "harbor")).toThrow(NotFoundError);
    try {
      inspectProject(fixtures(), "harbor");
    } catch (e) {
      expect((e as NotFoundError).suggestions).toEqual(["harbor-run"]);
      expect((e as Error).message).toContain("field-lab");
    }
  });
});

describe("listTechnologies", () => {
  it("returns all, or those a project owns or uses", () => {
    expect(listTechnologies(fixtures())).toHaveLength(4);
    expect(listTechnologies(fixtures(), "field-lab").map((t) => t.id)).toEqual(["gait-bench", "crate-kit"]);
  });
  it("registers Hood Hero character work as experimental and never a standard", () => {
    const techs = listTechnologies(repository());
    for (const id of ["bh-lab-hero-fitting-room", "hood-hero-character-pipeline"]) {
      const t = techs.find((x) => x.id === id)!;
      expect(t.status).toBe("experimental");
      expect(t.neverStandard).toBe(true);
    }
  });
});
