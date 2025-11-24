/**
 * Cleanup Worker
 * Scheduled job to clean up expired data and maintain database hygiene
 */

import type { Env } from "@workers/shared/bindings";
import { getBindingRegistry } from "@workers/shared/bindings";
import { and, eq, lt } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { ATTENTION_EVENT_AUTO_CLEAR_DAYS } from "../../app/lib/constants/support-workspace";
import {
  patientAttentionEvents,
  patientCaregivers,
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
    const db = drizzle(bindings.db);

    try {
      // Run cleanup tasks
      const results = await Promise.all([
        cleanupExpiredInvitations(db),
        cleanupStaleAttentionEvents(db),
      ]);

      const [expiredInvitations, clearedAttentionEvents] = results;

      // Log cleanup results
      console.log(
        JSON.stringify({
          level: "info",
          message: "Cleanup job completed",
          timestamp: new Date().toISOString(),
          context: {
            expiredInvitations,
            clearedAttentionEvents,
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
