// Whether a pinned commit still exists in its GitHub repository. Fetches only that commit object
// (depth 1, no trees or blobs) into a scratch repository, so it is cheap and needs no API token.
import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * missing: the host answered and the commit is not there. auth-required: the repository needs sign-in (a
 * private repository checked without credentials), so the commit could not be verified. unreachable: any
 * other failure (network, unknown repository).
 */
export type CommitCheck = { exists: true } | { exists: false; reason: "missing" | "auth-required" | "unreachable"; detail: string };
export type CommitChecker = (repository: string, commit: string) => Promise<CommitCheck>;

function run(cmd: string, args: string[], timeout = 90_000): Promise<{ code: number; stderr: string }> {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } }, (err, _out, stderr) => {
      resolve({ code: err ? (typeof err.code === "number" ? err.code : 1) : 0, stderr: String(stderr) });
    });
  });
}

/** A checker against a git host. The default is GitHub; tests pass a file:// base holding owner/name repositories. */
export function createGitCommitChecker(base = "https://github.com"): CommitChecker {
  return async (repository, commit) => {
    const dir = await mkdtemp(join(tmpdir(), "bh-doctor-"));
    try {
      const init = await run("git", ["init", "-q", dir]);
      if (init.code !== 0) return { exists: false, reason: "unreachable", detail: `git init failed: ${init.stderr.trim()}` };
      const r = await run("git", ["-C", dir, "fetch", "-q", "--depth=1", "--filter=tree:0", `${base}/${repository}`, commit]);
      if (r.code === 0) return { exists: true };
      const msg = r.stderr.trim().split("\n").slice(-1)[0] ?? "";
      const missing = /not our ref|couldn't find remote ref|no such remote ref|upload-pack: not our ref|did not send all necessary objects|unadvertised object/i.test(r.stderr);
      const auth = /could not read Username|Authentication failed|terminal prompts disabled|HTTP 40[13]/i.test(r.stderr);
      return { exists: false, reason: missing ? "missing" : auth ? "auth-required" : "unreachable", detail: msg };
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  };
}

export const gitCommitExists: CommitChecker = createGitCommitChecker();
