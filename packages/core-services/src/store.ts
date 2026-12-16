// Reading and writing the record files. Node only.
import { readFile, writeFile, rename } from "node:fs/promises";
import { join } from "node:path";
import type { SchemaName } from "@kalikeefbiz/bh-contracts";
import { RECORD_FILES, type CoreData } from "./data.ts";
import { buildDefect, type DefectInput } from "./ledger.ts";
import { validateRecord } from "./validate.ts";
import type { Defect } from "@kalikeefbiz/bh-contracts";

export class RecordError extends Error {
  readonly file: string;
  readonly problems: string[];
  constructor(file: string, problems: string[]) {
    super(`${file}: ${problems.join("; ")}`);
    this.name = "RecordError";
    this.file = file;
    this.problems = problems;
  }
}

/** Reads and parses one record file. Throws RecordError when it is missing or not JSON. */
export async function readRecord(root: string, name: SchemaName): Promise<unknown> {
  const file = RECORD_FILES[name];
  let text: string;
  try {
    text = await readFile(join(root, file), "utf8");
  } catch (e) {
    throw new RecordError(file, [`cannot read: ${(e as NodeJS.ErrnoException).code ?? String(e)}`]);
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new RecordError(file, [`not valid JSON: ${(e as Error).message}`]);
  }
}

/** Loads every record and validates each against its schema. Throws on the first invalid file. */
export async function loadCoreData(root: string): Promise<CoreData> {
  const out: Partial<Record<SchemaName, unknown>> = {};
  for (const name of Object.keys(RECORD_FILES) as SchemaName[]) {
    const data = await readRecord(root, name);
    const result = validateRecord(name, data);
    if (!result.ok) throw new RecordError(RECORD_FILES[name], result.errors);
    out[name] = data;
  }
  return out as CoreData;
}

async function writeJson(root: string, file: string, data: unknown) {
  const path = join(root, file);
  const tmp = `${path}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
  await rename(tmp, path); // atomic replace: a failed write never leaves half a ledger
}

/** Validates a new defect against the ledger schema and appends it. Returns the stored entry. */
export async function appendDefect(root: string, input: DefectInput): Promise<Defect> {
  const data = await loadCoreData(root);
  const defect = buildDefect(data, input);
  const ledger = { ...data.engineeringDefects, defects: [...data.engineeringDefects.defects, defect] };
  const result = validateRecord("engineeringDefects", ledger);
  if (!result.ok) throw new RecordError(RECORD_FILES.engineeringDefects, result.errors);
  await writeJson(root, RECORD_FILES.engineeringDefects, ledger);
  return defect;
}
