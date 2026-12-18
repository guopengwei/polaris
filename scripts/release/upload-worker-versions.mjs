#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  checkBuildTarget,
  findWranglerConfigs,
  parseJsonc,
  prepareAppBuildConfig,
  releaseTarget,
  resolveDeployConfigPath,
} from "../deploy-all-workers.mjs";

import { inventory } from "./cutover.mjs";
import {
  beginGraphDeployment,
  finishGraphDeployment,
} from "./graph-attestation.mjs";

const projectRoot = resolve(import.meta.dirname, "../..");

function wrangler(args, capture) {
  return execFileSync("pnpm", ["exec", "wrangler", ...args], {
    cwd: projectRoot,
    encoding: "utf8",
    stdio: ["ignore", capture ? "pipe" : "inherit", "inherit"],
  });
}

// Wrangler checks zone routes even for an unchanged custom domain. Verify the account
// attachment before omitting that redundant write. Keep publishing every other trigger.
export function domainsMatch(routes, domains, service) {
  return (
    routes.length > 0 &&
    domains.length === routes.length &&
    routes.every(
      (route) =>
        route.custom_domain === true &&
        domains.some(
          (domain) =>
            domain.hostname === route.pattern &&
            domain.service === service &&
            domain.environment === "production" &&
            (!route.zone_name || domain.zone_name === route.zone_name) &&
            (!route.zone_id || domain.zone_id === route.zone_id),
        ),
    )
  );
}

async function existingProxyDomain(environment) {
  if (environment !== "production") return false;
  const config = parseJsonc(
    readFileSync(resolve(projectRoot, "wrangler.gemini-proxy.jsonc"), "utf8"),
  );
  if (
    config.workers_dev !== false ||
    !config.routes?.every((route) => route.custom_domain === true)
  )
    return false;
  const url = new URL(
    `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/workers/domains`,
  );
  url.searchParams.set("service", config.name);
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
  });
  if (!response.ok)
    throw new Error(`worker_domain_read_failed:${response.status}`);
  const body = await response.json();
  if (!body.success || !Array.isArray(body.result))
    throw new Error("worker_domain_inventory_invalid");
  return domainsMatch(config.routes, body.result, config.name);
}

export function uploadWorkerVersions(
  environment,
  deploy,
  run = wrangler,
  proxyDomainVerified = false,
) {
  const target = releaseTarget();
  if (!["staging", "production"].includes(environment))
    throw new Error("Unknown release environment");
  const targetArgs = (source) => {
    const args = ["--config", resolveDeployConfigPath(source)];
    if (target.id === "v1" && environment !== "production")
      args.push("--env", environment);
    return args;
  };
  const versions = {};
  for (const source of findWranglerConfigs(target.id)) {
    const args = targetArgs(source);
    const output = run(["versions", "upload", ...args], true);
    const id = output.match(
      /(?:Version ID|Worker Version)\s*[:=]\s*([0-9a-f-]{36})/iu,
    )?.[1];
    if (!id) throw new Error(`worker_version_id_missing:${source}`);
    versions[source] = id;
    if (deploy) {
      run(["versions", "deploy", `${id}@100%`, ...args, "--yes"], false);
      const verified =
        environment === "production" &&
        source === "wrangler.gemini-proxy.jsonc" &&
        proxyDomainVerified;
      if (verified) {
        const config = parseJsonc(
          readFileSync(resolve(projectRoot, source), "utf8"),
        );
        const triggerConfig = resolve(
          projectRoot,
          `.proxy-triggers-${crypto.randomUUID()}.json`,
        );
        try {
          writeFileSync(
            triggerConfig,
            JSON.stringify({ ...config, routes: [] }),
            { flag: "wx" },
          );
          run(["triggers", "deploy", "--config", triggerConfig], false);
        } finally {
          rmSync(triggerConfig, { force: true });
        }
      } else run(["triggers", "deploy", ...args], false);
    }
  }

  if (deploy) {
    for (const [source, expected] of Object.entries(versions)) {
      const deployment = JSON.parse(
        run(["deployments", "status", "--json", ...targetArgs(source)], true),
      );
      const active = deployment.versions;
      if (
        active?.length !== 1 ||
        active[0].version_id !== expected ||
        active[0].percentage !== 100
      )
        throw new Error(`active_worker_version_mismatch:${source}`);
    }
  }
  return versions;
}

if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const environment = process.argv[2] ?? "staging";
  const outputArgument = process.argv[3]?.startsWith("--")
    ? undefined
    : process.argv[3];
  const outputPath = resolve(
    projectRoot,
    outputArgument ??
      (releaseTarget().id === "v2"
        ? ".scratch/v2-worker-versions.json"
        : ".scratch/worker-versions.json"),
  );
  const release = releaseTarget();
  if (release.id === "v2") {
    const { verifyDeployment } = await import("../v2/verify-build.mjs");
    verifyDeployment(environment);
  } else {
    checkBuildTarget(
      JSON.parse(readFileSync(resolve(projectRoot, release.build), "utf8")),
      environment,
    );
    prepareAppBuildConfig(
      environment === "production" ? undefined : environment,
    );
  }
  const deploy = process.argv.includes("--deploy");
  const deployV1 = deploy && release.id === "v1";
  const db = deployV1 ? inventory(environment) : null;
  const proxyDomainVerified =
    deployV1 && (await existingProxyDomain(environment));
  const generation = db && beginGraphDeployment(db.query);
  const versions = uploadWorkerVersions(
    environment,
    deploy,
    wrangler,
    proxyDomainVerified,
  );
  if (db && generation) finishGraphDeployment(db.query, generation, versions);
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, `${JSON.stringify(versions, null, 2)}\n`);
}
