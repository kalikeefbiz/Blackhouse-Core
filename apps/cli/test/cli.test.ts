import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { main, type IO } from "@kalikeefbiz/bh-cli";
import { readJson, tempRoot } from "../../../tests/helpers.ts";

async function bh(args: string[], root = tempRoot({ install: true }), doctor: IO["doctor"] = { commitExists: async () => ({ exists: true }) }) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await main(args, { out: (t) => out.push(t), err: (t) => err.push(t), root, doctor });
  return { code, out: out.join("\n"), err: err.join("\n"), root };
}

describe("bh", () => {
  it("prints usage and exits 2 without a command, 0 with --help", async () => {
    expect((await bh([])).code).toBe(2);
    const help = await bh(["--help"]);
    expect(help.code).toBe(0);
    expect(help.out).toContain("bh project inspect <id>");
  });
  it("rejects unknown commands and options with exit 2", async () => {
    expect((await bh(["engine", "build"])).code).toBe(2);
    expect((await bh(["project", "list", "--bogus"])).code).toBe(2);
    expect((await bh(["project", "inspect"])).code).toBe(2);
    expect((await bh(["knowledge", "search"])).code).toBe(2);
    expect((await bh(["knowledge", "search", "x", "--limit", "0"])).code).toBe(2);
    expect((await bh(["ledger", "list", "--status", "maybe"])).code).toBe(2);
  });

  it("doctor: exit 0 when healthy, 1 when a commit is missing, --json gives the report", async () => {
    const ok = await bh(["doctor"]);
    expect(ok.code).toBe(0);
    expect(ok.out).toContain("Healthy.");
    const bad = await bh(["doctor", "--json"], tempRoot({ install: true }), { commitExists: async () => ({ exists: false, reason: "missing", detail: "gone" }) });
    expect(bad.code).toBe(1);
    expect(JSON.parse(bad.out).checks.find((c: { id: string }) => c.id === "commits").status).toBe("fail");
    const offline = await bh(["doctor", "--offline"]);
    expect(offline.out).toMatch(/skip\s+Pinned source commits/);
  });

  it("project list: table and JSON", async () => {
    const t = await bh(["project", "list"]);
    expect(t.code).toBe(0);
    expect(t.out).toMatch(/harbor-run\s+active\s+example-studio\/harbor-run/);
    expect(t.out).toContain("field-lab: status");
    const j = await bh(["project", "list", "--json"]);
    expect(JSON.parse(j.out).projects).toHaveLength(3);
  });

  it("project inspect: everything, including overrides and conflicts; unknown id exits 1", async () => {
    const r = await bh(["project", "inspect", "harbor-run"]);
    expect(r.code).toBe(0);
    for (const s of ["Repository: example-studio/harbor-run", "[project] fixture-override", "ENG-0001", "fixture-clock", "owns  tide-sim"]) expect(r.out).toContain(s);
    const u = await bh(["project", "inspect", "field-lab"]);
    expect(u.out).toContain("Status: unknown");
    expect(u.out).toContain("why: No fixture document states");
    const missing = await bh(["project", "inspect", "nope", "--json"]);
    expect(missing.code).toBe(1);
    expect(JSON.parse(missing.out).error).toBe("not-found");
  });

  it("knowledge search: ranked hits with repository, path, commit and heading", async () => {
    const r = await bh(["knowledge", "search", "tide", "clock"]);
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/^1\. Tide and water/);
    expect(r.out).toContain("example-studio/site:docs/STANDARD.md#L6 @ 3333333");
    const j = JSON.parse((await bh(["knowledge", "search", "queue", "--json", "--limit", "1"])).out);
    expect(j.hits).toHaveLength(1);
    expect(j.hits[0]).toMatchObject({ repository: "example-studio/harbor-run", path: "AGENTS.md", heading: "Queue" });
    expect((await bh(["knowledge", "search", "zzzz"])).out).toContain('No matches for "zzzz"');
  });

  it("ledger list and add", async () => {
    const root = tempRoot({ install: true });
    expect((await bh(["ledger", "list", "--status", "open"], root)).out).toContain("ENG-0001");
    const add = await bh(["ledger", "add", "--project", "harbor-run", "--title", "Crane jitters", "--detection", "manual", "--evidence", "docs/TRACKER.md#L30",
      "--status", "open", "--source-repo", "example-studio/harbor-run", "--source-path", "docs/TRACKER.md", "--source-commit", "1".repeat(40), "--json"], root);
    expect(add.code).toBe(0);
    expect(JSON.parse(add.out).added.id).toBe("ENG-0003");
    expect(readJson(join(root, "ledgers/engineering-defects.json")).defects).toHaveLength(3);
    const missing = await bh(["ledger", "add", "--project", "harbor-run"], root);
    expect(missing.code).toBe(2);
    expect(missing.err).toContain("--title");
    const invalid = await bh(["ledger", "add", "--project", "ghost", "--title", "x x", "--detection", "manual", "--evidence", "e", "--status", "open",
      "--source-repo", "a/b", "--source-path", "p", "--source-commit", "1".repeat(40)], root);
    expect(invalid.code).toBe(1);
    expect(invalid.err).toContain('project "ghost" is not registered');
  });

  it("fails with exit 1 when a record is invalid", async () => {
    const root = tempRoot({ install: true });
    const { writeFileSync } = await import("node:fs");
    writeFileSync(join(root, "registry/projects.json"), "{}");
    const r = await bh(["project", "list"], root);
    expect(r.code).toBe(1);
    expect(r.err).toContain("registry/projects.json");
  });
});
