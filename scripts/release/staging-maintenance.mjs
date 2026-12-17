#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseJsonc } from "../deploy-all-workers.mjs";

const bucket = "polaris-staging-storage";
const prefix = "system/staging-maintenance/v1/";
const hold = `${prefix}closed`;

// This is one point-in-time observation. Older versions, paused queues
// and application state need their own evidence before a migration.
export function stagingStatus(page) {
  if (
    !page?.success ||
    !Array.isArray(page.result) ||
    page.result.length >= 1000 ||
    page.result_info?.cursor ||
    page.truncated ||
    page.cursor
  )
    throw Error("Incomplete staging maintenance inventory");
  const byHandler = {};
  let held = false;
  let tracked = 0;
  for (const { key } of page.result) {
    if (key === hold && !held) {
      held = true;
      continue;
    }
    const match =
      typeof key === "string" &&
      key.startsWith(prefix) &&
      key
        .slice(prefix.length)
        .match(
          /^active\/([a-z-]+\/(?:fetch|scheduled|queue|workflow))\/[a-f0-9-]{36}$/,
        );
    if (!match) throw Error("Unexpected staging maintenance object");
    byHandler[match[1]] = (byHandler[match[1]] ?? 0) + 1;
    tracked++;
  }
  return { held, tracked, byHandler };
}
// Match every queue entrypoint using the R2 staging guard, not only the
// three queues currently called out by the migration receipt.
const guardedWorkerConfigs = [
  "wrangler.jsonc",
  "wrangler.case-refresh.jsonc",
  "wrangler.deep-search.jsonc",
  "wrangler.doc.jsonc",
  "wrangler.exports.jsonc",
  "wrangler.guideline.jsonc",
  "wrangler.molecular-tumor-board.jsonc",
  "wrangler.pdf.jsonc",
  "wrangler.pro-reports.jsonc",
  "wrangler.second-opinion.jsonc",
  "wrangler.trials.jsonc",
];
export const stagingQueueNames = guardedWorkerConfigs.flatMap(
  (config) =>
    parseJsonc(
      readFileSync(resolve(import.meta.dirname, "../..", config), "utf8"),
    ).env.staging.queues?.consumers?.map(({ queue }) => queue) ?? [],
);

export async function assertNativePause(readQueue, names = stagingQueueNames) {
  if (
    !names.length ||
    new Set(names).size !== names.length ||
    names.some((name) => !/^polaris-[a-z-]+-staging$/u.test(name))
  )
    throw new Error("Invalid staging queue inventory");
  const queues = await Promise.all(
    names.map(async (name) => {
      const result = await readQueue(name);
      if (
        result?.success !== true ||
        !Array.isArray(result.result) ||
        result.result.length !== 1 ||
        result.result[0].queue_name !== name ||
        !/^[a-f0-9]{32}$/u.test(result.result[0].queue_id) ||
        result.result[0].settings?.delivery_paused !== true
      )
        throw new Error(`Native delivery pause not verified: ${name}`);
      return { name, id: result.result[0].queue_id };
    }),
  );
  return { queues, observedAt: new Date().toISOString() };
}

function wrangler(args, input) {
  try {
    return execFileSync("pnpm", ["exec", "wrangler", ...args], {
      input,
      encoding: "utf8",
      stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
    }).trim();
  } catch {
    throw Error(
      "Wrangler staging maintenance command failed. Check access and read status again.",
    );
  }
}
function accountAccess() {
  const { accounts } = JSON.parse(wrangler(["whoami", "--json"]));
  if (accounts.length !== 1 || !/^[a-f0-9]{32}$/.test(accounts[0].id))
    throw Error("Ambiguous Cloudflare account");
  const token = JSON.parse(wrangler(["auth", "token", "--json"])).token;
  return async (path, params) => {
    const url = new URL(
      `https://api.cloudflare.com/client/v4/accounts/${accounts[0].id}/${path}`,
    );
    url.search = new URLSearchParams(params);
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      redirect: "error",
    });
    if (!response.ok)
      throw Error("Could not read staging maintenance inventory");
    return response.json();
  };
}
async function status() {
  return stagingStatus(
    await accountAccess()(`r2/buckets/${bucket}/objects`, {
      prefix,
      limit: "1000",
    }),
  );
}
function holdId(value) {
  if (value.startsWith("{")) return JSON.parse(value).id;
  return value; // Existing hold objects contain only the UUID.
}
const object = [
  `${bucket}/${hold}`,
  "--remote",
  "--config",
  "wrangler.jsonc",
  "--env",
  "staging",
];
const remote = {
  status,
  read: () => holdId(wrangler(["r2", "object", "get", ...object, "--pipe"])),
  checkPaused: () => {
    const read = accountAccess();
    return assertNativePause((name) => read("queues", { name, page: "1" }));
  },
  close: (id, admission) => {
    wrangler(
      ["r2", "object", "put", ...object, "--pipe"],
      JSON.stringify({ id, admission }),
    );
  },
  open: () => {
    wrangler(["r2", "object", "delete", ...object]);
  },
};
// This requires one operator and exclusion of concurrent control changes.
// The window ID prevents accidentally removing another operation's hold.
export async function setHold(action, id, store = remote) {
  if (
    !["hold", "resume"].includes(action) ||
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)
  )
    throw Error("Expected hold or resume and the staging window UUID");
  const before = await store.status();
  let pause;
  if (action === "hold") {
    if (before.held) throw Error("Staging is already held");
    pause = await store.checkPaused();
    await store.close(id, pause);
  } else {
    if (!before.held || (await store.read()) !== id)
      throw Error("Staging hold missing or belongs to another window");
    await store.open();
  }
  const after = await store.status();
  if (
    after.held !== (action === "hold") ||
    (after.held && (await store.read()) !== id)
  )
    throw Error("Verify staging hold state");
  if (action === "hold") {
    // If an operator intervened during close, keep writers held and fail the
    // command. Never reopen automatically after an ambiguous barrier.
    const verified = await store.checkPaused();
    if (JSON.stringify(verified.queues) !== JSON.stringify(pause.queues))
      throw new Error("Staging queue identity changed during hold");
    return { ...after, nativePause: verified };
  }
  return after;
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const [action, id, ...rest] = process.argv.slice(2);
  if (rest.length || (action === "status" && id !== undefined))
    throw Error("Unexpected arguments");
  console.log(
    JSON.stringify(
      action === "status" ? await status() : await setHold(action, id),
    ),
  );
}
