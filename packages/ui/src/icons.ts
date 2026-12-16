// Black House line icons: 24-unit grid, 1.5 stroke. Drawings from BH Lab's icon set where the concept
// exists there; the navigation icons are new. icon("search") returns an SVG sized by .bh-icon.
const PATHS: Record<string, string> = {
  studio: "M4 20V9l8-5l8 5v11M9 20v-6h6v6M4 20h16",
  lab: "M9.5 3.5h5M10.5 3.5v5.5l-5 8.5a1.5 1.5 0 0 0 1.3 2.3h10.4a1.5 1.5 0 0 0 1.3-2.3l-5-8.5V3.5M8 14.5h8",
  toolkit: "M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4l5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5l-2.5-.5l-.5-2.5Z",
  world: "M3 17.5h18M5 17.5l4.5-7l3 4l2.5-3l4 6M16.5 6.5a1.5 1.5 0 1 1 0 .01",
  assets: "M12 4l8.5 4.5L12 13L3.5 8.5ZM3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5",
  knowledge: "M5 4.5h10.5a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2ZM5 18a2 2 0 0 1 2-2h10.5M9 8.5h5M9 11.5h4",
  agents: "M7 9.5h10v9H7ZM12 9.5V6M12 4.5a1.2 1.2 0 1 1 0 .01M10 13h.01M14 13h.01M10 16h4M4.5 13v3M19.5 13v3",
  quality: "M12 3.5l7 3v5c0 4.5-3 7.5-7 9c-4-1.5-7-4.5-7-9v-5ZM8.5 12l2.5 2.5l4.5-5",
  search: "M10.5 4.5a6 6 0 1 0 0 12a6 6 0 0 0 0-12ZM15 15l5 5",
  command: "M8 4.5a2.5 2.5 0 1 0 0 5h8a2.5 2.5 0 1 0 0-5a2.5 2.5 0 0 0-2.5 2.5v10a2.5 2.5 0 1 0 2.5-2.5H8a2.5 2.5 0 1 0 2.5 2.5V7A2.5 2.5 0 0 0 8 4.5Z",
  menu: "M4 6.5h16M4 12h16M4 17.5h16",
  panelLeft: "M4 5h16v14H4ZM9.5 5v14",
  panelRight: "M4 5h16v14H4ZM14.5 5v14",
  close: "M6 6l12 12M18 6L6 18",
  external: "M14 4.5h5.5V10M19.5 4.5L11 13M17.5 14v5.5h-13v-13H10",
  chevron: "M9 6l6 6l-6 6",
  arrow: "M5 12h14M13 6l6 6l-6 6",
};
export type IconName = keyof typeof PATHS;
export const ICON_NAMES = Object.keys(PATHS);

const NS = "http://www.w3.org/2000/svg";
export function icon(name: string, cls = "bh-icon"): SVGSVGElement {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", cls);
  svg.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", PATHS[name] ?? "");
  svg.append(p);
  return svg;
}

/** The Black House mark: BH Lab's single-line gable, Ivory with a Brass datum line. */
export function markSvg(): SVGSVGElement {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = (d: string, stroke: string, extra: Record<string, string> = {}) => {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", stroke);
    p.setAttribute("stroke-width", "1.6");
    for (const [k, v] of Object.entries(extra)) p.setAttribute(k, v);
    svg.append(p);
  };
  path("M4.5 19V10.2L11 4.6M13 4.6l6.5 5.6V19", "var(--bh-ivory)", { "stroke-linecap": "square" });
  path("M9 19v-5.5h6V19", "var(--bh-ivory)");
  path("M2.5 21.25h19", "var(--bh-brass)", { "stroke-width": "1.5" });
  return svg;
}
