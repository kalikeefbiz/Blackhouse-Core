import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { appendDefect, buildDefect, LedgerInputError, listDefects, nextDefectId, RecordError } from "@kalikeefbiz/bh-core-services";
import { fixtures, readJson, tempRoot } from "../../../tests/helpers.ts";

const input = {
  project: "harbor-run", title: "Gulls clip through the crane", detection: "manual" as const, evidence: "docs/TRACKER.md#L20",
  status: "open" as const, source: { type: "git" as const, repository: "example-studio/harbor-run", path: "docs/TRACKER.md", commit: "1".repeat(40) },
};

describe("ledger queries", () => {
  it("filters by project and status", () => {
    expect(listDefects(fixtures()).map((d) => d.id)).toEqual(["ENG-0001", "ENG-0002"]);
    expect(listDefects(fixtures(), { status: "resolved" }).map((d) => d.id)).toEqual(["ENG-0002"]);
    expect(listDefects(fixtures(), { project: "field-lab" })).toEqual([]);
  });
  it("numbers the next defect after the highest id", () => {
    expect(nextDefectId(fixtures().engineeringDefects.defects)).toBe("ENG-0003");
    expect(nextDefectId([])).toBe("ENG-0001");
  });
});

describe("buildDefect", () => {
  it("records a missing cause as unknown, with the reason", () => {
    const d = buildDefect(fixtures(), input);
    expect(d).toMatchObject({ id: "ENG-0003", observation: "measured", resolution: null, regressionCase: null });
    expect(d.cause).toEqual({ unknown: true, reason: expect.any(String) });
  });
  it("rejects an unregistered project, a bad detection and a resolved defect without a resolution", () => {
    expect(() => buildDefect(fixtures(), { ...input, project: "nope" })).toThrow(LedgerInputError);
    expect(() => buildDefect(fixtures(), { ...input, detection: "guess" as never })).toThrow(/detection/);
    expect(() => buildDefect(fixtures(), { ...input, status: "resolved" })).toThrow(/resolution/);
  });
});

describe("appendDefect", () => {
  it("appends a schema-valid entry to the ledger file", async () => {
    const root = tempRoot();
    const d = await appendDefect(root, { ...input, cause: "Crane collider too small.", observedOn: "2026-02-01" });
    const ledger = readJson(join(root, "ledgers/engineering-defects.json"));
    expect(ledger.defects).toHaveLength(3);
    expect(ledger.defects[2]).toEqual(d);
    expect(d.cause).toBe("Crane collider too small.");
  });
  it("refuses an entry the schema rejects and leaves the file unchanged", async () => {
    const root = tempRoot();
    const before = readJson(join(root, "ledgers/engineering-defects.json"));
    await expect(appendDefect(root, { ...input, source: { ...input.source, commit: "abc" } })).rejects.toThrow(RecordError);
    expect(readJson(join(root, "ledgers/engineering-defects.json"))).toEqual(before);
  });
});
