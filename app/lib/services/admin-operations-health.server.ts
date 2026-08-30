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
  const results = await Promise.allSettled([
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
  const values = results.map((result) =>
    result.status === "fulfilled" ? Number(result.value[0]?.value ?? 0) : null,
  );
  const activeJobs = values[0] ?? null;
  const failedJobs = values[1] ?? null;
  const pendingEmails = values[2] ?? null;
  const deadLetters = values[3] ?? null;
  const activeRuns = values[4] ?? null;
  const env = getRuntimeEnv();
  const availableValues = values.filter(
    (value): value is number => value !== null,
  );
  const status =
    failedJobs === null || deadLetters === null
      ? "unavailable"
      : failedJobs > 0 || deadLetters > 0
        ? "critical"
        : availableValues.some((value) => value > 0)
          ? "warning"
          : "healthy";
  return {
    activeJobs: activeJobs ?? null,
    failedJobs: failedJobs ?? null,
    pendingEmails: pendingEmails ?? null,
    deadLetters: deadLetters ?? null,
    activeRuns: activeRuns ?? null,
    status,
    refreshedAt: new Date().toISOString(),
    releases: {
      caregiverManage: env.CAREGIVER_MANAGE_CAPABILITIES_V1 === "true",
      professionalWorkflows:
        env.PROFESSIONAL_GRANTED_PATIENT_WORKFLOWS === "true",
    },
  };
}
