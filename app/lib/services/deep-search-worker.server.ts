import { requireSnapshotLineage } from "@workers/shared/analysis-lineage";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { createNewLlmJob } from "@workers/shared/llm-jobs/runtime";
import { createDeepSearchQueueMessage } from "@workers/shared/queues";
import { and, asc, eq, sql } from "drizzle-orm";
import { parseAnalysisReportGroundingSidecar } from "~/lib/analysis-report/grounding-sidecar";
import { buildVersionedAnalysisKey } from "~/lib/analysis-report/prompt-contract";
import {
  type AnalysisReportCompatibility,
  getRequestedAnalysisReportVersions,
  resolveAnalysisReportCompatibility,
} from "~/lib/analysis-report/versioning";
import {
  clampDeepSearchRounds,
  DEEP_SEARCH_FINAL_REPORT_MODEL,
} from "~/lib/constants/deep-search";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  biomarkerResults,
  deepSearchCitations,
  deepSearchReports,
  deepSearchRounds,
  patientContextSnapshots,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import type { LanguageCode } from "~/lib/i18n/types";
import { acceptedLabSource } from "~/lib/services/patient-context-eligibility";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";
import { deepSearchPermitted, searchTopic } from "./deep-search-scope.server";
import {
  ensureLatestSnapshot,
  getSnapshotDataHash,
} from "./patient-context.server";
import {
  formatPatientDateDisplayText,
  isLowConfidenceUploadDate,
  normalizePatientDateConfidence,
  normalizePatientDateSource,
} from "./patient-dashboard/types";
import {
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
  updateJobPaymentRecord,
} from "./payment-gate.server";

type EnvWithDeepSearchWorker = Env & {
  ANALYSIS_REPORT_V2_DEEP_SEARCH?: string;
  DEEP_SEARCH_QUEUE?: Queue;
  DEEP_SEARCH_SERVICE?: Fetcher;
};

export type DeepSearchReportSummary = {
  id: string;
  userQuery: string;
  status: string;
  pdfKey: string | null;
  phase: "researching" | "finalizing" | null;
  totalRounds: number;
  currentRound: number;
  citationCount: number;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  promptVersion?: number;
  schemaVersion?: number;
  compatibility?: AnalysisReportCompatibility;
  upgradeEligible?: boolean;
  reportManifest?: Record<string, unknown> | null;
};

export type DeepSearchRoundDetails = {
  id: string;
  roundNumber: number;
  queryUsed: string;
  summary: string;
  keyFindings: Array<{
    statement: string;
    rationale?: string;
    rationaleCitationKeys?: string[];
    focus?: string;
    citationKeys: string[];
  }>;
  recommendations: Array<{
    action: string;
    citationKeys: string[];
  }>;
  sourceCount: number;
  completedAt: string | null;
  rawResponse: string | null;
};

export type DeepSearchCitationDetails = {
  id: string;
  citationKey: string;
  title: string;
  url: string | null;
  authors: string[];
  publicationDate: string | null;
  accessedAt: string | null;
};

export type DeepSearchReportView = {
  report: DeepSearchReportSummary & {
    biomarkerContext: string | null;
    patientSnapshotId: string | null;
    patientSnapshotDocumentCount: number | null;
    hasNewerPatientSnapshot: boolean;
    contextSummary: string | null;
    fullReport: string | null;
    metadata: Record<string, unknown> | null;
  };
  rounds: DeepSearchRoundDetails[];
  citations: DeepSearchCitationDetails[];
};

export type DeepSearchContext = {
  snapshotId: string | null;
  contextSummary: string;
  biomarkerContext: string;
};

export class DeepSearchTriggerError extends Error {
  constructor(
    public readonly code: "insufficient_data" | "start_failed",
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message);
    this.name = "DeepSearchTriggerError";
  }
}

export async function listDeepSearchReports(
  patientId: string,
  { limit = 25, reportId }: { limit?: number; reportId?: string } = {},
): Promise<DeepSearchReportSummary[]> {
  const rows = await db.query.deepSearchReports.findMany({
    where: and(
      eq(deepSearchReports.patientId, patientId),
      reportId === undefined ? undefined : eq(deepSearchReports.id, reportId),
    ),
    orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
    limit,
  });

  return rows.map((row) => {
    const metadata = safeJson(row.metadata);
    const phase =
      metadata?.phase === "researching" || metadata?.phase === "finalizing"
        ? metadata.phase
        : null;
    return {
      id: row.id,
      userQuery: row.userQuery,
      status: row.status,
      pdfKey: row.pdfKey ?? null,
      phase,
      totalRounds: row.totalRounds,
      currentRound: row.currentRound,
      citationCount: row.citationCount,
      startedAt: toIsoString(row.startedAt),
      completedAt: toIsoString(row.completedAt),
      createdAt: toIsoString(row.createdAt) ?? new Date().toISOString(),
      updatedAt: toIsoString(row.updatedAt) ?? new Date().toISOString(),
      ...resolveAnalysisReportCompatibility("deep_search", row),
      reportManifest: safeJson(row.reportManifest),
    };
  });
}

