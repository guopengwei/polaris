import type { getWorkerDb } from "@workers/shared/database";
import { and, eq } from "drizzle-orm";
import { patientResolutionCommands } from "~/lib/database/schema";
import type { DateFallback } from "~/lib/documents/structured-extraction";
import { patientDecisionSchema } from "~/lib/patient-actions";

/** A date-only decision is scoped to its accepted recovery job, never OCR input. */
export async function resolveConfirmedClinicalDate(
  db: ReturnType<typeof getWorkerDb>,
  message: { jobId: string; documentId: string; patientId: string },
): Promise<DateFallback | null> {
  if (!message.jobId.startsWith("document-recovery:")) return null;
  const command = await db.query.patientResolutionCommands.findFirst({
    where: and(
      eq(
        patientResolutionCommands.id,
        message.jobId.slice("document-recovery:".length),
      ),
      eq(patientResolutionCommands.patientId, message.patientId),
      eq(patientResolutionCommands.issueId, `document:${message.documentId}`),
      eq(patientResolutionCommands.commandKind, "resolve"),
    ),
  });
  if (!command) return null;
  const decision = patientDecisionSchema.safeParse(
    JSON.parse(command.decision),
  );
  return decision.success && decision.data.type === "document_date"
    ? { value: decision.data.date, source: "manual" }
    : null;
}
