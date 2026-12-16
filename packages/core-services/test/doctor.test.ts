import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkNodeVersion, createGitCommitChecker, pinnedCommits, runDoctor, type CommitChecker } from "@kalikeefbiz/bh-core-services";
import { fixtures, readJson, tempRoot, writeJson } from "../../../tests/helpers.ts";

const allExist: CommitChecker = async () => ({ exists: true });
const status = (r: Awaited<ReturnType<typeof runDoctor>>, id: string) => r.checks.find((c) => c.id === id)?.status;

describe("checkNodeVersion", () => {
  it("passes 22.18 and later, fails older", () => {
    expect(checkNodeVersion("v22.18.0").status).toBe("pass");
    expect(checkNodeVersion("v24.1.0").status).toBe("pass");
    expect(checkNodeVersion("v22.17.9").status).toBe("fail");
    expect(checkNodeVersion("v20.11.0").status).toBe("fail");
  });
});

describe("pinnedCommits", () => {
  it("lists each repository@commit once with who cites it", () => {
    const pins = pinnedCommits(fixtures());
    expect(pins.map((p) => p.repository)).toEqual(["example-studio/field-lab", "example-studio/harbor-run", "example-studio/site"]);
    expect(pins[1]!.citedBy).toContain("defect ENG-0001");
  });
});

describe("runDoctor", () => {
  it("passes a healthy checkout", async () => {
    const r = await runDoctor(tempRoot({ install: true }), { commitExists: allExist });
    expect(r.checks.filter((c) => c.status !== "pass")).toEqual([]);
    expect(r.ok).toBe(true);
  });
  it("fails when a pinned commit no longer exists", async () => {
    const gone: CommitChecker = async (repo) => (repo.endsWith("site") ? { exists: false, reason: "missing", detail: "not our ref" } : { exists: true });
    const r = await runDoctor(tempRoot({ install: true }), { commitExists: gone });
    expect(r.ok).toBe(false);
    expect(r.checks.find((c) => c.id === "commits")!.problems[0]).toMatch(/example-studio\/site@3333333 no longer exists/);
  });
  it("warns, without failing, when a private repository cannot be verified without credentials", async () => {
    const priv: CommitChecker = async (repo) => (repo.endsWith("site") ? { exists: false, reason: "auth-required", detail: "could not read Username" } : { exists: true });
    const r = await runDoctor(tempRoot({ install: true }), { commitExists: priv });
    const c = r.checks.find((x) => x.id === "commits")!;
    expect(c.status).toBe("warn");
    expect(c.detail).toBe("2 of 3 commits verified; 1 in private repositories not verified");
    expect(c.problems[0]).toMatch(/example-studio\/site@3333333 not verified/);
    expect(r.ok).toBe(true);
  });
  it("reports --offline as skipped, not passed", async () => {
    const r = await runDoctor(tempRoot({ install: true }), { offline: true });
    expect(status(r, "commits")).toBe("skip");
    expect(r.ok).toBe(true);
  });
  it("fails an invalid record and skips the checks that depend on it", async () => {
    const root = tempRoot({ install: true });
    const p = readJson(join(root, "registry/projects.json"));
    p.projects[0].status.value = "shipped";
    writeJson(join(root, "registry/projects.json"), p);
    const r = await runDoctor(root, { commitExists: allExist });
    expect(r.ok).toBe(false);
    expect(status(r, "schema:projects")).toBe("fail");
    expect(status(r, "integrity")).toBe("skip");
    expect(status(r, "commits")).toBe("skip");
  });
  it("fails a missing or unparsable record", async () => {
    const root = tempRoot({ install: true });
    writeFileSync(join(root, "knowledge/conflicts.json"), "{ nope");
    const r = await runDoctor(root, { commitExists: allExist });
    expect(r.checks.find((c) => c.id === "schema:conflicts")!.problems[0]).toMatch(/not valid JSON/);
  });
  it("fails an uninstalled workspace and an old Node", async () => {
    const r = await runDoctor(tempRoot(), { commitExists: allExist, nodeVersion: "v20.0.0" });
    expect(status(r, "install")).toBe("fail");
    expect(status(r, "node")).toBe("fail");
    expect(r.ok).toBe(false);
  });
});

describe("createGitCommitChecker", () => {
  it("finds a commit that exists and reports one that does not", async () => {
    const host = mkdtempSync(join(tmpdir(), "bh-githost-"));
    const repo = join(host, "owner", "name");
    mkdirSync(repo, { recursive: true });
    const git = (...a: string[]) => execFileSync("git", ["-C", repo, ...a], { encoding: "utf8" }).trim();
    git("init", "-q");
    git("config", "uploadpack.allowAnySHA1InWant", "true");
    git("config", "uploadpack.allowFilter", "true");
    writeFileSync(join(repo, "a.txt"), "a");
    git("add", "a.txt");
    git("-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "a");
    const sha = git("rev-parse", "HEAD");
    const check = createGitCommitChecker(`file://${host}`);
    expect(await check("owner/name", sha)).toEqual({ exists: true });
    const missing = await check("owner/name", "0".repeat(39) + "1");
    expect(missing.exists).toBe(false);
    const unreachable = await check("owner/absent", sha);
    expect(unreachable).toMatchObject({ exists: false, reason: "unreachable" });
  });
});
