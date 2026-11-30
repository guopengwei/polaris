import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { routeModules } from "./ts-source-graph.mjs";

const root = process.cwd();
const routes = routeModules(root);
const baseline = JSON.parse(
  await readFile(path.join(root, "config/module-size-baseline.json"), "utf8"),
);
const productionRoots = ["app", "workers"];
const extensions = new Set([".ts", ".tsx"]);
const violations = [];

async function visit(relativeDirectory) {
  const entries = await readdir(path.join(root, relativeDirectory), {
    withFileTypes: true,
  });
  for (const entry of entries) {
    const relativePath = path.posix.join(relativeDirectory, entry.name);
    if (entry.isDirectory()) {
      await visit(relativePath);
      continue;
    }
    if (!extensions.has(path.extname(entry.name))) continue;
    if (
      (relativePath.endsWith(".test.ts") ||
        relativePath.endsWith(".test.tsx")) &&
      !routes.has(relativePath)
    ) {
      continue;
    }
    const contents = await readFile(path.join(root, relativePath), "utf8");
    const lineCount = contents.split(/\r?\n/u).length - 1;
    const allowed = baseline[relativePath] ?? 1_000;
    if (lineCount > allowed) {
      violations.push(`${relativePath}: ${lineCount} lines (limit ${allowed})`);
    }
  }
}

for (const productionRoot of productionRoots) {
  await visit(productionRoot);
}

if (violations.length > 0) {
  console.error(
    `Production module size gate failed:\n${violations.join("\n")}`,
  );
  process.exitCode = 1;
} else {
  console.log("Production module size gate passed.");
}
