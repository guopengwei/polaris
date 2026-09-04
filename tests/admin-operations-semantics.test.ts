import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("admin operations semantics", () => {
  it("uses dedicated labels, unavailable values, freshness, and read-only destinations", () => {
    const route = readFileSync("app/routes/admin/operations.tsx", "utf8");
    const service = readFileSync(
      "app/lib/services/admin-operations-health.server.ts",
      "utf8",
    );

    for (const label of [
      "activeJobs",
      "pendingDispatches",
      "failedJobs",
      "pendingEmails",
      "deadLetters",
      "activeRuns",
      "releaseState",
    ]) {
      expect(route).toContain(`operations.${label}`);
    }
    expect(route).toContain("operations.unavailable");
    expect(route).toContain("health.refreshedAt");
    expect(route).toContain('"/admin/audit-log"');
    expect(route).toContain('"/admin/research"');
    expect(route).toContain("health.releases.previousReleaseSetId");
    expect(service).toContain("Promise.allSettled");
    expect(service).toContain(
      "previousReleaseSetId: activation?.previousReleaseSetId ?? null",
    );
    expect(service).toContain("status =\n    failedJobs === null");
  });
});
