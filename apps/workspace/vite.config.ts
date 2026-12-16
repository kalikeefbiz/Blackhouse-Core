// The workspace reads the same records as the CLI, bundled at build time from registry/, knowledge/ and
// ledgers/. BH_DATA=fixtures bundles fixtures/core-data/ instead: that is the only build ever published.
import { defineConfig, type Plugin } from "vite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const FILES = {
  projects: "registry/projects.json",
  technologies: "registry/technologies.json",
  knowledgeSources: "knowledge/sources.json",
  knowledgeIndex: "knowledge/index.json",
  conflicts: "knowledge/conflicts.json",
  engineeringDefects: "ledgers/engineering-defects.json",
} as const;

function coreData(dataset: "repository" | "fixtures"): Plugin {
  const id = "virtual:bh-core-data";
  const base = dataset === "fixtures" ? join(ROOT, "fixtures/core-data") : ROOT;
  return {
    name: "bh-core-data",
    resolveId: (s) => (s === id ? "\0" + id : null),
    load(s) {
      if (s !== "\0" + id) return null;
      const data: Record<string, unknown> = {};
      for (const [key, file] of Object.entries(FILES)) {
        const path = join(base, file);
        this.addWatchFile(path);
        data[key] = JSON.parse(readFileSync(path, "utf8"));
      }
      return `export const dataset = ${JSON.stringify(dataset)};\nexport default ${JSON.stringify(data)};`;
    },
  };
}

export default defineConfig(() => {
  const dataset = process.env.BH_DATA === "fixtures" ? "fixtures" : "repository";
  return {
    base: "./",
    plugins: [coreData(dataset)],
    define: { "import.meta.env.VITE_BH_DATASET": JSON.stringify(dataset) },
    build: { target: "es2022", sourcemap: false, chunkSizeWarningLimit: 1200 },
    server: { port: 5173 },
  };
});
