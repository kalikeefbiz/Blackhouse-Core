import { el, icon, stateView, tag } from "@kalikeefbiz/bh-ui";
import { listTechnologies } from "@kalikeefbiz/bh-core-services/browser";
import { isKnown, type Technology } from "@kalikeefbiz/bh-contracts";
import { sourceLink, statusTag, viewHeader } from "./common.ts";
import type { ViewContext, ViewResult } from "./types.ts";

export function technologyDetail(t: Technology): HTMLElement {
  return el("div", {},
    el("div", { class: "bh-section" },
      el("div", { class: "bh-row" }, el("b", {}, t.name), statusTag(t.status), t.neverStandard ? tag("never a standard") : null),
      el("dl", { class: "bh-kv" },
        el("dt", {}, "Location"), el("dd", {}, `${t.location.repository}@${t.location.branch}:${t.location.path}`),
        el("dt", {}, "At commit"), el("dd", {}, `${t.location.commit.slice(0, 7)}${t.location.present ? "" : " (path not present yet)"}`),
        ...(t.location.route ? [el("dt", {}, "Route"), el("dd", {}, t.location.route)] : []),
        ...(t.statusInSource ? [el("dt", {}, "Source says"), el("dd", {}, t.statusInSource)] : []),
        el("dt", {}, "Owner"), el("dd", {}, t.ownerProject),
        el("dt", {}, "Used by"), el("dd", {}, t.usedBy.join(", ") || "none recorded"))),
    el("div", { class: "bh-section" }, el("h3", { class: "bh-h" }, "Evidence"),
      ...t.evidence.map((e) => el("div", { class: "bh-evidence" }, el("p", { class: "bh-prose" }, e.statement), sourceLink(e.source)))),
    ...(t.notes?.length ? [el("div", { class: "bh-section" }, ...t.notes.map((n) => el("p", { class: "bh-note" }, n)))] : []));
}

export function technologyList(ctx: ViewContext, techs: Technology[], box: HTMLElement): HTMLElement {
  const buttons: HTMLButtonElement[] = [];
  const list = el("ul", { class: "bh-list" });
  const select = (i: number) => {
    buttons.forEach((b, j) => b.setAttribute("aria-selected", String(i === j)));
    if (ctx.compact) {
      list.querySelectorAll(".bh-inline-detail").forEach((n) => n.remove());
      buttons[i]!.after(el("div", { class: "bh-inline-detail" }, technologyDetail(techs[i]!)));
    } else box.replaceChildren(technologyDetail(techs[i]!));
  };
  techs.forEach((t, i) => {
    const b = el("button", { type: "button", "aria-selected": "false" },
      el("span", { class: "bh-row" }, el("b", {}, t.name), statusTag(t.status), t.neverStandard ? tag("never a standard") : null),
      el("span", { class: "meta" }, `${t.location.repository}@${t.location.branch}:${t.location.path}`));
    b.addEventListener("click", () => select(i));
    buttons.push(b);
    list.append(el("li", {}, b));
  });
  if (techs.length && !ctx.compact) select(0);
  return list;
}

export function labView(ctx: ViewContext): ViewResult {
  const lab = ctx.data.projects.projects.find((p) => p.kind === "lab");
  const techs = lab ? listTechnologies(ctx.data).filter((t) => t.area === "lab" || (t.ownerProject === lab.id && !t.area)) : [];
  const box = el("div", {});
  const url = lab && isKnown(lab.deploy) ? lab.deploy.value.url : undefined;
  const main = el("div", { class: "bh-view" },
    viewHeader("Lab", "Research, inspection and validation live in the studio's lab. Core registers its technologies and links out; it changes nothing there."),
    lab
      ? el("section", { class: "bh-block" }, el("div", { class: "bh-section" },
          el("div", { class: "bh-row" }, el("b", {}, lab.name), url ? el("a", { class: "bh-btn", href: url, target: "_blank", rel: "noopener" }, `Open ${lab.name}`, icon("external")) : el("span", { class: "bh-muted" }, "No deploy URL recorded"))))
      : stateView("empty", "No lab registered", "registry/projects.json has no project of kind lab."),
    el("section", { class: "bh-block" },
      el("div", { class: "bh-panel-h" }, el("h2", { class: "bh-h" }, `Technologies (${techs.length})`), el("span", { class: "bh-mono bh-muted" }, "registry/technologies.json")),
      techs.length ? technologyList(ctx, techs, box) : stateView("empty", "No technologies registered")));
  return { crumb: "Lab", main, inspector: { title: "Technology", content: techs.length ? box : stateView("empty", "Nothing selected") } };
}
