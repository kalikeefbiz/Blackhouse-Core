// The workspace shell: bar, persistent navigation, main view, inspector. On a desktop the navigation and
// inspector are resizable (drag or arrow keys on the divider) and collapsible; at phone width the layout is
// one column, navigation becomes a slide-over and the inspector folds into the main view.
import { el, icon, markSvg } from "@kalikeefbiz/bh-ui";
import { clamp, LIMITS, type PrefStore } from "./prefs.ts";
import type { Palette } from "./palette.ts";

export interface Destination {
  id: string;
  label: string;
  icon: string;
  route: string;
  /** Shown beside the label when the capability is not built yet. */
  milestone?: string;
}

export interface ShellOptions {
  product: string;
  destinations: Destination[];
  prefs: PrefStore;
  palette: Palette;
  banner?: string;
}

export interface Shell {
  root: HTMLElement;
  main: HTMLElement;
  inspector: HTMLElement;
  setActive(destinationId: string | null): void;
  setCrumb(text: string): void;
  setInspector(title: string, content: Node | null): void;
  toggleNav(force?: boolean): void;
  toggleInspector(force?: boolean): void;
  isCompact(): boolean;
  resetLayout(): void;
}

export const COMPACT_QUERY = "(max-width: 899px)";

export function createShell(opts: ShellOptions): Shell {
  const { prefs, palette } = opts;
  const compactMql = typeof matchMedia === "function" ? matchMedia(COMPACT_QUERY) : null;
  const isCompact = () => Boolean(compactMql?.matches);

  const menuBtn = el("button", { class: "bh-btn quiet icon bh-only-compact", type: "button", "aria-label": "Open navigation", "aria-controls": "bh-nav", "aria-expanded": "false" }, icon("menu"));
  const crumb = el("span", { class: "bh-crumb" });
  const paletteBtn = el("button", { class: "bh-btn", type: "button", "aria-label": "Open command palette", "aria-keyshortcuts": "Control+K Meta+K" },
    icon("command"), el("span", { class: "bh-not-compact" }, "Commands"), el("kbd", { class: "bh-kbd bh-not-compact" }, "Ctrl K"));
  const navToggle = el("button", { class: "bh-btn quiet icon bh-not-compact", type: "button", "aria-label": "Collapse navigation", "aria-keyshortcuts": "Control+B" }, icon("panelLeft"));
  const inspToggle = el("button", { class: "bh-btn quiet icon bh-not-compact", type: "button", "aria-label": "Collapse inspector", "aria-keyshortcuts": "Control+." }, icon("panelRight"));
  const bar = el("header", { class: "bh-bar" },
    menuBtn,
    el("a", { class: "bh-mark", href: "#/studio", "aria-label": `${opts.product} home` }, markSvg(), el("b", {}, "BLACK HOUSE"), el("span", { class: "bh-not-compact" }, "CORE")),
    el("span", { class: "bh-bar-sep bh-not-compact" }),
    crumb,
    el("div", { class: "bh-bar-end" }, navToggle, inspToggle, paletteBtn));

  const navList = el("ul", { class: "bh-nav-list", role: "list" });
  const links = new Map<string, HTMLAnchorElement>();
  for (const d of opts.destinations) {
    const a = el("a", { href: `#${d.route}`, "data-destination": d.id, title: d.milestone ? `${d.label}: not available yet (${d.milestone})` : d.label },
      icon(d.icon), el("span", { class: "label" }, d.label), d.milestone ? el("span", { class: "ms" }, d.milestone) : null);
    links.set(d.id, a);
    navList.append(el("li", {}, a));
  }
  // Roving arrow-key focus through the destinations.
  navList.addEventListener("keydown", (e) => {
    const items = [...links.values()];
    const i = items.indexOf(document.activeElement as HTMLAnchorElement);
    if (i < 0) return;
    const next = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    items[(next + items.length) % items.length]!.focus();
  });
  const nav = el("nav", { class: "bh-nav", id: "bh-nav", "aria-label": "Destinations" }, navList);

  const main = el("main", { class: "bh-main", id: "bh-main", tabindex: "-1" });
  const inspTitle = el("h2", { class: "bh-h" }, "Inspector");
  const inspBody = el("div", { class: "bh-inspector-body" });
  const inspector = el("aside", { class: "bh-inspector", "aria-label": "Inspector" }, el("div", { class: "bh-panel-h" }, inspTitle), inspBody);

  const splitter = (which: "nav" | "inspector") => {
    const s = el("div", { class: "bh-splitter bh-not-compact", role: "separator", tabindex: "0", "aria-orientation": "vertical", "aria-label": which === "nav" ? "Resize navigation" : "Resize inspector", "aria-controls": which === "nav" ? "bh-nav" : "bh-inspector" });
    const key = which === "nav" ? "navWidth" : "inspectorWidth";
    const limits = which === "nav" ? LIMITS.nav : LIMITS.inspector;
    s.setAttribute("aria-valuemin", String(limits[0]));
    s.setAttribute("aria-valuemax", String(limits[1]));
    s.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      s.setPointerCapture?.(e.pointerId);
      const startX = e.clientX;
      const start = prefs.get()[key];
      root.dataset.resizing = which;
      const move = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        apply({ [key]: clamp(which === "nav" ? start + dx : start - dx, limits) });
      };
      const up = () => {
        delete root.dataset.resizing;
        s.removeEventListener("pointermove", move);
      };
      s.addEventListener("pointermove", move);
      s.addEventListener("pointerup", up, { once: true });
      s.addEventListener("pointercancel", up, { once: true });
    });
    s.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 48 : 16;
      const cur = prefs.get()[key];
      const sign = which === "nav" ? 1 : -1;
      if (e.key === "ArrowLeft") apply({ [key]: cur - step * sign });
      else if (e.key === "ArrowRight") apply({ [key]: cur + step * sign });
      else if (e.key === "Enter") which === "nav" ? shell.toggleNav() : shell.toggleInspector();
      else return;
      e.preventDefault();
    });
    s.addEventListener("dblclick", () => (which === "nav" ? shell.toggleNav() : shell.toggleInspector()));
    return s;
  };
  const navSplit = splitter("nav");
  const inspSplit = splitter("inspector");
  inspector.id = "bh-inspector";
  const scrim = el("div", { class: "bh-scrim", "aria-hidden": "true" });
  const body = el("div", { class: "bh-ws-body" }, nav, navSplit, main, inspSplit, inspector, scrim);
  const root = el("div", { class: "bh-ws" }, ...(opts.banner ? [el("div", { class: "bh-banner", role: "note" }, opts.banner)] : []), bar, body, palette.element);

  const apply = (patch: Partial<ReturnType<PrefStore["get"]>>) => {
    const p = prefs.set(patch);
    root.style.setProperty("--bh-nav-w", `${p.navWidth}px`);
    root.style.setProperty("--bh-inspector-w", `${p.inspectorWidth}px`);
    root.dataset.nav = p.navCollapsed ? "collapsed" : "open";
    root.dataset.inspector = p.inspectorCollapsed ? "collapsed" : "open";
    navSplit.setAttribute("aria-valuenow", String(p.navWidth));
    inspSplit.setAttribute("aria-valuenow", String(p.inspectorWidth));
    navToggle.setAttribute("aria-label", p.navCollapsed ? "Expand navigation" : "Collapse navigation");
    navToggle.setAttribute("aria-pressed", String(!p.navCollapsed));
    inspToggle.setAttribute("aria-label", p.inspectorCollapsed ? "Expand inspector" : "Collapse inspector");
    inspToggle.setAttribute("aria-pressed", String(!p.inspectorCollapsed));
  };
  apply({});

  const setDrawer = (open: boolean) => {
    root.dataset.drawer = open ? "open" : "closed";
    menuBtn.setAttribute("aria-expanded", String(open));
    if (open) links.get(root.dataset.active ?? "")?.focus() ?? [...links.values()][0]?.focus();
  };
  setDrawer(false);
  menuBtn.addEventListener("click", () => setDrawer(root.dataset.drawer !== "open"));
  scrim.addEventListener("click", () => setDrawer(false));
  nav.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest("a") && isCompact()) setDrawer(false); });
  paletteBtn.addEventListener("click", () => palette.open());
  navToggle.addEventListener("click", () => shell.toggleNav());
  inspToggle.addEventListener("click", () => shell.toggleInspector());

  document.addEventListener("keydown", (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === "k") { e.preventDefault(); palette.isOpen ? palette.close() : palette.open(); }
    else if (mod && e.key.toLowerCase() === "b") { e.preventDefault(); shell.toggleNav(); }
    else if (mod && e.key === ".") { e.preventDefault(); shell.toggleInspector(); }
    else if (e.key === "Escape" && root.dataset.drawer === "open") setDrawer(false);
  });

  const shell: Shell = {
    root, main, inspector,
    isCompact,
    setActive(id) {
      root.dataset.active = id ?? "";
      for (const [k, a] of links) {
        if (k === id) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      }
    },
    setCrumb(text) { crumb.textContent = text; },
    setInspector(title, content) {
      inspTitle.textContent = title;
      inspBody.replaceChildren(...(content ? [content] : []));
    },
    toggleNav(force) {
      if (isCompact()) return setDrawer(force ?? root.dataset.drawer !== "open");
      apply({ navCollapsed: force === undefined ? !prefs.get().navCollapsed : !force });
    },
    toggleInspector(force) {
      apply({ inspectorCollapsed: force === undefined ? !prefs.get().inspectorCollapsed : !force });
    },
    resetLayout() {
      prefs.reset();
      apply({});
    },
  };
  return shell;
}
