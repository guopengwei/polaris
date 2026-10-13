import { spawnSync } from "node:child_process";
import {
  existsSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const reviewDir = dirname(fileURLToPath(import.meta.url));
const repoDir = resolve(reviewDir, "../..");
const probeDir = join(reviewDir, "probes");
const archives = readdirSync(probeDir).filter((name) =>
  /\.test\.tsx?\.txt$/.test(name),
);
const temporaryFiles = [];

console.log(
  "Review evidence: these probes assert the CURRENT DEFECTS, not fixed behavior.",
);
console.log(
  "The runner materializes only local synthetic tests and removes them afterward.",
);

try {
  for (const archive of archives) {
    const target = join(probeDir, archive.slice(0, -4));
    if (existsSync(target)) throw new Error(`Refusing to overwrite ${target}`);
    writeFileSync(target, readFileSync(join(probeDir, archive)), {
      flag: "wx",
    });
    temporaryFiles.push(target);
  }
  const result = spawnSync(
    process.execPath,
    [
      join(repoDir, "node_modules/vitest/vitest.mjs"),
      "run",
      ...temporaryFiles.map((file) => relative(repoDir, file)),
    ],
    { cwd: repoDir, stdio: "inherit" },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  for (const file of temporaryFiles) unlinkSync(file);
}
