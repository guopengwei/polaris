import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { fixtureOrigin } from "./local-state.mjs";
import { verifyBuild } from "./verify-build.mjs";

const base = fixtureOrigin;
const timeline = process.argv.includes("--timeline");
if (
  timeline &&
  (!process.env.POLARIS_V2_REHEARSAL || process.argv.includes("--browser"))
)
  throw new Error("Use a separate local rehearsal for the record timeline");
const originalBuild = verifyBuild("development");
if (await fetch(base).catch(() => null))
  throw new Error("Stop the local v2 server before testing");
if (process.env.POLARIS_V2_REHEARSAL && process.argv.includes("--browser")) {
  execFileSync(
    process.execPath,
    ["--import", "tsx", "scripts/v2/interrupted-guide.mjs"],
    { stdio: "inherit" },
  );
}
const start = performance.now();
const worker = spawn(process.execPath, ["scripts/v2/start.mjs"], {
  detached: true,
  stdio: "inherit",
});
const path = `${base}/probe/${crypto.randomUUID().replaceAll("-", "")}`;
const headers = { Origin: base };
async function request(method = "GET") {
  const response = await fetch(path, {
    method,
    headers,
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(response.status, 200);
  return response.json();
}
function memory() {
  const rows = execFileSync("ps", ["-axo", "pid=,ppid=,rss=,comm="], {
    encoding: "utf8",
  })
    .trim()
    .split("\n")
    .map((line) => line.trim().split(/\s+/));
  const descendants = new Set([worker.pid]);
  for (let n = 0; n < 12; n++)
    for (const [pid, parent] of rows)
      if (descendants.has(Number(parent))) descendants.add(Number(pid));
  return rows.reduce(
    (sum, [pid, , rss, ...command]) =>
      sum +
      (descendants.has(Number(pid)) && command.join(" ").endsWith("workerd")
        ? Number(rss)
        : 0),
    0,
  );
}
try {
  for (let i = 0; i < 120; i++) {
    if (worker.exitCode != null) throw new Error("Worker startup failed");
    if ((await fetch(base).catch(() => null))?.ok) break;
    await delay(500);
  }
  const startupMs = Math.round(performance.now() - start);
  await request("POST");
  await request("POST");
  let result;
  for (let i = 0; i < 120; i++) {
    result = await request();
    if (result.delivered) break;
    await delay(500);
  }
  assert.ok(result?.delivered && result.bytes > 0);
  assert.deepEqual(await request("POST"), result);
  assert.deepEqual(await request(), result);
  console.log({
    startupMs,
    renderAndPutMs: result.duration,
    pdfBytes: result.bytes,
    localWorkerdGroupRssKiB: memory(),
  });
  if (timeline || process.argv.includes("--browser")) {
    const scripts = timeline
      ? ["record-timeline-demo"]
      : ["demo", "records-demo", "pdf-demo"];
    if (!timeline && process.env.POLARIS_V2_REHEARSAL)
      scripts.push("operator-demo", "stewardship-demo", "accessibility");
    for (const script of scripts) {
      const args = [`scripts/v2/${script}.mjs`];
      if (script === "accessibility") args.push("--populated");
      const child = spawn(process.execPath, args, {
        stdio: "inherit",
        env: {
          ...process.env,
          V2_OWNED_REHEARSAL: process.env.POLARIS_V2_REHEARSAL,
        },
      });
      // Native PDF extraction and font loading happen after the startup
      // probe. Sample the emulator process group through each browser stage.
      // RSS includes local runtime overhead and is not per-isolate memory.
      let samples = 0;
      let high = 0;
      const sample = () => {
        const rss = memory();
        if (rss > 0) {
          high = Math.max(high, rss);
          samples++;
        }
      };
      sample();
      const timer = setInterval(sample, 500);
      try {
        assert.equal((await once(child, "exit"))[0], 0);
      } finally {
        clearInterval(timer);
        sample();
        console.log({
          stage: script,
          samples,
          maxSampledWorkerdGroupRssKiB: high,
        });
      }
    }
  }
} finally {
  if (worker.exitCode == null) {
    process.kill(-worker.pid, "SIGINT");
    await once(worker, "exit");
  }
}
assert.deepEqual(
  verifyBuild("development"),
  originalBuild,
  "Build changed during rehearsal",
);
