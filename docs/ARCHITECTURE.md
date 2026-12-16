# Black House Core architecture

This repository implements the foundation of Black House Core V1: Core M0 and M1 without hosting. It follows
the founder's architecture record, "Black House Core V1: M0 architecture record" (2026-12-16,
https://claude.ai/artifact/NaWAtC95cLgPmQhPyG6zr5). Deviations are listed at the end.

## What Core is

Core is the studio's shared development infrastructure: the project and technology registry, the knowledge
index, the engineering ledger, the shared design packages, and one service layer that the workspace app, the
`bh` CLI, and later the API and the MCP server all call. Games never depend on Core at runtime.

Everything else stays where it is: the Toolkit in `BHLab/toolkit/`, the Lab in `BHLab`, games in their own
repositories, and Studio in ChatGPT Work.

## Authoritative source for each capability

Each record has exactly one owner. Core reads from these sources and never keeps a competing copy.

| Capability | Owner | Core's role |
| --- | --- | --- |
| Phases, priorities, readiness, evidence, showcase, Ashes × Aether reading | Studio (ChatGPT Work) | Link out. Never edits or mirrors Studio's records. Connecting to Studio's private API is a later task that needs its credential. |
| Research, inspection, validation; Motion Lab I to III, KINESIS, Heartwell | `BHLab` | Registered and linked. Unchanged. |
| Lab design system | `BHLab/src/platform/`, `docs/DESIGN_SYSTEM.md` | Extended into `@kalikeefbiz/bh-tokens`, `bh-ui`, `bh-workspace`. BHLab adopts them later. |
| Asset measurement, correction, packaging | `BHLab/toolkit/` (planned) | Core CLI and MCP will call it, never reimplement it. |
| Toolkit specification | V1 scope document and its 2026-12-14 decisions | Registered in the knowledge index (link and decisions as given). |
| World simulation | `Hood-Hero-Lab/src/sim/` (BHWE 0.1) | Source for extraction into `@kalikeefbiz/bhwe` (Core M3). |
| Almond Valley simulation | `Almond-Valley/src/bhwe.js` (`ValleyWorldEngine`) | Adoption path only. |
| Project rules and ownership | Each repository's `AGENTS.md` and tracker | Indexed, never rewritten. Precedence rules surface conflicts. |
| Projects, technologies, versions | `registry/` here | Core owns this. |
| Engineering defects | `ledgers/` here | Core owns engineering defects and will link asset defects in the Toolkit's ledger. |

## Layout

```
packages/
  contracts/       @kalikeefbiz/bh-contracts      JSON schemas (2020-12) + TypeScript types for every record
  core-services/   @kalikeefbiz/bh-core-services  the one service layer: registry, knowledge, ledger, doctor
  tokens/          @kalikeefbiz/bh-tokens         CSS custom properties + the same values in TypeScript
  ui/              @kalikeefbiz/bh-ui             components built only from tokens; icons; self-hosted fonts
  workspace/       @kalikeefbiz/bh-workspace      shell, navigation, panels, inspector, command palette, preferences
apps/
  cli/             @kalikeefbiz/bh-cli            the bh command
  workspace/       @kalikeefbiz/bh-workspace-app  the workspace web app (built, not deployed)
registry/          projects.json, technologies.json
knowledge/         sources.json, index.json (generated), conflicts.json, external/ (texts stored as given)
ledgers/           engineering-defects.json
fixtures/          core-data/: fictional, schema-valid records for the published reference screens
scripts/           build-knowledge.ts, check-reference-build.ts
docs/              ARCHITECTURE.md, PRECEDENCE.md, DESIGN_SYSTEM.md
```

npm workspaces, Node 22.18 or newer, TypeScript strict. Source is TypeScript run directly: Node's built-in type
stripping for the CLI and scripts, Vite for the web app, Vitest for tests. Nothing is published in this task.

## One service layer

Every operation is one function in `@kalikeefbiz/bh-core-services`:

| Operation | Function | Called by |
| --- | --- | --- |
| List projects | `listProjects(data)` | `bh project list`, workspace Studio view |
| Inspect a project | `inspectProject(data, id)` | `bh project inspect`, workspace project view and inspector |
| Technologies | `listTechnologies(data, project?)` | workspace Lab, World Engine and Toolkit views |
| Search knowledge | `searchKnowledge(data, query, options)`, `getSection` | `bh knowledge search`, workspace Knowledge view |
| Index a document | `indexMarkdown(text)` | `scripts/build-knowledge.ts` |
| Ledger | `listDefects`, `buildDefect`, `appendDefect(root, input)` | `bh ledger list`, `bh ledger add`, workspace Quality view |
| Validate | `validateRecord(name, data)`, `checkIntegrity(data)` | `bh doctor`, loaders, ledger writes, scripts |
| Health | `runDoctor(root, options)` | `bh doctor` |

