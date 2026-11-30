import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";

const script = "scripts/quality/compatibility-inventory.mjs";

it("distinguishes durable pending work, inflight runs and retained versions", () => {
  const result = JSON.parse(
    execFileSync(process.execPath, [script], { encoding: "utf8" }),
  );
  expect(result).toEqual({
    source: "synthetic",
    remoteInventory: "unknown",
    jobs: [
      {
        family: "guideline",
        version: 1,
        records: 2,
        inflight: 1,
        pending: 1,
        last_seen: 102,
      },
    ],
    runs: [
      { version: 1, records: 1, inflight: 0, last_seen: 100 },
      { version: 2, records: 1, inflight: 1, last_seen: 102 },
    ],
    manifests: [
      { version: 1, records: 1, ready: 1, last_seen: 101 },
      { version: 2, records: 1, ready: 1, last_seen: 102 },
    ],
  });
});
