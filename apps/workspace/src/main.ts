// Black House Core workspace. The records are bundled at build time (see vite.config.ts) and read through
// the same @kalikeefbiz/bh-core-services functions the bh CLI calls.
import "@kalikeefbiz/bh-ui/fonts";
import "@kalikeefbiz/bh-workspace/workspace.css";
import "./app.css";
import { el, stateView } from "@kalikeefbiz/bh-ui";
import { createPalette, createPrefStore, createShell, type Command } from "@kalikeefbiz/bh-workspace";
import { listProjects, type CoreData } from "@kalikeefbiz/bh-core-services/browser";
import { DESTINATIONS } from "./destinations.ts";
import { href, parseRoute } from "./router.ts";
import { studioView } from "./views/studio.ts";
import { projectView } from "./views/project.ts";
import { knowledgeView } from "./views/knowledge.ts";
import { labView } from "./views/lab.ts";
import { qualityView } from "./views/quality.ts";
import { unavailableView } from "./views/unavailable.ts";
import type { ViewContext, ViewResult } from "./views/types.ts";

const app = document.getElementById("app")!;
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const prefs = createPrefStore(storage);
let data: CoreData | null = null;

const navigate = (hash: string) => { if (location.hash !== hash) location.hash = hash; else render(); };

const commands = (): Command[] => [
  ...DESTINATIONS.map((d) => ({ id: `go:${d.id}`, group: "Go to", title: d.label, hint: d.milestone ? `not available yet · ${d.milestone}` : `#${d.route}`, run: () => navigate(`#${d.route}`) })),
  ...(data ? listProjects(data).map((p) => ({ id: `project:${p.id}`, group: "Project", title: p.name, hint: p.status, keywords: `${p.id} ${p.repository} inspect`, run: () => navigate(href.project(p.id)) })) : []),
  { id: "layout:nav", group: "Layout", title: "Toggle navigation", hint: "Ctrl B", run: () => shell.toggleNav() },
  { id: "layout:inspector", group: "Layout", title: "Toggle inspector", hint: "Ctrl .", run: () => shell.toggleInspector() },
  { id: "layout:reset", group: "Layout", title: "Reset layout", keywords: "panel sizes preferences", run: () => { shell.resetLayout(); render(); } },
];
const searchCommand = (q: string): Command[] => (q.trim() ? [{ id: "search", group: "Search", title: `Search knowledge for “${q.trim()}”`, run: () => navigate(href.knowledge(q.trim())) }] : []);
const palette = createPalette(commands, searchCommand);

const dataset = import.meta.env.VITE_BH_DATASET;
const shell = createShell({
  product: "Black House Core",
  destinations: DESTINATIONS,
  prefs,
  palette,
  ...(dataset === "fixtures" ? { banner: "Reference screens: fixture data only. Nothing here is a Black House record." } : {}),
});
app.replaceChildren(shell.root);

function view(ctx: ViewContext): ViewResult {
  const d = ctx.route.destination;
  if (d === "studio" && ctx.route.params.project) return projectView(ctx);
  if (d === "studio") return studioView(ctx);
  if (d === "knowledge") return knowledgeView(ctx);
  if (d === "lab") return labView(ctx);
  if (d === "quality") return qualityView(ctx);
  const dest = DESTINATIONS.find((x) => x.id === d);
  if (dest?.unavailable) return unavailableView(ctx, dest.id, dest.label, dest.unavailable);
  return { crumb: "Not found", main: el("div", { class: "bh-view" }, stateView("error", "No such page", `Nothing lives at ${ctx.route.path}.`, "Open the command palette (Ctrl K) to go somewhere.")) };
}

function render() {
  const route = parseRoute(location.hash);
  shell.setActive(DESTINATIONS.some((d) => d.id === route.destination) ? route.destination : null);
  if (!data) return;
  const ctx: ViewContext = { data, route, shell, compact: shell.isCompact(), navigate, studioUrl: import.meta.env.VITE_STUDIO_URL || null };
  let result: ViewResult;
  try {
    result = view(ctx);
  } catch (e) {
    result = { crumb: "Error", main: el("div", { class: "bh-view" }, stateView("error", "This view failed to render", String((e as Error)?.message ?? e))) };
  }
  shell.setCrumb(result.crumb);
  shell.main.replaceChildren(result.main);
  shell.main.scrollTop = 0;
  shell.setInspector(result.inspector?.title ?? "Inspector", result.inspector?.content ?? stateView("empty", "Nothing to inspect here"));
  prefs.set({ lastRoute: route.path + (route.query.toString() ? `?${route.query}` : "") });
  document.title = `${result.crumb} · Black House Core`;
}

async function boot() {
  if (!location.hash) {
    const last = prefs.get().lastRoute;
    history.replaceState(null, "", `#${last ?? "/studio"}`);
  }
  shell.setActive(parseRoute(location.hash).destination);
  shell.setCrumb("Loading");
  shell.main.replaceChildren(stateView("loading", "Loading the registry and knowledge index"));
  shell.setInspector("Inspector", stateView("loading", "Loading"));
  try {
    const mod = await import("virtual:bh-core-data");
    data = mod.default;
    if (!data?.projects?.projects || !data.knowledgeIndex?.documents) throw new Error("The bundled records are incomplete.");
  } catch (e) {
    shell.setCrumb("Error");
    shell.main.replaceChildren(stateView("error", "The records could not be loaded", String((e as Error)?.message ?? e), "Reload the page. If it persists, run bh doctor."));
    shell.setInspector("Inspector", stateView("error", "No data"));
    return;
  }
  render();
}

window.addEventListener("hashchange", render);
let wasCompact = shell.isCompact();
window.addEventListener("resize", () => { if (shell.isCompact() !== wasCompact) { wasCompact = shell.isCompact(); render(); } });
void boot();
