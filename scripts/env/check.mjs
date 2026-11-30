#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  checkValues,
  loadManifest,
  projectRoot,
  readValues,
} from "./manifest.mjs";

const path = join(projectRoot, ".dev.vars");
if (!existsSync(path)) {
  console.error(
    "Missing .dev.vars. Copy .dev.vars.example and set the required values.",
  );
  process.exitCode = 1;
} else {
  const { errors, unknown } = checkValues(
    loadManifest(),
    readValues(readFileSync(path, "utf8")),
  );
  for (const name of unknown)
    console.warn(`Unknown environment entry: ${name}`);
  for (const error of errors) console.error(error);
  if (errors.length) process.exitCode = 1;
  else console.log("Environment entries validated.");
}
