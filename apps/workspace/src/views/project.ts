import { el, stateView, tag } from "@kalikeefbiz/bh-ui";
import { inspectProject, NotFoundError, type ProjectInspection } from "@kalikeefbiz/bh-core-services/browser";
import { factRows, short, sourceLink, statusTag, viewHeader } from "./common.ts";
import { href } from "../router.ts";
import type { ViewContext, ViewResult } from "./types.ts";

/** The project's facts, overrides, technologies, defects and conflicts. `compact` is the inspector form. */
export function renderInspection(i: ProjectInspection, compact = false): HTMLElement {
  const p = i.project;
  const out = el("div", { class: compact ? "bh-inspection compact" : "bh-inspection" });
  const facts = el("dl", { class: "bh-kv bh-facts" },
    ...factRows("Repository", p.repository, (r) => `${r.fullName}${r.workBranch ? ` @ ${r.workBranch}` : ` @ ${r.defaultBranch}`}${r.path ? ` · ${r.path}` : ""}${r.pinnedCommit ? ` · ${short(r.pinnedCommit)}` : ""}`),
    ...factRows("Status", p.status, (s) => statusTag(s)),
    ...factRows("Deploy", p.deploy, (d) => d.url ? el("span", {}, `${d.target} · `, el("a", { href: d.url, target: "_blank", rel: "noopener" }, d.url)) : d.target),
    ...factRows("Rules", p.rules, (f) => f.path),
    ...factRows("Tracker", p.tracker, (f) => f.path),
  );
  out.append(el("section", { class: "bh-section" }, el("h3", { class: "bh-h" }, "Registry"), facts));

  const overrides = el("section", { class: "bh-section" }, el("h3", { class: "bh-h" }, `Precedence overrides (${i.overrides.length})`));
  if (!i.overrides.length) overrides.append(el("p", { class: "bh-prose" }, "None recorded."));
  for (const o of i.overrides) {
    overrides.append(el("div", { class: "bh-override" },
      el("div", { class: "bh-row" }, tag(`${o.level} override`), el("b", {}, `Applies to ${o.appliesTo}`)),
      el("p", { class: "bh-prose" }, o.effect),
      el("blockquote", { class: "bh-quote" }, o.excerpt),
      sourceLink(o.source)));
  }
  out.append(overrides);

  const techs = [...i.technologies.owned.map((t) => ({ t, rel: "owns" })), ...i.technologies.used.map((t) => ({ t, rel: "uses" }))];
  const techSection = el("section", { class: "bh-section" }, el("h3", { class: "bh-h" }, `Technologies (${techs.length})`));
  if (!techs.length) techSection.append(el("p", { class: "bh-prose" }, "None registered."));
  else techSection.append(el("ul", { class: "bh-list" }, ...techs.map(({ t, rel }) => el("li", {}, el("div", { class: "bh-tech" },
    el("div", { class: "bh-row" }, el("b", {}, t.name), statusTag(t.status), t.neverStandard ? tag("never a standard") : null, el("span", { class: "bh-muted bh-mono" }, rel)),
    el("span", { class: "meta" }, `${t.location.repository}@${t.location.branch}:${t.location.path}${t.location.present ? "" : " (not present yet)"}`))))));
  out.append(techSection);

  const defects = el("section", { class: "bh-section" }, el("h3", { class: "bh-h" }, `Open defects (${i.openDefects.length})`));
  if (!i.openDefects.length) defects.append(el("p", { class: "bh-prose" }, "None open in the engineering ledger."));
  else defects.append(el("div", { class: "bh-readouts" }, ...i.openDefects.map((d) =>
    el("div", { class: "bh-readout critical" }, el("span", {}, d.title), el("span", { class: "v" }, `${d.id} · ${d.observation}`)))));
  out.append(defects);

  const conflicts = el("section", { class: "bh-section" }, el("h3", { class: "bh-h" }, `Source conflicts (${i.conflicts.length})`));
  if (!i.conflicts.length) conflicts.append(el("p", { class: "bh-prose" }, "None recorded."));
  else conflicts.append(el("p", { class: "bh-prose bh-muted" }, "Reported with both locations. Core does not pick one."));
  for (const c of i.conflicts) {
    const box = el("div", { class: "bh-conflict" }, el("b", {}, c.topic));
    for (const s of c.statements) box.append(el("div", { class: "stmt" }, el("div", { class: "bh-row" }, tag(s.level), sourceLink(s.source)), el("blockquote", { class: "bh-quote" }, s.excerpt)));
    if (c.precedenceHint && !compact) box.append(el("p", { class: "bh-note" }, c.precedenceHint));
    conflicts.append(box);
  }
  out.append(conflicts);
  return out;
}

export function projectView(ctx: ViewContext): ViewResult {
  const id = ctx.route.params.project ?? "";
  let inspection: ProjectInspection;
  try {
    inspection = inspectProject(ctx.data, id);
  } catch (e) {
    const msg = e instanceof NotFoundError ? e.message : String(e);
    return { crumb: `Studio / ${id}`, main: el("div", { class: "bh-view" }, stateView("error", "Project not found", msg, `bh project inspect ${id}`)) };
  }
  const p = inspection.project;
  const docs = el("ul", { class: "bh-list" }, ...inspection.documents.map((d) => el("li", {},
    el("a", { href: href.knowledge(d.title) },
      el("span", {}, d.title),
      el("span", { class: "meta" }, `${d.kind} · ${d.source.type === "git" ? `${d.source.path} @ ${short(d.source.commit)}` : d.source.url}`)))));
  const main = el("div", { class: "bh-view" },
    el("a", { class: "bh-btn quiet bh-back", href: "#/studio" }, "← Project registry"),
    viewHeader(p.name, `${p.kind} · ${p.id}`),
    el("div", { class: "bh-block" }, renderInspection(inspection)),
    ctx.compact ? el("div", { class: "bh-block" }, el("div", { class: "bh-panel-h" }, el("h2", { class: "bh-h" }, `Indexed documents (${inspection.documents.length})`)), docs) : null,
  );
  return {
    crumb: `Studio / ${p.name}`,
    main,
    inspector: { title: `Indexed documents (${inspection.documents.length})`, content: inspection.documents.length ? docs : stateView("empty", "No documents indexed", "This project has no documents in knowledge/sources.json.") },
  };
}
