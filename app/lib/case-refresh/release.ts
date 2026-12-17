import { and, eq, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import type * as schema from "~/lib/database/schema";
import {
  releaseActivations,
  releaseSetEvents,
  releaseSets,
} from "~/lib/database/schema";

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
  const [active] = await db
    .select({
      activation: releaseActivations,
      release: releaseSets,
      scope: releaseSetEvents.activationScope,
    })
    .from(releaseActivations)
    .innerJoin(
      releaseSets,
      eq(releaseSets.id, releaseActivations.activeReleaseSetId),
    )
    .leftJoin(
      releaseSetEvents,
      and(
        eq(releaseSetEvents.releaseSetId, releaseSets.id),
        eq(releaseSetEvents.revision, releaseActivations.revision),
      ),
    )
    .where(eq(releaseActivations.id, "global"))
    .limit(1);
  if (active) {
    return active.release.runtimeMode === "case_refresh"
      ? { ...active, scope: active.scope ?? ("refresh_existing" as const) }
      : null;
  }
  const release = await db.query.releaseSets.findFirst({
    where: eq(releaseSets.status, "active"),
  });
  return release?.runtimeMode === "case_refresh"
    ? { activation: null, release, scope: "refresh_existing" as const }
    : null;
}

/** Future-only activations intentionally leave already-admitted work eligible. */
export async function hasSupersedingBroadActivation(
  db: Database,
  revision: number,
) {
  const [event] = await db
    .select({ revision: releaseSetEvents.revision })
    .from(releaseSetEvents)
    .where(
      and(
        eq(releaseSetEvents.activationScope, "refresh_existing"),
        sql`${releaseSetEvents.revision} > ${revision}`,
      ),
    )
    .limit(1);
  return Boolean(event);
}

/** Release IDs that may still publish or display a selected result for its original snapshot. */
export function selectedResultReleaseIds(db: Database) {
  return db
    .select({ id: releaseSets.id })
    .from(releaseSets)
    .where(
      and(
        eq(releaseSets.runtimeMode, "case_refresh"),
        or(
          eq(releaseSets.retainsExistingResults, true),
          sql`${releaseSets.id} = COALESCE(
        (SELECT active_release_set_id FROM release_activations WHERE id = 'global'),
        (SELECT id FROM release_sets WHERE status = 'active')
      )`,
        ),
      ),
    );
}
