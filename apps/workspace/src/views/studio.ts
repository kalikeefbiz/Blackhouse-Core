import { el, icon, stateView } from "@kalikeefbiz/bh-ui";
import { inspectProject, listProjects } from "@kalikeefbiz/bh-core-services/browser";
import { statusTag, viewHeader } from "./common.ts";
import { renderInspection } from "./project.ts";
import { href } from "../router.ts";
import type { ViewContext, ViewResult } from "./types.ts";

export const STUDIO_TEXT = "Studio is the source of truth for phases, evidence and showcase. Core keeps none of its records.";

export function studioView(ctx: ViewContext): ViewResult {
  const link = ctx.studioUrl
    ? el("a", { class: "bh-btn", href: ctx.studioUrl, target: "_blank", rel: "noopener" }, "Open Studio", icon("external"))
    : el("p", { class: "bh-note" }, "Studio's address is not recorded in Core yet, so there is no link to open.");
  const studio = el("section", { class: "bh-block bh-studio" },
    el("div", { class: "bh-section" }, el("h2", { class: "bh-h" }, "Studio"), el("p", { class: "bh-prose" }, STUDIO_TEXT), link));

  const projects = listProjects(ctx.data);
  const inspectorBox = el("div", {});
  const select = (id: string) => {
    for (const r of rows) r.setAttribute("aria-selected", String(r.dataset.id === id));
    inspectorBox.replaceChildren(renderInspection(inspectProject(ctx.data, id), true),
      el("div", { class: "bh-section" }, el("a", { class: "bh-btn primary", href: href.project(id) }, "Open project", icon("arrow"))));
  };
  const rows = projects.map((p) => {
    const tr = el("tr", { "data-href": href.project(p.id), "data-id": p.id, tabindex: "0", "aria-selected": "false" },
      el("td", {}, el("b", {}, p.name), el("div", { class: "bh-mono bh-muted" }, p.id)),
      el("td", {}, statusTag(p.status)),
      el("td", { class: "mono" }, p.repository),
      el("td", { class: "mono wide" }, p.deployUrl ?? "unknown"),
      el("td", { class: "wide" }, p.unknownFields.length ? el("span", { class: "bh-muted" }, `unknown: ${p.unknownFields.join(", ")}`) : ""));
    tr.addEventListener("click", () => ctx.navigate(href.project(p.id)));
    tr.addEventListener("focus", () => select(p.id));
    tr.addEventListener("mouseenter", () => { if (!ctx.compact) select(p.id); });
    tr.addEventListener("keydown", (e) => {
      const i = rows.indexOf(tr);
      if (e.key === "Enter") ctx.navigate(href.project(p.id));
      else if (e.key === "ArrowDown") rows[Math.min(rows.length - 1, i + 1)]?.focus();
      else if (e.key === "ArrowUp") rows[Math.max(0, i - 1)]?.focus();
      else return;
      e.preventDefault();
    });
    return tr;
  });
  const registry = el("section", { class: "bh-block" },
    el("div", { class: "bh-panel-h" }, el("h2", { class: "bh-h" }, `Project registry (${projects.length})`), el("span", { class: "bh-mono bh-muted" }, "registry/projects.json")),
    projects.length
      ? el("table", { class: "bh-table" },
          el("thead", {}, el("tr", {}, el("th", {}, "Project"), el("th", {}, "Status"), el("th", {}, "Repository"), el("th", { class: "wide" }, "Deploy"), el("th", { class: "wide" }, "Gaps"))),
          el("tbody", {}, ...rows))
      : stateView("empty", "No projects registered", "registry/projects.json has no entries."));
  if (projects[0]) select(projects[0].id);
  return {
    crumb: "Studio",
    main: el("div", { class: "bh-view" }, viewHeader("Studio", "Projects Core knows about, from the registry. Phases, evidence and showcase stay in Studio."), studio, registry),
    inspector: { title: "Selected project", content: projects.length ? inspectorBox : stateView("empty", "Nothing selected", "Select a project to inspect it.") },
  };
}
