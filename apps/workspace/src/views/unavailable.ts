import { el, stateView } from "@kalikeefbiz/bh-ui";
import { viewHeader } from "./common.ts";
import { technologyList } from "./lab.ts";
import type { Unavailable } from "../destinations.ts";
import type { ViewContext, ViewResult } from "./types.ts";

/** An honest "Not available yet" naming the milestone, plus the registry's real records for the area. */
export function unavailableView(ctx: ViewContext, area: string, label: string, u: Unavailable): ViewResult {
  const techs = ctx.data.technologies.technologies.filter((t) => t.area === area);
  const box = el("div", {});
  return {
    crumb: label,
    main: el("div", { class: "bh-view" },
      viewHeader(label),
      el("section", { class: "bh-block" }, stateView("unavailable", `${label} is built in ${u.milestone}`, u.what)),
      techs.length
        ? el("section", { class: "bh-block" }, el("div", { class: "bh-panel-h" }, el("h2", { class: "bh-h" }, "What the registry records today")), technologyList(ctx, techs, box))
        : null),
    inspector: { title: techs.length ? "Technology" : label, content: techs.length ? box : stateView("unavailable", "Nothing to inspect yet", `Arrives with ${u.milestone}.`) },
  };
}
