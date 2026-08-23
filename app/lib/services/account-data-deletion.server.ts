import { type Env, getR2Binding } from "@workers/shared/bindings";
import { eq, or } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  dataExports,
  documentAttachments,
  documentInsights,
  documentRecoveryPages,
  documents,
  documentUploadAttempts,
  messageAttachments,
  messages,
  messageThreads,
  taskAttachments,
  trialCandidateAssessmentCandidateIndex,
  trialCandidateAssessmentPackages,
  user,
} from "~/lib/database/schema";

const R2_DELETE_CONCURRENCY = 20;

export class AccountArtifactDeletionError extends Error {
  constructor() {
    super("account-artifact-deletion-failed");
    this.name = "AccountArtifactDeletionError";
  }
}

function managedAvatarKey(image: string | null): string | null {
  if (!image || !image.startsWith("user-avatar/")) return null;
  const key = image.split("?", 1)[0]?.trim() ?? "";
  return key || null;
}

export async function deleteAccountR2Artifacts({
  accountId,
  env,
  database = db,
}: {
  accountId: string;
  env?: Env;
  database?: typeof db;
}): Promise<{ deletedObjectCount: number }> {
  const [
    accountRows,
    documentRows,
    uploadAttemptRows,
    insightRows,
    recoveryRows,
    documentAttachmentRows,
    taskAttachmentRows,
    messageAttachmentRows,
    exportRows,
    assessmentPackageRows,
    assessmentCandidateRows,
  ] = await Promise.all([
    database
      .select({ image: user.image })
      .from(user)
      .where(eq(user.id, accountId)),
    database
      .select({ storageKey: documents.storageKey })
      .from(documents)
      .where(eq(documents.patientId, accountId)),
    database
      .select({ storageKey: documentUploadAttempts.storageKey })
      .from(documentUploadAttempts)
      .where(eq(documentUploadAttempts.patientId, accountId)),
    database
      .select({
        extractedTextStorageKey: documentInsights.extractedTextStorageKey,
        markdownStorageKey: documentInsights.markdownStorageKey,
      })
      .from(documentInsights)
      .where(eq(documentInsights.patientId, accountId)),
    database
      .select({ storageKey: documentRecoveryPages.storageKey })
      .from(documentRecoveryPages)
      .where(eq(documentRecoveryPages.patientId, accountId)),
    database
      .select({ storageKey: documentAttachments.storageKey })
      .from(documentAttachments)
      .where(eq(documentAttachments.patientId, accountId)),
    database
      .select({ storageKey: taskAttachments.storageKey })
      .from(taskAttachments)
      .where(eq(taskAttachments.patientId, accountId)),
    database
      .select({ storageKey: messageAttachments.storageKey })
      .from(messageAttachments)
      .innerJoin(messages, eq(messageAttachments.messageId, messages.id))
      .innerJoin(messageThreads, eq(messages.threadId, messageThreads.id))
      .where(
        or(
          eq(messages.senderId, accountId),
          eq(messageThreads.patientId, accountId),
          eq(messageThreads.caregiverId, accountId),
        ),
      ),
    database
      .select({ storageKey: dataExports.storageKey })
      .from(dataExports)
      .where(eq(dataExports.patientId, accountId)),
    database
      .select({
        storageKey: trialCandidateAssessmentPackages.packageArtifactKey,
      })
      .from(trialCandidateAssessmentPackages)
      .where(eq(trialCandidateAssessmentPackages.patientId, accountId)),
    database
      .select({
        storageKey: trialCandidateAssessmentCandidateIndex.artifactKey,
      })
      .from(trialCandidateAssessmentCandidateIndex)
      .where(eq(trialCandidateAssessmentCandidateIndex.patientId, accountId)),
  ]);

  const keys = new Set<string>();
  const add = (value: string | null | undefined) => {
    const key = value?.trim();
    if (key) keys.add(key);
  };

  add(managedAvatarKey(accountRows[0]?.image ?? null));
  for (const row of documentRows) add(row.storageKey);
  for (const row of uploadAttemptRows) add(row.storageKey);
  for (const row of insightRows) {
    add(row.extractedTextStorageKey);
    add(row.markdownStorageKey);
  }
  for (const row of recoveryRows) add(row.storageKey);
  for (const row of documentAttachmentRows) add(row.storageKey);
  for (const row of taskAttachmentRows) add(row.storageKey);
  for (const row of messageAttachmentRows) add(row.storageKey);
  for (const row of exportRows) add(row.storageKey);
  for (const row of assessmentPackageRows) add(row.storageKey);
  for (const row of assessmentCandidateRows) add(row.storageKey);

  const r2 = getR2Binding(env);
  const pendingKeys = [...keys];
  for (
    let offset = 0;
    offset < pendingKeys.length;
    offset += R2_DELETE_CONCURRENCY
  ) {
    const batch = pendingKeys.slice(offset, offset + R2_DELETE_CONCURRENCY);
    const results = await Promise.allSettled(
      batch.map((key) => r2.delete(key)),
    );
    if (results.some((result) => result.status === "rejected")) {
      throw new AccountArtifactDeletionError();
    }
  }

  return { deletedObjectCount: keys.size };
}
