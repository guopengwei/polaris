import { readdir, readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { gzipSync } from "node:zlib";

import { releaseTarget } from "../deploy-all-workers.mjs";

const v2 = releaseTarget().id === "v2";
const BUILD_ASSET_DIR = join(
  process.cwd(),
  v2 ? "build-v2" : "build",
  "client",
  "assets",
);
const BUDGETS = Object.freeze({
  javascriptFiles: 90,
  javascriptGzipBytes: 220 * 1024,
  cssGzipBytes: 32 * 1024,
});
const REGRESSION_ALLOWANCE = 1.05;
const ROUTE_BASELINES = Object.freeze({
  public: {
    routeId: "routes/index",
    javascriptFiles: 56,
    javascriptGzipBytes: 190_975,
    cssGzipBytes: 32_748,
  },
  patient: {
    routeId: "routes/dashboard/index",
    javascriptFiles: 76,
    javascriptGzipBytes: 212_397,
    cssGzipBytes: 32_748,
  },
  caregiver: {
    routeId: "routes/dashboard/support",
    javascriptFiles: 90,
    javascriptGzipBytes: 255_113,
    cssGzipBytes: 32_748,
  },
  report: {
    routeId: "routes/dashboard/reports",
    javascriptFiles: 76,
    javascriptGzipBytes: 212_397,
    cssGzipBytes: 32_748,
  },
  admin: {
    routeId: "routes/admin/dashboard",
    javascriptFiles: 74,
    javascriptGzipBytes: 220_313,
    cssGzipBytes: 32_748,
  },
});

async function loadReactRouterManifest() {
  const filenames = await readdir(BUILD_ASSET_DIR);
  let manifestFilename;
  for (const filename of filenames) {
    if (!filename.startsWith("manifest-") || !filename.endsWith(".js")) {
      continue;
    }
    const candidate = await readFile(join(BUILD_ASSET_DIR, filename), "utf8");
    if (candidate.startsWith("window.__reactRouterManifest=")) {
      manifestFilename = filename;
      break;
    }
  }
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
  return {
    filename: manifestFilename,
    manifest: JSON.parse(source.slice(assignmentIndex + 1, terminatorIndex)),
  };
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
    if (!assetSizes.has(assetUrl)) {
      const contents = await readFile(join(BUILD_ASSET_DIR, filename));
      assetSizes.set(assetUrl, {
        bytes: contents.byteLength,
        gzipBytes: gzipSync(contents).byteLength,
      });
    }
    const { bytes, gzipBytes } = assetSizes.get(assetUrl);
    if (filename.endsWith(".js")) {
      result.javascriptFiles += 1;
      result.javascriptRawBytes += bytes;
      result.javascriptGzipBytes += gzipBytes;
    } else if (filename.endsWith(".css")) {
      result.cssRawBytes += bytes;
      result.cssGzipBytes += gzipBytes;
    }
  }
  return result;
}

function formatKiB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

const failures = [];
const { filename, manifest } = await loadReactRouterManifest();
const assetSizes = new Map();
const routes = {};
const json = process.argv.includes("--json");
const stylesheetUrls = new Set();
for (const filename of await readdir(BUILD_ASSET_DIR)) {
  if (filename.endsWith(".css")) stylesheetUrls.add(`/assets/${filename}`);
}

async function measureRoute(routeId) {
  const assetUrls = new Set(stylesheetUrls);
  addManifestAssets(assetUrls, manifest.entry);
  const chain = collectRouteChain(manifest, routeId);
  for (const route of chain) {
    addManifestAssets(assetUrls, route);
  }
  const measured = await measureAssets(assetUrls);
  routes[routeId] = {
    chain: chain.map((route) => route.id),
    assets: [...assetUrls],
    ...measured,
  };
  return measured;
}

if (v2) {
  const { bundleIdentity } = await import("../v2/verify-build.mjs");
  if (bundleIdentity("build-v2/client").gzipBytes > 200 * 1024)
    failures.push("Care Space client exceeds 200 KiB gzip");
}
const measured = await measureRoute(v2 ? "case" : "routes/dashboard/assistant");
if (!json)
  console.log(
    formatMeasurement(
      v2 ? "Care Space case route" : "Assistant initial route",
      measured,
    ),
  );
if (measured.javascriptFiles > BUDGETS.javascriptFiles) {
  failures.push(
    `JavaScript file count ${measured.javascriptFiles} exceeds ${BUDGETS.javascriptFiles}`,
  );
}

const baselines = v2
  ? {
      home: { routeId: "home" },
      submit: { routeId: "submit" },
      inbox: { routeId: "inbox" },
      recovery: { routeId: "recovery" },
    }
  : ROUTE_BASELINES;
for (const [name, baseline] of Object.entries(baselines)) {
  const routeMeasured = await measureRoute(baseline.routeId);
  if (!json)
    console.log(
      formatMeasurement(`${name} representative route`, routeMeasured),
    );
  if (name !== "public") {
    for (const metric of ["javascriptFiles", "javascriptGzipBytes"]) {
      if (routeMeasured[metric] > BUDGETS[metric]) {
        failures.push(
          `${name} ${metric} ${routeMeasured[metric]} exceeds absolute budget ${BUDGETS[metric]}`,
        );
      }
    }
    if (routeMeasured.cssGzipBytes > BUDGETS.cssGzipBytes) {
      failures.push(
        `${name} cssGzipBytes ${routeMeasured.cssGzipBytes} exceeds absolute budget ${BUDGETS.cssGzipBytes}`,
      );
    }
    continue;
  }
  for (const metric of [
    "javascriptFiles",
    "javascriptGzipBytes",
    "cssGzipBytes",
  ]) {
    const maximum = Math.ceil(baseline[metric] * REGRESSION_ALLOWANCE);
    if (routeMeasured[metric] > maximum) {
      failures.push(
        `${name} ${metric} ${routeMeasured[metric]} exceeds 105% baseline ${maximum}`,
      );
    }
  }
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

if (json) {
  const commonAssets = [...assetSizes.keys()].filter((url) =>
    Object.values(routes).every((route) => route.assets.includes(url)),
  );
  console.log(
    JSON.stringify(
      {
        manifest: filename,
        routes,
        assets: Object.fromEntries(assetSizes),
        commonAssets,
        failures,
      },
      null,
      2,
    ),
  );
}

if (failures.length > 0) {
  throw new Error(
    `Route performance budget failed:\n- ${failures.join("\n- ")}`,
  );
}

function formatMeasurement(label, value) {
  return [
    `${label}: ${value.javascriptFiles} JavaScript files`,
    `${formatKiB(value.javascriptGzipBytes)} JavaScript gzip`,
    `${formatKiB(value.cssGzipBytes)} CSS gzip`,
  ].join(", ");
}
