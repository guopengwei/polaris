import { cleanupAbandonedUploads } from "@workers/shared/upload-intents";
import { cleanupExpiredLlmCache } from "./llm-cache-expiration";
import { runProfessionalArtifactAudit } from "./professional-artifact-audit";
/**
 * Cleanup Worker
 * Scheduled job to clean up expired data and maintain database hygiene
 */

import { createAlertDispatcher } from "@workers/shared/alerts";
import type { Env } from "@workers/shared/bindings";
import { getBindingRegistry } from "@workers/shared/bindings";
import {
  cleanupOrphanedReviewArtifacts,
  cleanupOrphanedTrialMatchCheckpointArtifacts,
} from "@workers/shared/publication-cleanup";
import { and, eq, isNull, lt } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { drizzle } from "drizzle-orm/d1";
import { createLogger } from "~/lib/observability/logger";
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
import {
  listDueArtifactDeletionJobIds,
  processArtifactDeletionJob,
} from "../../app/lib/services/artifact-deletion.server";

const cleanupLogger = createLogger("cleanup-worker");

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
    const alerts = createAlertDispatcher(env, cleanupLogger, "cleanup-worker");

    try {
      // Run cleanup tasks
      const results = await Promise.all([
        runProfessionalArtifactAudit(env),
        cleanupExpiredLlmCache(db, new Date()),
        cleanupExpiredInvitations(db),
        cleanupAbandonedUploads(env.DB, bindings.r2),
        cleanupStaleAttentionEvents(db),
        cleanupOrphanTrialCandidateAssessmentPackages(
          db,
          bindings.r2,
          new Date(),
        ),
        cleanupIncompleteTrialCriterionReviewBatches(db, new Date()),
        cleanupPendingArtifactDeletions(
          db,
          bindings.r2,
          new Date(),
          (error, jobId) =>
            alerts.notify({
              worker: "cleanup-worker",
              severity: "critical",
              kind: "artifact_deletion_failed",
              message: "A durable artifact deletion retry failed.",
              context: { jobId, error: error.message },
            }),
        ),
        cleanupOrphanedTrialMatchCheckpointArtifacts({
          db: env.DB,
          r2: bindings.r2,
          kv: bindings.kv,
        }),
        cleanupOrphanedReviewArtifacts({
          db: env.DB,
          r2: bindings.r2,
          kv: bindings.kv,
        }),
      ]);

      const [
        professionalArtifactAudit,
        expiredLlmCache,
        expiredInvitations,
        abandonedUploads,
        clearedAttentionEvents,
        assessmentOrphans,
        incompleteCriterionReviews,
        artifactDeletions,
        orphanedTrialMatchCheckpoints,
        orphanedReviews,
      ] = results;

      cleanupLogger.info("Cleanup job completed", {
        professionalArtifactAudit,
        expiredLlmCache,
        expiredInvitations,
        abandonedUploads,
        clearedAttentionEvents,
        assessmentOrphans,
        incompleteCriterionReviews,
        artifactDeletions,
        orphanedTrialMatchCheckpoints,
        orphanedReviews,
      });
    } catch (error) {
      cleanupLogger.error("Cleanup job failed", undefined, error);
      throw error;
    }
  },
};

export async function cleanupPendingArtifactDeletions(
  db: DrizzleD1Database<typeof databaseSchema>,
  r2: Pick<R2Bucket, "delete" | "list">,
  now = new Date(),
  notify?: (error: Error, jobId: string) => Promise<void> | void,
): Promise<{ processed: number; pending: number }> {
  const jobIds = await listDueArtifactDeletionJobIds(db, now);
  let pending = 0;
  for (const jobId of jobIds) {
    const result = await processArtifactDeletionJob({
      db,
      r2,
      jobId,
      now,
      notify,
    });
    if (result === "pending") pending += 1;
  }
  return { processed: jobIds.length, pending };
}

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
    )
    .orderBy(
      trialCriterionReviewEvents.createdAt,
      trialCriterionReviewEvents.id,
    )
    .limit(25);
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
    )
    .orderBy(
      trialCandidateAssessmentPackages.createdAt,
      trialCandidateAssessmentPackages.id,
    )
    .limit(8);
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
    for (let i = 0; i < keys.length; i += 500) {
      const chunk = keys.slice(i, i + 500);
      await artifacts.delete(chunk);
      objectsDeleted += chunk.length;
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
