// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { parseRoute, href } from "../src/router.ts";
import { DESTINATIONS } from "../src/destinations.ts";
import { STUDIO_TEXT, studioView } from "../src/views/studio.ts";
import { projectView } from "../src/views/project.ts";
import { knowledgeView } from "../src/views/knowledge.ts";
import { labView } from "../src/views/lab.ts";
import { qualityView } from "../src/views/quality.ts";
import { unavailableView } from "../src/views/unavailable.ts";
import type { ViewContext } from "../src/views/types.ts";
import { fixtures, repository } from "../../../tests/helpers.ts";

const ctx = (hash: string, over: Partial<ViewContext> = {}): ViewContext => ({
  data: fixtures(), route: parseRoute(hash), shell: {} as ViewContext["shell"], compact: false, navigate: vi.fn(), studioUrl: null, ...over,
});
const text = (n: Node) => (n as HTMLElement).textContent ?? "";
const kind = (n: Node) => [...(n as HTMLElement).querySelectorAll<HTMLElement>(".bh-state")].map((s) => s.dataset.kind);

describe("router", () => {
  it("parses destinations, project ids and queries", () => {
    expect(parseRoute("")).toMatchObject({ destination: "studio", path: "/studio" });
    expect(parseRoute("#/studio/projects/harbor-run").params).toEqual({ project: "harbor-run" });
    expect(parseRoute(href.knowledge("tide clock")).query.get("q")).toBe("tide clock");
  });
});

describe("destinations", () => {
  it("are the eight named destinations, in order", () => {
    expect(DESTINATIONS.map((d) => d.label)).toEqual(["Studio", "Lab", "Toolkit", "World Engine", "Assets", "Knowledge", "Agents", "Quality"]);
  });
  it("every unbuilt destination names the milestone that builds it", () => {
    for (const d of DESTINATIONS.filter((x) => x.unavailable)) expect(d.unavailable!.milestone).toMatch(/^Core M\d$/);
  });
});

describe("Studio", () => {
  it("shows the Studio statement verbatim and no link when no address is recorded", () => {
    const v = studioView(ctx("#/studio"));
    expect(text(v.main)).toContain("Studio is the source of truth for phases, evidence and showcase. Core keeps none of its records.");
    expect(STUDIO_TEXT).toBe("Studio is the source of truth for phases, evidence and showcase. Core keeps none of its records.");
    expect((v.main as HTMLElement).querySelector('a[href^="http"]')).toBeNull();
    const linked = studioView(ctx("#/studio", { studioUrl: "https://studio.example" }));
    expect((linked.main as HTMLElement).querySelector('a[href="https://studio.example"]')).not.toBeNull();
  });
  it("lists the registry and inspects the first project", () => {
    const v = studioView(ctx("#/studio"));
    expect((v.main as HTMLElement).querySelectorAll("tbody tr")).toHaveLength(3);
    expect(text(v.inspector!.content)).toContain("example-studio/harbor-run");
  });
  it("shows an empty state with no projects", () => {
    const data = fixtures();
    data.projects.projects = [];
    expect(kind(studioView(ctx("#/studio", { data })).main)).toContain("empty");
  });
});

describe("project inspect", () => {
  it("renders facts, unknowns with reasons, overrides and conflicts", () => {
    const v = projectView(ctx("#/studio/projects/harbor-run"));
    const t = text(v.main);
    for (const s of ["Applies to Example Agent", "Example Agent is exempt", "How many clocks a game may run", "Boats drift through the pier"]) expect(t).toContain(s);
    expect(text(projectView(ctx("#/studio/projects/field-lab")).main)).toContain("No fixture document states this project's status.");
  });
  it("shows an error state for an unknown project", () => {
    const v = projectView(ctx("#/studio/projects/ghost"));
    expect(kind(v.main)).toEqual(["error"]);
    expect(text(v.main)).toContain('No project "ghost"');
  });
  it("shows Hood Hero's Astra override from the real registry", () => {
    const v = projectView(ctx("#/studio/projects/hood-hero", { data: repository() }));
    expect(text(v.main)).toContain("GPT-6.3 Astra");
  });
});

describe("knowledge search", () => {
  it("has an empty state before a query", () => {
    expect(kind(knowledgeView(ctx("#/knowledge")).main)).toEqual(["empty"]);
  });
  it("lists ranked hits and shows the verbatim section", () => {
    const v = knowledgeView(ctx("#/knowledge?q=tide%20clock"));
    expect((v.main as HTMLElement).querySelector(".bh-hit")!.textContent).toContain("Tide and water");
    expect(text(v.inspector!.content)).toContain("Water surfaces use one shared tide clock");
  });
  it("shows the section inline at phone width", () => {
    const v = knowledgeView(ctx("#/knowledge?q=queue", { compact: true }));
    (v.main as HTMLElement).querySelector<HTMLButtonElement>(".bh-hit")!.click();
    expect((v.main as HTMLElement).querySelector(".bh-inline-detail")!.textContent).toContain("One active deliverable per agent");
  });
  it("has a no-match state", () => {
    expect(text(knowledgeView(ctx("#/knowledge?q=zzzz")).main)).toContain("No matches");
  });
});

describe("other destinations", () => {
  it("Lab lists the lab's technologies", () => {
    const v = labView(ctx("#/lab"));
    expect(text(v.main)).toContain("Gait bench");
    expect(text(v.inspector!.content)).toContain("The lab lists the gait bench as active.");
  });
  it("Quality lists the ledger and says gate reports are not available yet", () => {
    const v = qualityView(ctx("#/quality"));
    expect(text(v.main)).toContain("1 open, 1 resolved");
    expect(kind(v.main)).toContain("unavailable");
  });
  it("an unbuilt destination says Not available yet and names its milestone", () => {
    const d = DESTINATIONS.find((x) => x.id === "world-engine")!;
    const v = unavailableView(ctx("#/world-engine", { data: repository() }), d.id, d.label, d.unavailable!);
    expect(text(v.main)).toContain("Not available yet");
    expect(text(v.main)).toContain("Core M3");
    expect(text(v.main)).toContain("ValleyWorldEngine");
  });
});
