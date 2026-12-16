import { el, icon, stateView, tag } from "@kalikeefbiz/bh-ui";
import { getSection, searchKnowledge, type SearchHit } from "@kalikeefbiz/bh-core-services/browser";
import { short, sourceLink, viewHeader } from "./common.ts";
import { href } from "../router.ts";
import type { ViewContext, ViewResult } from "./types.ts";

function sectionDetail(ctx: ViewContext, hit: SearchHit): HTMLElement {
  const found = getSection(ctx.data, hit.documentId, hit.line);
  if (!found) return stateView("error", "Section missing", "The index lists this match but its text is not in knowledge/index.json.");
  const { document, section } = found;
  return el("div", {},
    el("div", { class: "bh-section" },
      el("b", {}, section.heading),
      el("dl", { class: "bh-kv" },
        el("dt", {}, "Document"), el("dd", {}, document.title),
        el("dt", {}, "Kind"), el("dd", {}, `${document.kind} · ${document.scope}`),
        el("dt", {}, "Source"), el("dd", {}, sourceLink(document.source.type === "git" ? { ...document.source, lines: [section.line, section.line] } : document.source)))),
    el("div", { class: "bh-section" }, el("h3", { class: "bh-h" }, "Source text (verbatim)"), el("pre", { class: "bh-source-text" }, section.text || "(heading only)")));
}

export function knowledgeView(ctx: ViewContext): ViewResult {
  const q = ctx.route.query.get("q") ?? "";
  const input = el("input", { class: "bh-input", type: "search", name: "q", value: q, placeholder: "Search rules, canon, architecture, defects…", "aria-label": "Search the knowledge index", autocomplete: "off", enterkeyhint: "search" });
  const form = el("form", { class: "bh-search", role: "search" }, input, el("button", { class: "bh-btn primary", type: "submit" }, icon("search"), "Search"));
  form.addEventListener("submit", (e) => { e.preventDefault(); ctx.navigate(href.knowledge(input.value.trim())); });
  queueMicrotask(() => { if (!ctx.compact && document.activeElement === document.body) input.focus(); });

  const docs = ctx.data.knowledgeSources.documents;
  const sections = ctx.data.knowledgeIndex.documents.reduce((n, d) => n + d.sections.length, 0);
  const header = viewHeader("Knowledge", `${docs.length} documents and ${sections} sections, indexed from pinned commits. Results point to the original files.`);
  const inspectorBox = el("div", {});
  let results: Node;
  if (!q) {
    results = stateView("empty", "Search the knowledge index", "Matches come back ranked, with repository, path, commit and heading.", "bh knowledge search <query>");
    inspectorBox.append(stateView("empty", "Nothing selected", "Run a search, then choose a match to read its section."));
  } else {
    const hits = searchKnowledge(ctx.data, q, { limit: 20 });
    if (!hits.length) {
      results = stateView("empty", `No matches for “${q}”`, "Try fewer or different words.");
      inspectorBox.append(stateView("empty", "Nothing selected"));
    } else {
      const items: HTMLButtonElement[] = [];
      const list = el("ul", { class: "bh-list", "aria-label": "Results" });
      const select = (i: number) => {
        items.forEach((b, j) => b.setAttribute("aria-selected", String(i === j)));
        const detail = sectionDetail(ctx, hits[i]!);
        if (ctx.compact) {
          list.querySelectorAll(".bh-inline-detail").forEach((n) => n.remove());
          items[i]!.after(el("div", { class: "bh-inline-detail" }, detail));
        } else inspectorBox.replaceChildren(detail);
      };
      hits.forEach((h, i) => {
        const b = el("button", { type: "button", class: "bh-hit", "aria-selected": "false" },
          el("span", { class: "head" }, el("b", {}, h.heading), el("span", { class: "score" }, h.score.toFixed(2))),
          el("span", { class: "meta" }, `${h.repository ? `${h.repository}:${h.path}#L${h.line} · ${short(h.commit!)}` : h.title}`),
          el("span", { class: "bh-row" }, tag(h.kind), el("span", { class: "bh-muted bh-mono" }, h.scope)),
          el("span", { class: "snip" }, h.snippet));
        b.addEventListener("click", () => select(i));
        b.addEventListener("keydown", (e) => {
          if (e.key === "ArrowDown") items[Math.min(items.length - 1, i + 1)]?.focus();
          else if (e.key === "ArrowUp") items[Math.max(0, i - 1)]?.focus();
          else return;
          e.preventDefault();
        });
        items.push(b);
        list.append(el("li", {}, b));
      });
      results = el("section", { class: "bh-block" }, el("div", { class: "bh-panel-h" }, el("h2", { class: "bh-h" }, `${hits.length} match${hits.length === 1 ? "" : "es"}`), el("span", { class: "bh-mono bh-muted" }, `“${q}”`)), list);
      if (!ctx.compact) select(0);
    }
  }
  return {
    crumb: q ? `Knowledge / “${q}”` : "Knowledge",
    main: el("div", { class: "bh-view" }, header, form, results),
    inspector: { title: "Section", content: inspectorBox },
  };
}
