#!/usr/bin/env node
// Runs the TypeScript CLI directly with Node's built-in type stripping (Node 22.18+).
import { main } from "../src/cli.ts";
process.exitCode = await main(process.argv.slice(2));
