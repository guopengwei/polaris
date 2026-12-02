import { and, eq, inArray } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  documentAuditEntries,
  documentProcessingJobs,
  documents,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import type { LanguageCode } from "~/lib/i18n/types";

import {
  DocumentActionError,
  dispatchDocumentRetry,
  getDocumentOrThrow,
  prepareDocumentRetry,
  type RetryOptions,
} from "./document-retry-dispatch.server";
import { getPatientActionDetails } from "./patient-action-queries.server";
import { retryPatientAction } from "./patient-action-recovery.server";

export {
  DocumentActionError,
  type DocumentQueueEnv,
} from "./document-retry-dispatch.server";

type DocumentPriority = (typeof documents.$inferSelect)["priority"];
export async function updateDocumentPriority(
  patientId: string,
  documentId: string,
  priority: DocumentPriority,
  actorId: string,
  uiLanguage: LanguageCode = DEFAULT_LANGUAGE,
) {
  const uiCopy = getMergedDictionary(uiLanguage);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;
  const priorityLabel =
    uiCopy.common.priorities[
      priority as keyof typeof uiCopy.common.priorities
    ] ?? priority;
  const now = new Date();
  const document = await getDocumentOrThrow(
    patientId,
    documentId,
    messages.documentNotFound,
  );

  if (document.priority === priority) {
    throw new DocumentActionError(
      formatTranslation(messages.priorityAlreadySetTemplate, {
        priority: priorityLabel,
      }),
      400,
    );
  }

  const queuePriority = priority === "high" ? "high" : "standard";

  const persistenceStatements = [
    db
      .update(documents)
      .set({
        priority,
        updatedAt: now,
      })
      .where(
        and(eq(documents.id, documentId), eq(documents.patientId, patientId)),
      ),
    db
      .update(documentProcessingJobs)
      .set({
        priority: queuePriority,
        updatedAt: now,
      })
      .where(
        and(
          eq(documentProcessingJobs.documentId, documentId),
          eq(documentProcessingJobs.patientId, patientId),
          inArray(documentProcessingJobs.status, ["queued", "failed"]),
        ),
      ),
    db.insert(documentAuditEntries).values({
      id: crypto.randomUUID(),
      documentId,
      action: "priority_update",
      actorId,
      notes: formatTranslation(messages.priorityUpdatedTemplate, {
        priority: priorityLabel,
      }),
      createdAt: now,
    }),
  ] as const;
  for (const statement of persistenceStatements) await statement;
}

export async function enqueueDocumentRetry(options: RetryOptions) {
  const { patientId, documentId, actorId, recoveryJobId, languageOverride } =
    options;
  const prepared = await prepareDocumentRetry(options);
  const { document } = prepared;
  if (
    !recoveryJobId &&
    (document.status === "failed" || document.status === "manual_review")
  ) {
    const details = await getPatientActionDetails(
      patientId,
      actorId,
      `document:${documentId}`,
    );
    if (document.status === "manual_review" && !details.issue.canRetry)
      return dispatchDocumentRetry(options, prepared);
    await retryPatientAction({
      patientId,
      actorId,
      issueId: details.issue.id,
      expectedRevision: details.issue.revision,
      sourceFingerprint: details.issue.fingerprint,
      idempotencyKey: `document-recovery:${documentId}:${details.issue.revision}`,
      languageOverride,
    });
    return;
  }
  await dispatchDocumentRetry(options, prepared);
}
