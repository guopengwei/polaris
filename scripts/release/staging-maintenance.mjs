#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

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
async function status() {
  const { accounts } = JSON.parse(wrangler(["whoami", "--json"]));
  if (accounts.length !== 1 || !/^[a-f0-9]{32}$/.test(accounts[0].id))
    throw Error("Ambiguous Cloudflare account");
  const token = JSON.parse(wrangler(["auth", "token", "--json"])).token;
  const url = new URL(
    `https://api.cloudflare.com/client/v4/accounts/${accounts[0].id}/r2/buckets/${bucket}/objects`,
  );
  url.searchParams.set("prefix", prefix);
  url.searchParams.set("limit", "1000");
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    redirect: "error",
  });
  if (!response.ok) throw Error("Could not read staging maintenance inventory");
  return stagingStatus(await response.json());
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
  read: () => wrangler(["r2", "object", "get", ...object, "--pipe"]),
  close: (id) => {
    wrangler(["r2", "object", "put", ...object, "--pipe"], id);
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
  if (action === "hold") {
    if (before.held) throw Error("Staging is already held");
    await store.close(id);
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
