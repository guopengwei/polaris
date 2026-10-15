import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const args = process.argv.slice(2);
const value = (flag) =>
  args.includes(flag) ? args[args.indexOf(flag) + 1] : null;
const destination = resolve(value("--output") ?? ".cache/pdf-fonts");
const bucket = value("--bucket");
if (args.includes("--remote") && !bucket)
  throw new Error("--remote requires an explicit --bucket");
const fonts = JSON.parse(
  await readFile(
    new URL("../../config/pdf-fonts.json", import.meta.url),
    "utf8",
  ),
);
await mkdir(destination, { recursive: true });
for (const font of fonts) {
  const file = resolve(destination, font.name);
  let bytes;
  try {
    bytes = await readFile(file);
  } catch {
    /* Download missing assets. */
  }
  if (
    !bytes ||
    createHash("sha256").update(bytes).digest("hex") !== font.sha256
  ) {
    const response = await fetch(font.url);
    if (!response.ok)
      throw new Error(
        `Font download failed: ${font.name} (${response.status})`,
      );
    bytes = Buffer.from(await response.arrayBuffer());
    if (createHash("sha256").update(bytes).digest("hex") !== font.sha256)
      throw new Error(`Font checksum failed: ${font.name}`);
    await writeFile(file, bytes);
  }
  console.log(`Verified ${font.name}`);
  if (bucket) {
    const result = spawnSync(
      resolve("node_modules/.bin/wrangler"),
      [
        "r2",
        "object",
        "put",
        `${bucket}/system/fonts/${font.name}`,
        "--file",
        file,
        args.includes("--remote") ? "--remote" : "--local",
      ],
      { stdio: "inherit" },
    );
    if (result.status !== 0)
      throw new Error(`Font upload failed: ${font.name}`);
  }
}