export async function getDeepSearchReport(
  patientId: string,
  reportId: string,
  uiLanguage?: LanguageCode,
): Promise<DeepSearchReportView | null> {
  const uiCopy = getMergedDictionary(uiLanguage ?? DEFAULT_LANGUAGE);
  const report = await db.query.deepSearchReports.findFirst({
    where: and(
      eq(deepSearchReports.id, reportId),
      eq(deepSearchReports.patientId, patientId),
    ),
  });

  if (!report) {
    return null;
  }

  const metadata = safeJson(report.metadata);
  const phase =
    metadata?.phase === "researching" || metadata?.phase === "finalizing"
      ? metadata.phase
      : null;

  const [roundRows, citationRows, snapshot, latestSnapshot] = await Promise.all(
    [
      db
        .select()
        .from(deepSearchRounds)
        .where(eq(deepSearchRounds.reportId, reportId))
        .orderBy(asc(deepSearchRounds.roundNumber)),
      db
        .select()
        .from(deepSearchCitations)
        .where(eq(deepSearchCitations.reportId, reportId))
        .orderBy(asc(deepSearchCitations.citationKey)),
      report.patientSnapshotId
        ? db.query.patientContextSnapshots.findFirst({
            where: and(
              eq(patientContextSnapshots.id, report.patientSnapshotId),
              eq(patientContextSnapshots.patientId, patientId),
            ),
          })
        : Promise.resolve(null),
      getLatestPatientSnapshot(db, patientId),
    ],
  );

  const snapshotGeneratedAt = toIsoString(snapshot?.generatedAt);
  const latestSnapshotGeneratedAt = toIsoString(latestSnapshot?.generatedAt);
  const snapshotDataHash = getSnapshotDataHash(snapshot?.metadata ?? null);
  const latestSnapshotDataHash = getSnapshotDataHash(
    latestSnapshot?.metadata ?? null,
  );
  const hasNewerPatientSnapshot =
    snapshotDataHash && latestSnapshotDataHash
      ? snapshotDataHash !== latestSnapshotDataHash
      : Boolean(
          snapshotGeneratedAt &&
            latestSnapshotGeneratedAt &&
            Date.parse(latestSnapshotGeneratedAt) >
              Date.parse(snapshotGeneratedAt),
        );

  return {
    report: {
      id: report.id,
      userQuery: report.userQuery,
      status: report.status,
      pdfKey: report.pdfKey ?? null,
      phase,
      totalRounds: report.totalRounds,
      currentRound: report.currentRound,
      citationCount: report.citationCount,
      startedAt: toIsoString(report.startedAt),
      completedAt: toIsoString(report.completedAt),
      createdAt: toIsoString(report.createdAt) ?? new Date().toISOString(),
      updatedAt: toIsoString(report.updatedAt) ?? new Date().toISOString(),
      biomarkerContext: report.biomarkerContext,
      patientSnapshotId: report.patientSnapshotId,
      patientSnapshotDocumentCount: snapshot?.documentCount ?? null,
      hasNewerPatientSnapshot,
      contextSummary: snapshot?.summary ?? null,
      fullReport: report.fullReport,
      metadata: toPublicDeepSearchMetadata(metadata),
      ...resolveAnalysisReportCompatibility("deep_search", report),
      reportManifest: safeJson(report.reportManifest),
    },
    rounds: roundRows.map((round) => {
      const artifacts = parseRoundArtifacts(round.searchResults);
      return {
        id: round.id,
        roundNumber: round.roundNumber,
        queryUsed: round.queryUsed,
        summary: round.findingsSummary ?? "",
        keyFindings: artifacts.keyFindings,
        recommendations: artifacts.recommendations,
        sourceCount: round.sourceCount,
        completedAt: toIsoString(round.completedAt),
        rawResponse: round.rawResponse ?? null,
      };
    }),
    citations: citationRows.map((citation) => ({
      id: citation.id,
      citationKey: citation.citationKey,
      title:
        citation.sourceTitle ?? uiCopy.common.tables.defaults.untitledSource,
      url: citation.sourceUrl,
      authors: parseAuthors(citation.authors),
      publicationDate: citation.publicationDate,
      accessedAt: toIsoString(citation.accessedAt),
    })),
  };
}

