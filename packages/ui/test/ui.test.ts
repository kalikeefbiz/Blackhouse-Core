// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { el, icon, ICON_NAMES, markSvg, stateView, tag } from "@kalikeefbiz/bh-ui";

describe("ui", () => {
  it("el sets attributes, skips false and undefined, appends children", () => {
    const e = el("button", { type: "button", disabled: true, hidden: false, title: undefined }, "Go", null, el("span", {}, "!"));
    expect(e.outerHTML).toBe('<button type="button" disabled="">Go<span>!</span></button>');
  });
  it("stateView renders the four states with the right roles", () => {
    expect(stateView("loading", "Loading").querySelector('[role="progressbar"]')).not.toBeNull();
    expect(stateView("error", "Broke").getAttribute("role")).toBe("alert");
    const u = stateView("unavailable", "World Engine", "Arrives in Core M3");
    expect(u.dataset.kind).toBe("unavailable");
    expect(u.textContent).toContain("Not available yet");
    expect(stateView("empty", "Nothing").getAttribute("role")).toBe("status");
  });
  it("tags carry a tone class", () => {
    expect(tag("open", "critical").className).toBe("bh-tag critical");
    expect(tag("plain").className).toBe("bh-tag");
  });
  it("every icon has a drawing and the mark uses palette tokens", () => {
    for (const n of ICON_NAMES) expect(icon(n).querySelector("path")!.getAttribute("d")).not.toBe("");
    expect(markSvg().innerHTML).toContain("var(--bh-brass)");
  });
});
