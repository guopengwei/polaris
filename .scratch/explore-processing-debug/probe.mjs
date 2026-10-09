import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const output = execFileSync(
  "corepack",
  [
    "pnpm",
    "exec",
    "wrangler",
    "d1",
    "execute",
    "DB",
    "--remote",
    "--config",
    "wrangler.jsonc",
    "--json",
    "--command",
    readFileSync(new URL("./status.sql", import.meta.url), "utf8"),
  ],
  { encoding: "utf8" },
);
const [query] = JSON.parse(output);
const row = query.results[0];
console.log(JSON.stringify(row, null, 2));
if (!row) throw new Error("Refresh record missing");
if (
  ["queued", "running", "planned"].includes(row.status) &&
  row.blocked_items > 0 &&
  row.review_items > 0 &&
  row.runnable_items === 0 &&
  row.active_jobs === 0
) {
  console.error(
    "FAIL: Explore reports active processing with zero executable work; remaining work requires review.",
  );
  process.exitCode = 1;
} else {
  console.log("Reported stuck-state signature absent.");
}
