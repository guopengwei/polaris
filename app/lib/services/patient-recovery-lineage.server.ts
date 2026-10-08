import { and, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  caseRefreshes,
  caseRefreshItems,
  patientResolutionCommands,
} from "~/lib/database/schema";

/** Immutable recovery receipts retain one allowance across linked snapshots. */
export async function getPatientRecoveryRootIssue(
  patientId: string,
  issueId: string,
) {
  if (!issueId.startsWith("failure:")) return issueId;
  const item = await db.query.caseRefreshItems.findFirst({
    where: eq(caseRefreshItems.id, issueId.slice(8)),
  });
  const refresh = item
    ? await db.query.caseRefreshes.findFirst({
        where: and(
          eq(caseRefreshes.id, item.refreshId),
          eq(caseRefreshes.patientId, patientId),
        ),
      })
    : undefined;
  const commandId = refresh?.idempotencyKey.match(
    /:patient-recovery:([^:]+)$/u,
  )?.[1];
  const command = commandId
    ? await db.query.patientResolutionCommands.findFirst({
        where: and(
          eq(patientResolutionCommands.id, commandId),
          eq(patientResolutionCommands.patientId, patientId),
          eq(patientResolutionCommands.commandKind, "retry"),
        ),
      })
    : undefined;
  if (!command) return issueId;
  const evidence = JSON.parse(command.evidenceReferences) as {
    recoveryRootIssueId?: string;
  };
  return evidence.recoveryRootIssueId ?? command.issueId;
}