function toPublicDeepSearchMetadata(
  metadata: Record<string, unknown> | null,
): Record<string, unknown> | null {
  if (!metadata) return null;
  const publicMetadata: Record<string, unknown> = {};
  if (metadata.phase === "researching" || metadata.phase === "finalizing") {
    publicMetadata.phase = metadata.phase;
  }
  const grounding = parseAnalysisReportGroundingSidecar(metadata);
  if (grounding.groundingStatus) {
    publicMetadata.groundingStatus = grounding.groundingStatus;
    publicMetadata.sourceDirectory = grounding.sourceDirectory;
    publicMetadata.claimReferences = grounding.claimReferences;
  }
  const groundedFailureCodes = new Set([
    "provider_request_failed",
    "search_not_executed",
    "grounding_metadata_missing",
    "citation_mapping_failed",
    "grounded_output_invalid",
    "structured_transform_failed",
  ]);
  if (
    typeof metadata.failureCode === "string" &&
    groundedFailureCodes.has(metadata.failureCode)
  ) {
    publicMetadata.failureCode = metadata.failureCode;
    publicMetadata.error = "Research evidence could not be verified.";
  } else if (metadata.failureCode === "grounding_unavailable") {
    publicMetadata.failureCode = "grounding_unavailable";
    publicMetadata.error = "Research sources could not be verified.";
  } else if (metadata.failureCode === "search_failed") {
    publicMetadata.failureCode = "search_failed";
    publicMetadata.error = "Research could not be completed.";
  } else if (metadata.failureCode === "evidence_validation_failed") {
    publicMetadata.failureCode = "evidence_validation_failed";
    publicMetadata.error = "Research evidence could not be validated.";
  }
  return Object.keys(publicMetadata).length > 0 ? publicMetadata : null;
}

export type TriggerDeepSearchResult = {
  reportId: string;
  paymentRecordId: string | null;
};

type DeepSearchPaymentMode = "charge" | "reserved";

