import { readdir, readFile, stat } from "node:fs/promises";
import { basename, join } from "node:path";
import { gzipSync } from "node:zlib";

const BUILD_ASSET_DIR = join(process.cwd(), "build", "client", "assets");
const TARGET_ROUTE_ID = "routes/dashboard/assistant";
const BUDGETS = Object.freeze({
  javascriptFiles: 110,
  javascriptGzipBytes: 270 * 1024,
  cssGzipBytes: 35 * 1024,
});

async function loadReactRouterManifest() {
  const filenames = await readdir(BUILD_ASSET_DIR);
  const manifestFilename = filenames.find(
    (filename) => filename.startsWith("manifest-") && filename.endsWith(".js"),
  );
  if (!manifestFilename) {
    throw new Error(
      "React Router asset manifest is missing. Run the production build first.",
    );
  }

  const source = await readFile(
    join(BUILD_ASSET_DIR, manifestFilename),
    "utf8",
  );
  const assignmentIndex = source.indexOf("=");
  const terminatorIndex = source.lastIndexOf(";");
  if (assignmentIndex < 0 || terminatorIndex <= assignmentIndex) {
    throw new Error("React Router asset manifest has an unexpected format.");
  }
  return JSON.parse(source.slice(assignmentIndex + 1, terminatorIndex));
}

function collectRouteChain(manifest, routeId) {
  const chain = [];
  let currentId = routeId;
  while (currentId) {
    const route = manifest.routes[currentId];
    if (!route) {
      throw new Error(`Route ${currentId} is missing from the build manifest.`);
    }
    chain.unshift(route);
    currentId = route.parentId;
  }
  return chain;
}

function addManifestAssets(target, manifestEntry) {
  if (manifestEntry.module) target.add(manifestEntry.module);
  for (const imported of manifestEntry.imports ?? []) target.add(imported);
  for (const stylesheet of manifestEntry.css ?? []) target.add(stylesheet);
}

async function measureAssets(assetUrls) {
  const result = {
    javascriptFiles: 0,
    javascriptRawBytes: 0,
    javascriptGzipBytes: 0,
    cssRawBytes: 0,
    cssGzipBytes: 0,
  };

  for (const assetUrl of assetUrls) {
    const filename = basename(assetUrl);
    const path = join(BUILD_ASSET_DIR, filename);
    await stat(path);
    const contents = await readFile(path);
    const gzipBytes = gzipSync(contents).byteLength;
    if (filename.endsWith(".js")) {
      result.javascriptFiles += 1;
      result.javascriptRawBytes += contents.byteLength;
      result.javascriptGzipBytes += gzipBytes;
    } else if (filename.endsWith(".css")) {
      result.cssRawBytes += contents.byteLength;
      result.cssGzipBytes += gzipBytes;
    }
  }
  return result;
}

function formatKiB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

const manifest = await loadReactRouterManifest();
const assetUrls = new Set();
addManifestAssets(assetUrls, manifest.entry);
for (const route of collectRouteChain(manifest, TARGET_ROUTE_ID)) {
  addManifestAssets(assetUrls, route);
}
for (const filename of await readdir(BUILD_ASSET_DIR)) {
  if (filename.endsWith(".css")) assetUrls.add(`/assets/${filename}`);
}

const measured = await measureAssets(assetUrls);
console.log(
  [
    `Assistant initial route: ${measured.javascriptFiles} JavaScript files`,
    `${formatKiB(measured.javascriptGzipBytes)} JavaScript gzip`,
    `${formatKiB(measured.cssGzipBytes)} CSS gzip`,
  ].join(", "),
);

const failures = [];
if (measured.javascriptFiles > BUDGETS.javascriptFiles) {
  failures.push(
    `JavaScript file count ${measured.javascriptFiles} exceeds ${BUDGETS.javascriptFiles}`,
  );
}
if (measured.javascriptGzipBytes > BUDGETS.javascriptGzipBytes) {
  failures.push(
    `JavaScript gzip ${formatKiB(measured.javascriptGzipBytes)} exceeds ${formatKiB(BUDGETS.javascriptGzipBytes)}`,
  );
}
if (measured.cssGzipBytes > BUDGETS.cssGzipBytes) {
  failures.push(
    `CSS gzip ${formatKiB(measured.cssGzipBytes)} exceeds ${formatKiB(BUDGETS.cssGzipBytes)}`,
  );
}

if (failures.length > 0) {
  throw new Error(
    `Route performance budget failed:\n- ${failures.join("\n- ")}`,
  );
}
