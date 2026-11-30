import { and, asc, eq, gt } from "drizzle-orm";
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

export async function getNextPatientRetryTime(
  patientId: string,
  issueId: string,
  now = new Date(),
  providerRetryAt?: Date | null,
) {
  const commands = await db
    .select()
    .from(patientResolutionCommands)
    .where(
      and(
        eq(patientResolutionCommands.patientId, patientId),
        eq(patientResolutionCommands.commandKind, "retry"),
        gt(
          patientResolutionCommands.createdAt,
          new Date(now.getTime() - 86_400_000),
        ),
      ),
    )
    .orderBy(asc(patientResolutionCommands.createdAt));
  const rootIssueId = await getPatientRecoveryRootIssue(patientId, issueId);
  const same = commands.filter((command) => {
    const evidence = JSON.parse(command.evidenceReferences) as {
      recoveryRootIssueId?: string;
    };
    return (evidence.recoveryRootIssueId ?? command.issueId) === rootIssueId;
  });
  const times = [now.getTime(), providerRetryAt?.getTime() ?? 0];
  const last = same.at(-1);
  if (last) times.push(last.createdAt.getTime() + 300_000);
  if (same.length >= 3)
    times.push((same.at(-3)?.createdAt.getTime() ?? 0) + 86_400_000);
  if (commands.length >= 10)
    times.push((commands.at(-10)?.createdAt.getTime() ?? 0) + 86_400_000);
  return new Date(Math.max(...times));
}