export async function triggerDeepSearch(
  env: EnvWithDeepSearchWorker,
  input: {
    patientId: string;
    requestedBy: string;
    userRole: string;
    userQuery: string;
    totalRounds?: number;
    context?: DeepSearchContext;
    language?: LanguageCode;
    paymentMode?: DeepSearchPaymentMode;
    generationDependencyKey?: string;
  },
): Promise<TriggerDeepSearchResult> {
  const resolvedLanguage: LanguageCode = isLanguageCode(input.language)
    ? input.language
    : DEFAULT_LANGUAGE;
  const uiCopy = getMergedDictionary(resolvedLanguage);
  if (!deepSearchPermitted(env))
    throw new DeepSearchTriggerError(
      "start_failed",
      uiCopy.dashboard.deepSearch.newSearch.toastError,
      503,
    );
  const queue = env.DEEP_SEARCH_QUEUE;
  if (!queue) {
    throw new Error("DEEP_SEARCH_QUEUE binding is not configured");
  }

  // Build or refresh snapshot before charging credits
  const snapshot = await ensureLatestSnapshot(db, input.patientId);
  const versions = getRequestedAnalysisReportVersions(env, "deep_search");
  if (!snapshot?.summary) {
    throw new DeepSearchTriggerError(
      "insufficient_data",
      uiCopy.dashboard.deepSearch.errors.insufficientData,
      400,
    );
  }

  if (
    !searchTopic({
      userQuery: input.userQuery,
      patientContext: snapshot.summary,
    })
  )
    throw new DeepSearchTriggerError(
      "start_failed",
      uiCopy.dashboard.deepSearch.newSearch.toastError,
      422,
    );
  const reportId = crypto.randomUUID();
  let paymentRecordId: string | null = null;
  let reportInserted = false;
  let enqueued = false;
  const context =
    input.context ??
    (await buildDeepSearchContext(input.patientId, {
      snapshot,
      uiLanguage: resolvedLanguage,
    }));
  const totalRounds = clampDeepSearchRounds(input.totalRounds);
  const now = new Date();
  const queryHash = await sha256Hex(input.userQuery.trim());
  let generationKey = buildVersionedAnalysisKey({
    engine: "deep_search",
    ...versions,
    inputHash: snapshot.inputHash,
    language: resolvedLanguage,
    audience: input.userRole === "patient" ? "patient" : "support",
    dependencyKey:
      "exact-citations-topic-v2:" +
      (input.generationDependencyKey ?? queryHash),
  });
  const paymentMode = input.paymentMode ?? "charge";

  const existing = await db.query.deepSearchReports.findFirst({
    where: eq(deepSearchReports.generationKey, generationKey),
  });
  if (existing && existing.status !== "failed") {
    return { reportId: existing.id, paymentRecordId: null };
  }
  if (existing?.status === "failed") {
    generationKey = `${generationKey}:retry-${reportId}`;
  }

  const analysisLineage = requireSnapshotLineage(input.patientId, snapshot);
  try {
    // Payment gate: Check and process payment only after confirming data exists
    if (paymentMode === "charge") {
      const paymentResult = await processJobPayment(
        input.requestedBy,
        input.userRole,
        reportId,
        "deep_search",
      );

      if (!paymentResult.canProceed) {
        throw new PaymentRequiredError(
          paymentResult.reason,
          paymentResult.creditBalance,
          paymentResult.freeTrialRemaining,
        );
      }
      paymentRecordId = paymentResult.paymentRecordId;
    }

    await db.insert(deepSearchReports).values({
      id: reportId,
      patientId: input.patientId,
      patientSnapshotId: snapshot.id ?? context.snapshotId,
      userQuery: input.userQuery,
      status: "queued",
      totalRounds,
      biomarkerContext: context.biomarkerContext,
      citationCount: 0,
      model: DEEP_SEARCH_FINAL_REPORT_MODEL,
      ...versions,
      generationKey,
      metadata: JSON.stringify({
        requestedBy: input.requestedBy,
        queuedAt: now.toISOString(),
        language: resolvedLanguage,
      }),
      createdAt: now,
      updatedAt: now,
    });
    reportInserted = true;

    const message = createDeepSearchQueueMessage({
      reportId,
      patientId: input.patientId,
      userQuery: input.userQuery,
      totalRounds,
      snapshotId: snapshot.id ?? context.snapshotId ?? undefined,
      contextSummary: snapshot.summary ?? context.contextSummary,
      biomarkerContext: context.biomarkerContext,
      language: resolvedLanguage,
      ...versions,
    });

    await createNewLlmJob(db, {
      id: reportId,
      worker: "deep-search",
      jobType: "deep-search",
      patientId: input.patientId,
      requestedBy: input.requestedBy,
      priority: "interactive",
      ...versions,
      idempotencyKey: generationKey,
      payload: { ...message, analysisLineage },
      availableAt: now,
      queuedAt: now,
      legacyTable: "deep_search_reports",
      legacyJobId: reportId,
    });
    await dispatchLlmJob(db, queue, { jobId: reportId, worker: "deep-search" });
    enqueued = true;

    // Update payment record with the actual job ID
    if (paymentMode === "charge" && paymentRecordId) {
      try {
        await updateJobPaymentRecord(paymentRecordId, {
          jobId: reportId,
        });
      } catch {
        // Best-effort only: the payment record already uses the reportId as the
        // jobId when processJobPayment receives a non-null jobId.
      }
    }

    return { reportId, paymentRecordId };
  } catch (error) {
    if (reportInserted && !enqueued) {
      const failureTime = new Date();
      await db
        .update(deepSearchReports)
        .set({
          status: "failed",
          completedAt: failureTime,
          updatedAt: failureTime,
          metadata: JSON.stringify({
            requestedBy: input.requestedBy,
            language: resolvedLanguage,
            failedAt: failureTime.toISOString(),
            reason: "enqueue_failed",
          }),
        })
        .where(
          and(
            eq(deepSearchReports.id, reportId),
            eq(deepSearchReports.patientId, input.patientId),
          ),
        );
    }
    if (paymentRecordId && !enqueued) {
      await refundPaymentRecord(paymentRecordId, "deep_search_error");
    }
    throw error;
  }
}

