// The eight workspace destinations. `milestone` marks a capability that is not built yet and names the Core
// milestone that builds it (architecture record, execution plan).
import type { Destination } from "@kalikeefbiz/bh-workspace";

export interface Unavailable {
  milestone: string;
  what: string;
}

export const DESTINATIONS: (Destination & { unavailable?: Unavailable })[] = [
  { id: "studio", label: "Studio", icon: "studio", route: "/studio" },
  { id: "lab", label: "Lab", icon: "lab", route: "/lab" },
  {
    id: "toolkit", label: "Toolkit", icon: "toolkit", route: "/toolkit", milestone: "M4",
    unavailable: { milestone: "Core M4", what: "Asset measurement, correction and packaging run in the Asset Production Toolkit (BHLab/toolkit/). Core will call the Toolkit's own commands and pass their reports through; it never reimplements them." },
  },
  {
    id: "world-engine", label: "World Engine", icon: "world", route: "/world-engine", milestone: "M3",
    unavailable: { milestone: "Core M3", what: "The versioned @kalikeefbiz/bhwe package, its demo world and the regression comparison against the source engine's own test suites." },
  },
  {
    id: "assets", label: "Assets", icon: "assets", route: "/assets", milestone: "M4",
    unavailable: { milestone: "Core M4", what: "Asset inspection and gate reports from the Toolkit. Asset defects stay in the Toolkit's own ledger; Core links them." },
  },
  { id: "knowledge", label: "Knowledge", icon: "knowledge", route: "/knowledge" },
  {
    id: "agents", label: "Agents", icon: "agents", route: "/agents", milestone: "M2",
    unavailable: { milestone: "Core M2", what: "The MCP server, through which agents fetch project instructions and known fixes." },
  },
  { id: "quality", label: "Quality", icon: "quality", route: "/quality" },
];
