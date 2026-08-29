import { getRuntimeEnv } from "@workers/shared/bindings";
import { count, eq, inArray } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  emailNotifications,
  integrationDeadLetters,
  llmJobs,
  runAllRuns,
} from "~/lib/database/schema";

export async function getAdminOperationsHealth() {
  const [activeJobs, failedJobs, pendingEmails, deadLetters, activeRuns] =
    await Promise.all([
      db
        .select({ value: count() })
        .from(llmJobs)
        .where(inArray(llmJobs.status, ["queued", "processing"])),
      db
        .select({ value: count() })
        .from(llmJobs)
        .where(eq(llmJobs.status, "failed")),
      db
        .select({ value: count() })
        .from(emailNotifications)
        .where(eq(emailNotifications.status, "pending")),
      db
        .select({ value: count() })
        .from(integrationDeadLetters)
        .where(eq(integrationDeadLetters.status, "pending")),
      db
        .select({ value: count() })
        .from(runAllRuns)
        .where(
          inArray(runAllRuns.status, [
            "planning",
            "waiting_for_recommendation",
            "dispatching",
            "processing",
          ]),
        ),
    ]);
  const env = getRuntimeEnv();
  return {
    activeJobs: Number(activeJobs[0]?.value ?? 0),
    failedJobs: Number(failedJobs[0]?.value ?? 0),
    pendingEmails: Number(pendingEmails[0]?.value ?? 0),
    deadLetters: Number(deadLetters[0]?.value ?? 0),
    activeRuns: Number(activeRuns[0]?.value ?? 0),
    releases: {
      caregiverManage: env.CAREGIVER_MANAGE_CAPABILITIES_V1 === "true",
      professionalWorkflows:
        env.PROFESSIONAL_GRANTED_PATIENT_WORKFLOWS === "true",
    },
  };
}
