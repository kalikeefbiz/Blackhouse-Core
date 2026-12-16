import { el, tag } from "@kalikeefbiz/bh-ui";
import { isKnown, isNone, type Fact, type Source } from "@kalikeefbiz/bh-contracts";

export const short = (sha: string) => sha.slice(0, 7);

export function sourceLink(s: Source): HTMLElement {
  if (s.type === "git") {
    const lines = s.lines ? `#L${s.lines[0]}-L${s.lines[1]}` : "";
    return el("a", { class: "bh-mono", href: `https://github.com/${s.repository}/blob/${s.commit}/${s.path}${lines}`, target: "_blank", rel: "noopener" },
      `${s.repository}${s.branch ? `@${s.branch}` : ""}:${s.path}${s.lines ? `#L${s.lines[0]}` : ""} · ${short(s.commit)}`);
  }
  if (s.type === "external") return el("a", { class: "bh-mono", href: s.url, target: "_blank", rel: "noopener" }, `${s.title} · rev ${s.revision}`);
  return el("span", { class: "bh-mono" }, `Assignment: ${s.assignment} (${s.date})`);
}

/** A registry fact as a definition: its value with sources, or "unknown" with the reason, or "none". */
export function factRows<T>(label: string, f: Fact<T>, show: (v: T) => Node | string): Node[] {
  const dd = el("dd", {});
  if (isKnown(f)) {
    dd.append(show(f.value));
    for (const s of f.sources) dd.append(el("div", { class: "src" }, sourceLink(s)));
    if (f.note) dd.append(el("div", { class: "note" }, f.note));
  } else if (isNone(f)) {
    dd.append(tag("none"), " ", f.note ?? "");
  } else {
    dd.append(tag("unknown", "unknown"), " ", el("span", { class: "why" }, f.reason));
  }
  return [el("dt", {}, label), dd];
}

export function statusTag(status: string): HTMLElement {
  if (status === "unknown") return tag("unknown", "unknown");
  if (status === "active" || status === "production") return tag(status, "operational");
  return tag(status);
}

export function viewHeader(title: string, subtitle?: string, ...extra: Node[]): HTMLElement {
  return el("header", { class: "bh-view-h" }, el("h1", { class: "bh-title" }, title), subtitle ? el("p", { class: "bh-subtitle" }, subtitle) : null, ...extra);
}
