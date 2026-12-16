# Instruction precedence

When an agent or a person asks Core what applies, Core ranks instructions in three levels:

1. **Studio-wide standards.** Decisions that bind every Black House project, for example the Asset Production
   Toolkit V1 decisions (owner, 2026-12-14) and Core's own design system.
2. **Project rules.** A repository's `AGENTS.md` (or its equivalent) and its tracker.
3. **The individual assignment.** The brief an agent is executing.

A higher level is not silently applied over a lower one, and a lower one is not dropped.

## Conflicts are reported, never resolved by Core

When two sources disagree, Core records both, word for word, with their repository, path, line and commit,
and the level each sits at (`knowledge/conflicts.json`). It does not pick one and it does not rewrite either
source. `bh project inspect <id>` and the workspace's project view show every conflict that touches the
project. The decision belongs to the founder (or to whoever the sources say owns it).

## Project-level overrides

A project may override its own rules for a named agent. Core records such an override on the project
(`overrides` in `registry/projects.json`) with the verbatim text and its location, and shows it in
`bh project inspect`. An override is scoped to the project that declares it: it never extends to studio-wide
standards or to another project.

### Recorded today

**Hood Hero, `astra-exemption`.** `kalikeefbiz/Hood-Hero-Lab` `AGENTS.md` lines 1 to 9 at `bcccd6b` begin with an
owner directive (12 December 2026) that exempts GPT-6.3 Astra (including when running inside Codex) from every
standing rule, assignment, ownership boundary, queue, workflow and implementation restriction in that file, and
says it takes precedence over every section below it. The same file then says its instructions apply to all
coding agents (line 15). Core records the directive as a project-level override and lists the two statements as
the conflict `astra-exemption`. It does not change the rules for any other agent and does not apply to studio
standards.

## How to read a conflict

Each entry in `knowledge/conflicts.json` has a topic, the scopes it touches, and two or more statements, each with
its level (`studio`, `project` or `assignment`), the exact excerpt and its source. An optional `precedenceHint`
says where each statement sits under this document. It is not a ruling.

The conflicts recorded at this commit are listed in `knowledge/conflicts.json`; the handback of the foundation
task lists them in plain words.
