// Small DOM builders shared by every Black House surface.
type Child = Node | string | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | boolean | undefined> = {},
  ...kids: Child[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    e.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids) if (kid !== null && kid !== undefined && kid !== false) e.append(kid);
  return e;
}

export type StateKind = "loading" | "empty" | "error" | "unavailable";

/**
 * The one state component: loading, empty, error and "Not available yet". Same place, same words.
 * `unavailable` names the milestone that builds the capability.
 */
export function stateView(kind: StateKind, title: string, body?: string, detail?: string): HTMLElement {
  const inner = el("div", {});
  if (kind === "loading") inner.append(el("div", { class: "bh-progress", role: "progressbar", "aria-label": title }, el("i")));
  if (kind === "unavailable") inner.append(el("span", { class: "bh-tag" }, "Not available yet"));
  inner.append(el("b", {}, title));
  if (body) inner.append(el("p", {}, body));
  if (detail) inner.append(el("span", { class: "bh-mono" }, detail));
  return el("section", { class: "bh-state", "data-kind": kind, role: kind === "error" ? "alert" : "status" }, inner);
}

export function tag(text: string, tone?: "operational" | "critical" | "unknown"): HTMLElement {
  return el("span", { class: tone ? `bh-tag ${tone}` : "bh-tag" }, text);
}
