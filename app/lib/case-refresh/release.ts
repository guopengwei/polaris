import { eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import type * as schema from "~/lib/database/schema";
import { releaseActivations, releaseSets } from "~/lib/database/schema";

type Database = DrizzleD1Database<typeof schema>;

export const REQUIRED_RELEASE_WORKERS = [
  "polaris-ai",
  "polaris-analytics",
  "polaris-app",
  "polaris-campaign-exports",
  "polaris-case-refresh",
  "polaris-cleanup",
  "polaris-cohort-matcher",
  "polaris-deep-search",
  "polaris-doc",
  "polaris-gemini-proxy",
  "polaris-guideline",
  "polaris-molecular-tumor-board",
  "polaris-notifications",
  "polaris-payments",
  "polaris-payouts",
  "polaris-pdf",
  "polaris-pro-reports",
  "polaris-second-opinion",
  "polaris-trial-matcher",
] as const;

/** The activation pointer is canonical; status is a rollout compatibility read. */
export async function getActiveReleaseSet(db: Database) {
  const activation = await db.query.releaseActivations.findFirst({
    where: eq(releaseActivations.id, "global"),
  });
  if (activation) {
    const release = await db.query.releaseSets.findFirst({
      where: eq(releaseSets.id, activation.activeReleaseSetId),
    });
    return release?.runtimeMode === "case_refresh"
      ? { activation, release }
      : null;
  }
  const release = await db.query.releaseSets.findFirst({
    where: eq(releaseSets.status, "active"),
  });
  return release?.runtimeMode === "case_refresh"
    ? { activation: null, release }
    : null;
}
