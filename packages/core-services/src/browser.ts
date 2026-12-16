// Browser-safe entry: the pure service functions, with no file system, git or schema compiler.
export * from "./data.ts";
export * from "./registry.ts";
export * from "./knowledge.ts";
export { listDefects, nextDefectId } from "./ledger.ts";
