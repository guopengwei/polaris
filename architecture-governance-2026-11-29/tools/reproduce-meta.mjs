// Read-only deterministic reproduction against the real exported route meta functions.
// Usage: node reproduce-meta.mjs [repository-root] [output-json]
// Requires the checkout's pinned dependencies to be installed.
import path from "node:path";
import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

if (process.argv.includes("--help")) {
  console.log("Usage: node reproduce-meta.mjs [repository-root] [output-json]");
  process.exit(0);
}
const root = path.resolve(process.argv[2] ?? process.cwd());
const outputFile = process.argv[3];
const require = createRequire(path.join(root, "package.json"));
const { createServer } = await import(pathToFileURL(require.resolve("vite")));
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  root,
  server: { middlewareMode: true },
  resolve: {
    alias: { "~": path.join(root, "app"), "@workers": path.join(root, "workers") },
  },
  logLevel: "error",
});
const results = [];
try {
  for (const route of ["features", "contact"]) {
    const module = await server.ssrLoadModule(`/app/routes/${route}.tsx`);
    for (const scenario of ["no-root", "invalid-root"]) {
      const matches = scenario === "no-root"
        ? []
        : [{ id: "root", data: { dictionary: "invalid" } }];
      try {
        results.push({ route, scenario, result: module.meta({ matches }) });
      } catch (error) {
        results.push({ route, scenario, error: error.name, message: error.message });
      }
    }
  }
} finally {
  await server.close();
}
const resultJson = JSON.stringify(results, null, 2);
if (outputFile) await writeFile(path.resolve(outputFile), resultJson + "\n");
console.log(resultJson);