export async function buildDeepSearchContext(
  patientId: string,
  {
    biomarkerLimit = 6,
    snapshot,
    uiLanguage,
  }: {
    biomarkerLimit?: number;
    snapshot?: typeof patientContextSnapshots.$inferSelect | null;
    uiLanguage?: LanguageCode;
  } = {},
): Promise<DeepSearchContext> {
  const uiCopy = getMergedDictionary(uiLanguage ?? DEFAULT_LANGUAGE);
  const resolvedSnapshot =
    snapshot ??
    (await ensureLatestSnapshot(db, patientId)) ??
    (await getLatestPatientSnapshot(db, patientId)) ??
    null;

  const biomarkers = await db.query.biomarkerResults.findMany({
    where: and(
      eq(biomarkerResults.patientId, patientId),
      eq(biomarkerResults.category, "cancer_biomarker"),
      acceptedLabSource(patientId),
    ),
    orderBy: (table, { asc: orderAsc, desc: orderDesc }) => [
      orderAsc(sql<number>`
          CASE
            WHEN ${table.observedAtSource} = 'upload_date'
              AND ${table.observedAtConfidence} = 'low'
            THEN 1
            ELSE 0
          END
        `),
      orderDesc(table.observedAt),
      orderDesc(table.createdAt),
    ],
    limit: biomarkerLimit,
  });

  return {
    snapshotId: resolvedSnapshot?.id ?? null,
    contextSummary:
      resolvedSnapshot?.summary ??
      uiCopy.dashboard.deepSearch.reportViewer.patientContext.contextEmpty,
    biomarkerContext:
      biomarkers.length > 0
        ? formatBiomarkerSummary(biomarkers, {
            notReported: uiCopy.common.tables.defaults.notReported,
            observedLabel: uiCopy.common.tables.biomarkers.headers.observed,
            dateUnknown: uiCopy.dashboard.biomarkers.dateUnknown,
            uploadedDateDetailTemplate:
              uiCopy.dashboard.biomarkers.uploadedDateDetailTemplate,
          })
        : uiCopy.dashboard.deepSearch.reportViewer.patientContext
            .biomarkerEmpty,
  };
}

function formatBiomarkerSummary(
  rows: (typeof biomarkerResults.$inferSelect)[],
  copy: {
    notReported: string;
    observedLabel: string;
    dateUnknown: string;
    uploadedDateDetailTemplate: string;
  },
): string {
  return rows
    .map((row) => {
      const unit = row.unit ? ` ${row.unit}` : "";
      const flag = row.isFlagged ? " ⚠️" : "";
      let value: string;
      if (row.resultType === "qualitative") {
        value = row.stringValue?.trim() || copy.notReported;
      } else if (typeof row.value === "number" && Number.isFinite(row.value)) {
        value = `${row.value}${unit}`;
      } else if (row.stringValue) {
        value = row.stringValue.trim();
      } else {
        value = copy.notReported;
      }
      const observedAt = formatBiomarkerObservedDate(row, copy);
      return `${row.biomarker}: ${value}${flag} (${copy.observedLabel} ${observedAt})`;
    })
    .join("\n");
}

function formatBiomarkerObservedDate(
  row: Pick<
    typeof biomarkerResults.$inferSelect,
    | "observedAt"
    | "observedAtSource"
    | "observedAtConfidence"
    | "observedAtNote"
  >,
  copy: { dateUnknown: string; uploadedDateDetailTemplate: string },
): string {
  const display = {
    dateSource: normalizePatientDateSource(row.observedAtSource),
    dateConfidence: normalizePatientDateConfidence(row.observedAtConfidence),
    dateNote: row.observedAtNote,
  };
  const uploadedDateDetail = isLowConfidenceUploadDate(display)
    ? formatTranslation(copy.uploadedDateDetailTemplate, {
        date: row.observedAt,
      })
    : null;

  return formatPatientDateDisplayText(display, {
    storedDate: row.observedAt,
    formattedDate: row.observedAt,
    unknownLabel: copy.dateUnknown,
    unknownDetail: uploadedDateDetail,
  });
}

function parseRoundArtifacts(serialised: string | null) {
  if (!serialised) {
    return { keyFindings: [], recommendations: [] };
  }
  try {
    const parsed = JSON.parse(serialised) as {
      keyFindings?: DeepSearchRoundDetails["keyFindings"];
      recommendations?: DeepSearchRoundDetails["recommendations"];
    };
    return {
      keyFindings: Array.isArray(parsed.keyFindings) ? parsed.keyFindings : [],
      recommendations: Array.isArray(parsed.recommendations)
        ? parsed.recommendations
        : [],
    };
  } catch {
    return { keyFindings: [], recommendations: [] };
  }
}

function parseAuthors(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (Array.isArray(parsed)) {
      return parsed
        .map((author) =>
          typeof author === "string" ? author.trim() : String(author),
        )
        .filter((author) => author.length > 0);
    }
  } catch {
    // fall back to comma separated values
  }
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function safeJson(input: string | null) {
  if (!input) return null;
  try {
    const parsed = JSON.parse(input) as Record<string, unknown>;
    if (parsed && typeof parsed === "object") {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function toIsoString(
  value: number | Date | string | null | undefined,
): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") {
    return new Date(value).toISOString();
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? value : new Date(parsed).toISOString();
  }
  return null;
}
