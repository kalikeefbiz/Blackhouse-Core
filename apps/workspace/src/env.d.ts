declare module "virtual:bh-core-data" {
  import type { CoreData } from "@kalikeefbiz/bh-core-services/browser";
  export const dataset: "repository" | "fixtures";
  const data: CoreData;
  export default data;
}
interface ImportMetaEnv {
  readonly VITE_STUDIO_URL?: string;
  readonly VITE_BH_DATASET: "repository" | "fixtures";
}
