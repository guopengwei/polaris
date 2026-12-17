import { requireSnapshotLineage } from "@workers/shared/analysis-lineage";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { createNewLlmJob } from "@workers/shared/llm-jobs/runtime";
import { createDeepSearchQueueMessage } from "@workers/shared/queues";
import { and, eq } from "drizzle-orm";
import { getRequestedAnalysisReportVersions } from "~/lib/analysis-report/versioning";
import {
  clampDeepSearchRounds,
  DEEP_SEARCH_FINAL_REPORT_MODEL,
} from "~/lib/constants/deep-search";
import { db } from "~/lib/database/db.server";
import {
  analysisArtifactProvenance,
  clinicalReviewTasks,
  deepSearchReports,
  jobPaymentRecords,
  patientContextSnapshots,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { deepSearchPermitted, searchTopic } from "./deep-search-scope.server";
import { buildDeepSearchContext } from "./deep-search-worker.server";
import type { ResolutionCommand } from "./patient-action-commands.server";

/** Regenerate only the historical query and round count already authorized. */
export async function regenerateHistoricalDeepSearch(
  command: ResolutionCommand,
  snapshotId: string,
) {
  const env = getRuntimeEnv();
  if (!deepSearchPermitted(env)) throw new Error("historical_search_disabled");
  if (!env.DEEP_SEARCH_QUEUE) throw new Error("deep_search_queue_unavailable");
  const evidence = JSON.parse(command.evidenceReferences) as {
    taskId?: string;
  };
  const task = evidence.taskId
    ? await db.query.clinicalReviewTasks.findFirst({
        where: and(
          eq(clinicalReviewTasks.id, evidence.taskId),
          eq(clinicalReviewTasks.patientId, command.patientId),
          eq(clinicalReviewTasks.kind, "migration_ambiguity"),
        ),
      })
    : undefined;
  const provenance = task
    ? await db.query.analysisArtifactProvenance.findFirst({
        where: and(
          eq(analysisArtifactProvenance.id, task.inputFingerprint),
          eq(analysisArtifactProvenance.patientId, command.patientId),
          eq(analysisArtifactProvenance.reportFamily, "deep_search"),
        ),
      })
    : undefined;
  const source = provenance
    ? await db.query.deepSearchReports.findFirst({
        where: and(
          eq(deepSearchReports.id, provenance.artifactId),
          eq(deepSearchReports.patientId, command.patientId),
        ),
      })
    : undefined;
  const snapshot = await db.query.patientContextSnapshots.findFirst({
    where: and(
      eq(patientContextSnapshots.id, snapshotId),
      eq(patientContextSnapshots.patientId, command.patientId),
    ),
  });
  if (!source || !snapshot?.summary)
    throw new Error("historical_search_source_unavailable");
  const analysisLineage = requireSnapshotLineage(command.patientId, snapshot);
  if (
    !searchTopic({
      userQuery: source.userQuery,
      patientContext: snapshot.summary,
    })
  )
    throw new Error("historical_search_topic_unavailable");
  let language = DEFAULT_LANGUAGE;
  try {
    const metadata = JSON.parse(source.metadata ?? "{}");
    if (isLanguageCode(metadata.language)) language = metadata.language;
  } catch {
    /* Legacy language remains the configured default. */
  }
  const context = await buildDeepSearchContext(command.patientId, {
    snapshot,
    uiLanguage: language,
  });
  const versions = getRequestedAnalysisReportVersions(env, "deep_search");
  const totalRounds = clampDeepSearchRounds(source.totalRounds);
  const now = new Date();
  // The immutable command is also the new report ID and canonical request key.
  // Replaying any phase reuses the report, execution and zero-credit payment.
  await db
    .insert(jobPaymentRecords)
    .values({
      id: `resolution:${command.id}:payment`,
      userId: command.patientId,
      jobId: command.id,
      serviceType: "deep_search",
      paymentStatus: "free_upgrade",
      creditsCharged: 0,
      metadata: JSON.stringify({
        resolutionCommandId: command.id,
        sourceReportId: source.id,
      }),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
  await db
    .insert(deepSearchReports)
    .values({
      id: command.id,
      patientId: command.patientId,
      patientSnapshotId: snapshot.id,
      userQuery: source.userQuery,
      totalRounds,
      status: "queued",
      model: DEEP_SEARCH_FINAL_REPORT_MODEL,
      biomarkerContext: context.biomarkerContext,
      ...versions,
      generationKey: `patient-resolution:${command.id}`,
      metadata: JSON.stringify({
        requestedBy: command.actorId,
        language,
        resolutionCommandId: command.id,
        sourceReportId: source.id,
      }),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
  const payload = createDeepSearchQueueMessage({
    reportId: command.id,
    patientId: command.patientId,
    userQuery: source.userQuery,
    totalRounds,
    snapshotId: snapshot.id,
    contextSummary: snapshot.summary,
    biomarkerContext: context.biomarkerContext,
    language,
    ...versions,
    metadata: { resolutionCommandId: command.id, sourceReportId: source.id },
  });
  await createNewLlmJob(db, {
    id: command.id,
    worker: "deep-search",
    jobType: "deep-search",
    patientId: command.patientId,
    requestedBy: command.actorId,
    priority: "interactive",
    ...versions,
    requestKey: command.id,
    idempotencyKey: `patient-resolution:${command.id}`,
    payload: { ...payload, analysisLineage },
    availableAt: now,
    queuedAt: now,
    legacyTable: "deep_search_reports",
    legacyJobId: command.id,
  });
  await dispatchLlmJob(db, env.DEEP_SEARCH_QUEUE, {
    jobId: command.id,
    worker: "deep-search",
  });
  return command.id;
}