The pure query functions have a browser entry (`@kalikeefbiz/bh-core-services/browser`) with no file system, git
or schema compiler, so the workspace runs the same code as the CLI. The CLI only parses arguments and prints.

## Records live in git

The registry, knowledge index, conflicts and ledger are JSON files in this repository, validated by the schemas
in `contracts`. `bh doctor` checks them and checks that every pinned source commit still exists upstream (it
fetches only that commit object, so no token is needed for a public repository; a commit in a private repository
that cannot be read without credentials is reported as a warning, "not verified", never as a pass). A future hosted database is a query copy rebuilt from
git.

**Citing sources.** Every registry fact is either known (a value with one or more sources: a file at a pinned
commit, an external document at a revision, or the founder's assignment), `unknown` (with the reason and what was
checked), or `none` (confirmed absent, with what was checked). Nothing is filled in by guesswork.

**The knowledge index** (`knowledge/index.json`) is generated by `scripts/build-knowledge.ts` from
`knowledge/sources.json`: each document is read at its pinned commit and split into headed sections whose text is
stored verbatim for search. Results point to the original file at that commit. No summary replaces a source.

## The workspace

Eight destinations: Studio, Lab, Toolkit, World Engine, Assets, Knowledge, Agents, Quality. Working now: the
project registry (in Studio), project inspect, knowledge search, the Lab's technology list, and the engineering
ledger (in Quality). Toolkit and Assets say "Not available yet" (Core M4), World Engine (Core M3), Agents (Core M2);
each shows the registry's real records for that area where there are any. Studio shows the statement "Studio is
the source of truth for phases, evidence and showcase. Core keeps none of its records." and links out when
`VITE_STUDIO_URL` is set at build time.

The workspace bundles the records at build time. It is built in CI and not deployed. The only published page is
the **reference-screen preview**: the same app built with `BH_DATA=fixtures`, which bundles `fixtures/core-data/`
instead of the real records. `scripts/check-reference-build.ts` fails the build if any registered project, repository,
pinned commit or indexed document id appears in it.

The Playwright reference screens in `tests/screens/__screenshots__` are the visual regression fixtures. They are
recorded by CI's own Chromium (so local browsers never decide a baseline): when a work branch has none, CI writes
them, commits them to that branch and fails once; every later run compares against them.

## Milestones (from the architecture record)

| Milestone | Scope | State |
| --- | --- | --- |
| Core M0 | Architecture record | Done (the record) |
| Core M1 | Foundation (this repository) and hosting | Foundation built here; hosting not started |
| Core M2 | API, knowledge service, MCP server | Not started |
| Core M3 | `@kalikeefbiz/bhwe` package | Not started |
| Core M4 | Toolkit integration | Not started (Toolkit M0 to M2 is a separate session in BHLab) |
| Core M5 | Production validation | Not started |

## Deviations from the architecture record

| Record says | Here | Why |
| --- | --- | --- |
| A new **private** repository `BlackHouse-Core` | Public repository `kalikeefbiz/Blackhouse-Core` | Founder decision 5 in the same record: it stays public while it is built. Consequence: only public material and fixtures are committed. The knowledge index stores text only from repositories that are themselves public. `kalikeefbiz/BlackHouse` (website and HellMaw) is private, so it is registered by repository, branch, path and commit only; none of its text is indexed or quoted, and `bh doctor` reports its commits as not verified (a warning, not a failure) where no credentials are configured, as in CI. |
| Packages publish separately to GitHub Packages | Nothing is published | The foundation brief says not to publish in this task. Packages are `private: true` until a publishing task. |
| Workspace pages on Cloudflare Pages behind Cloudflare Access | Workspace built in CI, not deployed; reference screens on GitHub Pages with fixture data only | Hosting and sign-in are a later task (session D). GitHub Pages is public, so it carries fixtures only. |
| Destinations list | Eight destinations as named in the foundation brief; the project registry lives under Studio | The brief names no separate Projects destination. Studio's own records stay in Studio; the registry is Core's. |
| `bh` commands for assets and engine | Not present | The brief: a command that isn't built yet doesn't exist. |
| Technology status vocabulary production, experimental, planned | Kept; BHLab's own word ("active") is recorded beside it in `statusInSource` | BHLab's labs use "active"; Core does not have that word, so the source's wording is kept verbatim. |
| Knowledge kinds | README files are classed `architecture` | The kind list has no `readme`; a README is the repository's overview. |
