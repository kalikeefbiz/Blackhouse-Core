import { describe, expect, it } from "vitest";
import { getSection, indexMarkdown, searchKnowledge, tokenize } from "@kalikeefbiz/bh-core-services";
import { fixtures, repository } from "../../../tests/helpers.ts";

describe("tokenize", () => {
  it("lower-cases, drops stop words and splits joined words", () => {
    expect(tokenize("The BHWE_0_1 engine and humanoid_v1")).toEqual(["bhwe_0_1", "bhwe", "0", "1", "engine", "humanoid_v1", "humanoid", "v1"]);
  });
});

describe("indexMarkdown", () => {
  it("splits at headings, keeps text verbatim and records line numbers", () => {
    const md = "Intro line\n\n# Title\nBody **bold**\n\n## Sub\n- item\n";
    expect(indexMarkdown(md, "Doc")).toEqual([
      { heading: "Doc", level: 0, line: 1, text: "Intro line" },
      { heading: "Title", level: 1, line: 3, text: "Body **bold**" },
      { heading: "Sub", level: 2, line: 6, text: "- item" },
    ]);
  });
  it("ignores headings inside fenced code and keeps the fence in the text", () => {
    const md = "# A\n```sh\n# not a heading\n```\n## B\nx";
    const s = indexMarkdown(md);
    expect(s.map((x) => x.heading)).toEqual(["A", "B"]);
    expect(s[0]!.text).toBe("```sh\n# not a heading\n```");
  });
  it("drops an empty preamble and strips closing hashes", () => {
    expect(indexMarkdown("## Heading ##\ntext")).toEqual([{ heading: "Heading", level: 2, line: 1, text: "text" }]);
  });
});

describe("searchKnowledge", () => {
  it("ranks heading matches first and returns source coordinates", () => {
    const hits = searchKnowledge(fixtures(), "queue");
    expect(hits[0]).toMatchObject({ documentId: "harbor-agents", heading: "Queue", line: 5, repository: "example-studio/harbor-run", path: "AGENTS.md", commit: "1".repeat(40), kind: "agents-rules", scope: "harbor-run" });
    expect(hits[0]!.url).toBe(`https://github.com/example-studio/harbor-run/blob/${"1".repeat(40)}/AGENTS.md#L5`);
  });
  it("prefers sections that match every term", () => {
    const hits = searchKnowledge(fixtures(), "tide clock");
    expect(hits[0]).toMatchObject({ documentId: "studio-standard", heading: "Tide and water" });
    expect(hits[0]!.matched).toEqual(["tide", "clock"]);
  });
  it("filters by scope and kind, honours the limit and returns nothing for an empty query", () => {
    expect(searchKnowledge(fixtures(), "the", {})).toEqual([]);
    expect(searchKnowledge(fixtures(), "tide", { scope: "harbor-run" }).every((h) => h.scope === "harbor-run")).toBe(true);
    expect(searchKnowledge(fixtures(), "tide", { kind: "standard" }).every((h) => h.kind === "standard")).toBe(true);
    expect(searchKnowledge(fixtures(), "agent", { limit: 1 })).toHaveLength(1);
  });
  it("is deterministic", () => {
    expect(searchKnowledge(fixtures(), "tide")).toEqual(searchKnowledge(fixtures(), "tide"));
  });
  it("finds Hood Hero's Astra directive first in the real index", () => {
    const [top] = searchKnowledge(repository(), "Astra exempt rules");
    expect(top).toMatchObject({ documentId: "hh-agents", path: "AGENTS.md", line: 1, commit: "bcccd6b195d3b337871b5ad1bbd836f1a267268c" });
  });
});

describe("getSection", () => {
  it("returns the verbatim section or null", () => {
    expect(getSection(fixtures(), "harbor-agents", 9)?.section.text).toBe("Lab saves are disposable test data. A schema change may wipe them.");
    expect(getSection(fixtures(), "harbor-agents", 2)).toBeNull();
    expect(getSection(fixtures(), "nope", 1)).toBeNull();
  });
});
