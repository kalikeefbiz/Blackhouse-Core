// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPalette, createPrefStore, createShell, DEFAULT_PREFS, filterCommands, PREFS_KEY, type Command } from "@kalikeefbiz/bh-workspace";

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m };
};
const cmd = (id: string, title: string, group = "Go to", run = vi.fn()): Command => ({ id, title, group, run });
const key = (target: EventTarget, k: string, init: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, ...init }));

describe("preferences", () => {
  it("defaults, clamps, persists and resets", () => {
    const s = memory();
    const p = createPrefStore(s);
    expect(p.get()).toEqual(DEFAULT_PREFS);
    expect(p.set({ navWidth: 9999, inspectorWidth: 10, lastRoute: "/knowledge" })).toMatchObject({ navWidth: 320, inspectorWidth: 280, lastRoute: "/knowledge" });
    expect(createPrefStore(s).get()).toMatchObject({ navWidth: 320, lastRoute: "/knowledge" });
    p.reset();
    expect(s.m.has(PREFS_KEY)).toBe(false);
  });
  it("ignores corrupt or hostile stored values", () => {
    const s = memory();
    s.setItem(PREFS_KEY, "{not json");
    expect(createPrefStore(s).get()).toEqual(DEFAULT_PREFS);
    s.setItem(PREFS_KEY, JSON.stringify({ navWidth: "wide", lastRoute: "https://evil.example", navCollapsed: "yes" }));
    expect(createPrefStore(s).get()).toEqual(DEFAULT_PREFS);
  });
  it("works without storage", () => {
    expect(createPrefStore(null).set({ navCollapsed: true }).navCollapsed).toBe(true);
  });
});

describe("filterCommands", () => {
  const list = [cmd("a", "Studio"), cmd("b", "Knowledge"), cmd("c", "Toggle navigation", "Layout")];
  it("matches every word against title, group and keywords, title matches first", () => {
    expect(filterCommands(list, "").map((c) => c.id)).toEqual(["a", "b", "c"]);
    expect(filterCommands(list, "know").map((c) => c.id)).toEqual(["b"]);
    expect(filterCommands(list, "layout nav").map((c) => c.id)).toEqual(["c"]);
    expect(filterCommands(list, "zzz")).toEqual([]);
  });
});

describe("command palette", () => {
  beforeEach(() => document.body.replaceChildren());
  it("opens, moves with the arrow keys, runs with Enter and closes", () => {
    const run = vi.fn();
    const p = createPalette(() => [cmd("a", "Studio"), cmd("b", "Knowledge", "Go to", run)]);
    document.body.append(p.element);
    p.open();
    expect(p.isOpen).toBe(true);
    const input = p.element.querySelector("input")!;
    expect(document.activeElement).toBe(input);
    key(input, "ArrowDown");
    expect(p.element.querySelector('[aria-selected="true"]')!.textContent).toContain("Knowledge");
    key(input, "Enter");
    expect(run).toHaveBeenCalledOnce();
    expect(p.isOpen).toBe(false);
  });
  it("closes on Escape and offers extra commands for the query", () => {
    const p = createPalette(() => [], (q) => (q ? [cmd("s", `Search for ${q}`, "Search")] : []));
    document.body.append(p.element);
    p.open("tide");
    expect(p.element.querySelector("li")!.textContent).toContain("Search for tide");
    key(p.element.querySelector("input")!, "Escape");
    expect(p.isOpen).toBe(false);
  });
});

describe("shell", () => {
  const setup = () => {
    const s = memory();
    const prefs = createPrefStore(s);
    const palette = createPalette(() => []);
    const shell = createShell({ product: "Test", prefs, palette, destinations: [
      { id: "studio", label: "Studio", icon: "studio", route: "/studio" },
      { id: "agents", label: "Agents", icon: "agents", route: "/agents", milestone: "M2" },
    ] });
    document.body.replaceChildren(shell.root);
    return { shell, prefs, palette, s };
  };
  it("renders the destinations and marks the current one", () => {
    const { shell } = setup();
    shell.setActive("agents");
    const links = [...shell.root.querySelectorAll(".bh-nav-list a")];
    expect(links.map((a) => a.textContent)).toEqual(["Studio", "AgentsM2"]);
    expect(links[1]!.getAttribute("aria-current")).toBe("page");
    expect(links[0]!.hasAttribute("aria-current")).toBe(false);
  });
  it("collapses panels and remembers it", () => {
    const { shell, prefs } = setup();
    shell.toggleNav();
    shell.toggleInspector();
    expect(shell.root.dataset.nav).toBe("collapsed");
    expect(shell.root.dataset.inspector).toBe("collapsed");
    expect(prefs.get()).toMatchObject({ navCollapsed: true, inspectorCollapsed: true });
    shell.resetLayout();
    expect(shell.root.dataset.nav).toBe("open");
  });
  it("resizes a panel from the keyboard and saves the width", () => {
    const { shell, prefs } = setup();
    const [navSplit] = shell.root.querySelectorAll<HTMLElement>(".bh-splitter");
    key(navSplit!, "ArrowRight");
    expect(prefs.get().navWidth).toBe(DEFAULT_PREFS.navWidth + 16);
    expect(shell.root.style.getPropertyValue("--bh-nav-w")).toBe(`${DEFAULT_PREFS.navWidth + 16}px`);
    expect(navSplit!.getAttribute("aria-valuenow")).toBe(String(DEFAULT_PREFS.navWidth + 16));
  });
  it("opens the palette with Ctrl+K and from the bar button", () => {
    const { shell, palette } = setup();
    key(document, "k", { ctrlKey: true });
    expect(palette.isOpen).toBe(true);
    palette.close();
    shell.root.querySelector<HTMLButtonElement>('[aria-label="Open command palette"]')!.click();
    expect(palette.isOpen).toBe(true);
  });
  it("moves through destinations with the arrow keys", () => {
    const { shell } = setup();
    const links = shell.root.querySelectorAll<HTMLAnchorElement>(".bh-nav-list a");
    links[0]!.focus();
    key(links[0]!, "ArrowDown");
    expect(document.activeElement).toBe(links[1]);
  });
  it("puts content into the inspector", () => {
    const { shell } = setup();
    shell.setInspector("Selected", document.createTextNode("hello"));
    expect(shell.inspector.textContent).toContain("Selected");
    expect(shell.inspector.textContent).toContain("hello");
  });
});
