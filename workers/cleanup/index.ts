/**
 * Cleanup Worker
 * Scheduled job to clean up expired data and maintain database hygiene
 */

import type { Env } from "@workers/shared/bindings";
import { getBindingRegistry } from "@workers/shared/bindings";
import { and, eq, isNull, lt } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { drizzle } from "drizzle-orm/d1";
import { ATTENTION_EVENT_AUTO_CLEAR_DAYS } from "../../app/lib/constants/support-workspace";
import * as databaseSchema from "../../app/lib/database/schema";
import {
  patientAttentionEvents,
  patientCaregivers,
  trialCandidateAssessmentCandidateIndex,
  trialCandidateAssessmentPackages,
  trialCandidateAssessments,
  trialCriterionReviewBatchPublications,
  trialCriterionReviewEvents,
} from "../../app/lib/database/schema";

export default {
  /**
   * Scheduled cron handler
   * Runs daily at 2 AM UTC
   */
  async scheduled(
    _event: ScheduledEvent,
    env: Env,
    _ctx: ExecutionContext,
  ): Promise<void> {
    const bindings = getBindingRegistry(env);
    const db = drizzle(bindings.db, { schema: databaseSchema });

    try {
      // Run cleanup tasks
      const results = await Promise.all([
        cleanupExpiredInvitations(db),
        cleanupStaleAttentionEvents(db),
        cleanupOrphanTrialCandidateAssessmentPackages(
          db,
          bindings.r2,
          new Date(),
        ),
        cleanupIncompleteTrialCriterionReviewBatches(db, new Date()),
      ]);

      const [
        expiredInvitations,
        clearedAttentionEvents,
        assessmentOrphans,
        incompleteCriterionReviews,
      ] = results;

      // Log cleanup results
      console.log(
        JSON.stringify({
          level: "info",
          message: "Cleanup job completed",
          timestamp: new Date().toISOString(),
          context: {
            expiredInvitations,
            clearedAttentionEvents,
            assessmentOrphans,
            incompleteCriterionReviews,
          },
        }),
      );
    } catch (error) {
      // Log error
      console.error(
        JSON.stringify({
          level: "error",
          message: "Cleanup job failed",
          timestamp: new Date().toISOString(),
          error:
            error instanceof Error
              ? {
                  name: error.name,
                  message: error.message,
                  stack: error.stack,
                }
              : { message: String(error) },
        }),
      );
      throw error;
    }
  },
};

/**
 * Clean up expired caregiver invitations
 * Changes status from 'pending' to 'revoked' for invitations past expiry
 */
async function cleanupExpiredInvitations(
  db: ReturnType<typeof drizzle>,
): Promise<number> {
  const now = new Date();

  const result = await db
    .update(patientCaregivers)
    .set({
      status: "revoked",
      revokedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(patientCaregivers.status, "pending"),
        lt(patientCaregivers.invitationExpiresAt, now),
      ),
    )
    .returning({ id: patientCaregivers.id });

  return result.length;
}

export async function cleanupIncompleteTrialCriterionReviewBatches(
  db: DrizzleD1Database<typeof databaseSchema>,
  now = new Date(),
): Promise<number> {
  const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const incomplete = await db
    .select({ id: trialCriterionReviewEvents.id })
    .from(trialCriterionReviewEvents)
    .leftJoin(
      trialCriterionReviewBatchPublications,
      eq(
        trialCriterionReviewBatchPublications.id,
        trialCriterionReviewEvents.batchId,
      ),
    )
    .where(
      and(
        lt(trialCriterionReviewEvents.createdAt, cutoff),
        isNull(trialCriterionReviewBatchPublications.id),
      ),
    );
  for (const event of incomplete) {
    await db
      .delete(trialCriterionReviewEvents)
      .where(eq(trialCriterionReviewEvents.id, event.id));
  }
  return incomplete.length;
}

export async function cleanupOrphanTrialCandidateAssessmentPackages(
  db: DrizzleD1Database<typeof databaseSchema>,
  artifacts: Pick<R2Bucket, "delete">,
  now = new Date(),
): Promise<{ packagesDeleted: number; objectsDeleted: number }> {
  const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const orphanPackages = await db
    .select({
      id: trialCandidateAssessmentPackages.id,
      packageArtifactKey: trialCandidateAssessmentPackages.packageArtifactKey,
    })
    .from(trialCandidateAssessmentPackages)
    .leftJoin(
      trialCandidateAssessments,
      eq(
        trialCandidateAssessments.packageId,
        trialCandidateAssessmentPackages.id,
      ),
    )
    .where(
      and(
        lt(trialCandidateAssessmentPackages.createdAt, cutoff),
        isNull(trialCandidateAssessments.id),
      ),
    );
  let objectsDeleted = 0;
  for (const packageRow of orphanPackages) {
    const candidateRows = await db
      .select({
        artifactKey: trialCandidateAssessmentCandidateIndex.artifactKey,
      })
      .from(trialCandidateAssessmentCandidateIndex)
      .where(
        eq(trialCandidateAssessmentCandidateIndex.packageId, packageRow.id),
      );
    const keys = [
      packageRow.packageArtifactKey,
      ...candidateRows.map((row) => row.artifactKey),
    ];
    for (const key of keys) {
      await artifacts.delete(key);
      objectsDeleted += 1;
    }
    await db
      .delete(trialCandidateAssessmentPackages)
      .where(eq(trialCandidateAssessmentPackages.id, packageRow.id));
  }
  return { packagesDeleted: orphanPackages.length, objectsDeleted };
}

/**
 * Clear old attention events that have been open for too long
 * Auto-clears events after ATTENTION_EVENT_AUTO_CLEAR_DAYS
 */
async function cleanupStaleAttentionEvents(
  db: ReturnType<typeof drizzle>,
): Promise<number> {
  const now = new Date();
  const cutoffDate = new Date(
    now.getTime() - ATTENTION_EVENT_AUTO_CLEAR_DAYS * 24 * 60 * 60 * 1000,
  );

  const result = await db
    .update(patientAttentionEvents)
    .set({
      status: "cleared",
      clearedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(patientAttentionEvents.status, "open"),
        lt(patientAttentionEvents.detectedAt, cutoffDate),
      ),
    )
    .returning({ id: patientAttentionEvents.id });

  return result.length;
}
