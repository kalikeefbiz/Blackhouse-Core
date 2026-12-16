import { el, stateView, tag } from "@kalikeefbiz/bh-ui";
import { listDefects } from "@kalikeefbiz/bh-core-services/browser";
import type { Defect } from "@kalikeefbiz/bh-contracts";
import { sourceLink, viewHeader } from "./common.ts";
import type { ViewContext, ViewResult } from "./types.ts";

const text = (v: Defect["cause"] | Defect["resolution"]) => (v === null ? "None yet." : typeof v === "string" ? v : `Unknown: ${v.reason}`);

function defectDetail(d: Defect): HTMLElement {
  return el("div", {}, el("div", { class: "bh-section" },
    el("div", { class: "bh-row" }, el("b", {}, d.id), tag(d.status, d.status === "open" ? "critical" : "operational"), tag(d.observation === "historical" ? "historical, not re-measured" : "measured")),
    el("p", { class: "bh-prose" }, d.title),
    el("dl", { class: "bh-kv" },
      el("dt", {}, "Project"), el("dd", {}, d.project),
      el("dt", {}, "Detection"), el("dd", {}, d.detection),
      ...(d.observedOn ? [el("dt", {}, "Observed"), el("dd", {}, d.observedOn)] : []),
      el("dt", {}, "Cause"), el("dd", {}, text(d.cause)),
      el("dt", {}, "Resolution"), el("dd", {}, text(d.resolution)),
      el("dt", {}, "Regression"), el("dd", {}, d.regressionCase ?? "none"),
      el("dt", {}, "Source"), el("dd", {}, sourceLink(d.source))),
    d.notes ? el("p", { class: "bh-note" }, d.notes) : null));
}

export function qualityView(ctx: ViewContext): ViewResult {
  const defects = listDefects(ctx.data);
  const box = el("div", {});
  const buttons: HTMLButtonElement[] = [];
  const list = el("ul", { class: "bh-list" });
  const select = (i: number) => {
    buttons.forEach((b, j) => b.setAttribute("aria-selected", String(i === j)));
    if (ctx.compact) {
      list.querySelectorAll(".bh-inline-detail").forEach((n) => n.remove());
      buttons[i]!.after(el("div", { class: "bh-inline-detail" }, defectDetail(defects[i]!)));
    } else box.replaceChildren(defectDetail(defects[i]!));
  };
  defects.forEach((d, i) => {
    const b = el("button", { type: "button", "aria-selected": "false" },
      el("span", { class: "bh-row" }, el("span", { class: `bh-dot ${d.status === "open" ? "critical" : "operational"}` }), el("b", {}, d.title)),
      el("span", { class: "meta" }, `${d.id} · ${d.project} · ${d.status} · ${d.detection}${d.observation === "historical" ? " · historical" : ""}`));
    b.addEventListener("click", () => select(i));
    buttons.push(b);
    list.append(el("li", {}, b));
  });
  if (defects.length && !ctx.compact) select(0);
  const open = defects.filter((d) => d.status === "open").length;
  return {
    crumb: "Quality",
    main: el("div", { class: "bh-view" },
      viewHeader("Quality", "The engineering defect ledger. Every entry cites its source file and commit."),
      el("section", { class: "bh-block" },
        el("div", { class: "bh-panel-h" }, el("h2", { class: "bh-h" }, `Engineering ledger (${open} open, ${defects.length - open} resolved)`), el("span", { class: "bh-mono bh-muted" }, "ledgers/engineering-defects.json")),
        defects.length ? list : stateView("empty", "No defects recorded", "bh ledger add records one.")),
      el("section", { class: "bh-block" }, stateView("unavailable", "Gate reports", "Asset gate reports come from the Toolkit (Core M4); end-to-end production validation is Core M5."))),
    inspector: { title: "Defect", content: defects.length ? box : stateView("empty", "Nothing selected") },
  };
}
