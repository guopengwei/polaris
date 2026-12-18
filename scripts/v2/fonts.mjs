import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { v2Bindings } from "../release/v2-config.mjs";
import { resourceTarget } from "./resource-target.mjs";

const { environment, connection } = resourceTarget(process.argv.slice(2));
const bucket = v2Bindings("wrangler.v2.jsonc", environment).r2_buckets[0]
  .bucket_name;
const destination = ".wrangler/v2-fonts";
execFileSync(
  process.execPath,
  ["scripts/pdf/prepare-fonts.mjs", "--output", destination],
  { stdio: "inherit" },
);
for (const { name, sha256 } of JSON.parse(
  readFileSync("config/pdf-fonts.json", "utf8"),
)) {
  execFileSync(
    "pnpm",
    [
      "exec",
      "wrangler",
      "r2",
      "object",
      "put",
      `${bucket}/system/fonts/${sha256}/${name}`,
      "--file",
      destination + "/" + name,
      ...connection,
    ],
    { stdio: "inherit" },
  );
}
