import type { CoreData } from "@kalikeefbiz/bh-core-services/browser";
import type { Shell } from "@kalikeefbiz/bh-workspace";
import type { Route } from "../router.ts";

export interface ViewContext {
  data: CoreData;
  route: Route;
  shell: Shell;
  compact: boolean;
  navigate(hash: string): void;
  studioUrl: string | null;
}
export interface ViewResult {
  crumb: string;
  main: Node;
  inspector?: { title: string; content: Node };
}
