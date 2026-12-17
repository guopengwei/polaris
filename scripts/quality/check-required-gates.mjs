import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const { requiredCore } = JSON.parse(
  readFileSync(
    new URL("../../config/quality-gates.json", import.meta.url),
    "utf8",
  ),
);
export function assertResults({ mode, event, stagingUrl, results }) {
  if (!["verify", "release-core"].includes(mode))
    throw new Error("Unknown gate mode");
  const browser =
    mode === "verify" && event === "workflow_dispatch" && Boolean(stagingUrl);
  for (const name of requiredCore) {
    if (results[name]?.result !== "success")
      throw new Error("Required check failed: " + name);
  }
  const expected = browser ? "success" : "skipped";
  if (results["staging-browser"]?.result !== expected)
    throw new Error("Unexpected staging browser result, expected " + expected);
  return browser ? "Staging browser passed" : "Staging browser not applicable";
}

export function assertRevision(expected, actual) {
  if (!/^[a-f0-9]{40}$/u.test(expected) || actual !== expected)
    throw new Error("Revision mismatch");
}

export function assertRelease(ref, head, verifiedSha) {
  if (ref !== "refs/heads/main") throw new Error("Releases require main");
  assertRevision(head, verifiedSha);
}

async function main(mode, env) {
  const head = execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  if (mode === "stamp") {
    writeFileSync(
      "build/client/polaris-revision.json",
      JSON.stringify({ commit: head }) + "\n",
    );
    return;
  }
  assertRevision(env.GITHUB_SHA, head);
  if (mode === "release")
    return assertRelease(env.GITHUB_REF, head, env.VERIFIED_SHA);
  if (mode === "staging") {
    const url = new URL("/polaris-revision.json", env.PLAYWRIGHT_BASE_URL);
    url.searchParams.set("check", crypto.randomUUID());
    const response = await fetch(url, { cache: "no-store", redirect: "error" });
    if (!response.ok)
      throw new Error("Cannot verify deployed staging revision");
    assertRevision(head, (await response.json()).commit);
    if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `sha=${head}\n`);
    return;
  }
  if (mode === "assert" && env.GATE_MODE === "release-core")
    assertRelease(env.GITHUB_REF, head, env.GITHUB_SHA);
  if (mode !== "assert") throw new Error("Unknown quality operation");
  console.log(
    assertResults({
      mode: env.GATE_MODE,
      event: env.GITHUB_EVENT_NAME,
      stagingUrl: env.STAGING_URL,
      results: JSON.parse(env.JOB_RESULTS),
    }),
  );
  appendFileSync(env.GITHUB_OUTPUT, "sha=" + head + "\n");
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  await main(process.argv[2], process.env);
