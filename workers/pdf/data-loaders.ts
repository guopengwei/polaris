import { getR2Binding } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { toMarkdown } from "@workers/shared/report-markdown";
import { loadTrialPublicationRows } from "@workers/shared/trial-publication";
import { and, eq, isNull, or } from "drizzle-orm";
import { buildAnalysisReportMarkdown } from "~/lib/analysis-report/distribution";
import { hasAuditedGrounding } from "~/lib/analysis-report/grounding-status";
import {
  type AnalysisReportManifestV2,
  analysisReportManifestV2Schema,
} from "~/lib/analysis-report/manifest";
import {
  type AnalysisReportEngine,
  getRequestedAnalysisReportVersions,
  isAnalysisReportV2Enabled,
  resolveAnalysisReportCompatibility,
} from "~/lib/analysis-report/versioning";
import {
  deepSearchReports,
  guidelineAnalysisRuns,
  llmJobs,
  molecularTumorBoardReports,
  secondOpinionReports,
  trialMatchingJobs,
  trialSearchPdfs,
} from "~/lib/database/schema";
import {
  getLanguageMetadata,
  resolveKnownLanguageCode,
} from "~/lib/i18n/config";
import { formatCountTranslation, formatTranslation } from "~/lib/i18n/format";
import { readEducationSource } from "~/lib/pro-reports/artifacts";
import {
  matchedInclusionCriteria,
  readTrialRanking,
  registryLocationSummary,
} from "~/lib/trial-ranking-evidence";
import type { ReportPdfQueueMessage } from "~/lib/validations/report-pdf";

import {
  type LoadedReportData,
  type PdfWorkerEnv,
  PdfWorkerError,
} from "./types";
import { composeGuidelineMarkdown } from "./utils/guideline-markdown";
import {
  resolvePdfLocalization,
  resolvePdfPresentation,
  trimTranslatedLabel,
} from "./utils/localization";
import { composeSecondOpinionMarkdown } from "./utils/second-opinion-markdown";

function assertCompletedStatus(
  reportType: ReportPdfQueueMessage["reportType"],
  reportId: string,
  status: string | null | undefined,
) {
  if (status === "completed") {
    return;
  }

  if (status === "failed") {
    throw new PdfWorkerError(
      `${reportType} report ${reportId} is failed and cannot be rendered`,
      false,
    );
  }

  throw new PdfWorkerError(
    `${reportType} report ${reportId} is not completed yet`,
    true,
  );
}

function assertMarkdownPresent(
  reportType: ReportPdfQueueMessage["reportType"],
  reportId: string,
  markdown: string,
) {
  if (markdown.length > 0) {
    return;
  }

  throw new PdfWorkerError(
    `${reportType} report ${reportId} has no renderable content`,
    false,
  );
}

function resolveVersionedReportMarkdown(input: {
  env: PdfWorkerEnv;
  engine: AnalysisReportEngine;
  reportId: string;
  promptVersion: number;
  schemaVersion: number;
  reportManifest: string | null;
  detailMarkdown: string;
  labels: Parameters<typeof buildAnalysisReportMarkdown>[0]["labels"];
}): string {
  const requested = getRequestedAnalysisReportVersions(input.env, input.engine);
  const compatibility =
    isAnalysisReportV2Enabled(input.env, input.engine) &&
    input.promptVersion === requested.promptVersion &&
    input.schemaVersion === requested.schemaVersion
      ? { compatibility: "current" as const }
      : resolveAnalysisReportCompatibility(input.engine, input);
  if (compatibility.compatibility === "unsupported") {
    throw new PdfWorkerError(
      `${input.engine} report ${input.reportId} uses an unsupported version`,
      false,
    );
  }
  if (compatibility.compatibility === "legacy") {
    if (isAnalysisReportV2Enabled(input.env, input.engine)) {
      throw new PdfWorkerError("report_upgrade_required", false);
    }
    return input.detailMarkdown;
  }

  let rawManifest: unknown = null;
  try {
    rawManifest = input.reportManifest
      ? (JSON.parse(input.reportManifest) as unknown)
      : null;
  } catch {
    rawManifest = null;
  }
  const parsed = analysisReportManifestV2Schema.safeParse(rawManifest);
  if (!parsed.success || parsed.data.engine !== input.engine) {
    throw new PdfWorkerError("invalid_report_manifest", false);
  }
  return buildAnalysisReportMarkdown({
    manifest: parsed.data as AnalysisReportManifestV2,
    labels: input.labels,
    clinicalDetail: input.detailMarkdown,
  });
}

async function loadGuidelineReport(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  const db = getWorkerDb(env);
  const row = await db
    .select({
      id: guidelineAnalysisRuns.id,
      patientId: guidelineAnalysisRuns.patientId,
      audience: guidelineAnalysisRuns.audience,
      status: guidelineAnalysisRuns.status,
      summary: guidelineAnalysisRuns.summary,
      analysis: guidelineAnalysisRuns.analysis,
      language: guidelineAnalysisRuns.language,
      promptVersion: guidelineAnalysisRuns.promptVersion,
      schemaVersion: guidelineAnalysisRuns.schemaVersion,
      reportManifest: guidelineAnalysisRuns.reportManifest,
    })
    .from(guidelineAnalysisRuns)
    .where(
      and(
        eq(guidelineAnalysisRuns.id, message.reportId),
        eq(guidelineAnalysisRuns.patientId, message.patientId),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!row) {
    throw new PdfWorkerError(
      `guideline report ${message.reportId} not found`,
      false,
    );
  }

  assertCompletedStatus("guideline", row.id, row.status);
  const localization = resolvePdfLocalization(row.language ?? message.language);

  const detailMarkdown = composeGuidelineMarkdown({
    summary: toMarkdown(row.summary),
    analysis: toMarkdown(row.analysis),
    audience: row.audience,
    dictionary: localization.dictionary,
  });

  assertMarkdownPresent("guideline", row.id, detailMarkdown);
  const markdown = resolveVersionedReportMarkdown({
    env,
    engine: "guideline",
    reportId: row.id,
    promptVersion: row.promptVersion,
    schemaVersion: row.schemaVersion,
    reportManifest: row.reportManifest,
    detailMarkdown,
    labels: localization.dictionary.common.analysisReportWorkspace,
  });
  const presentation = resolvePdfPresentation({
    reportType: "guideline",
    reportId: row.id,
    language: localization.language,
  });

  return {
    reportType: "guideline",
    reportId: row.id,
    patientId: row.patientId,
    language: localization.language,
    requestedLanguage: localization.requestedLanguage,
    fallbackReason: localization.fallbackReason,
    title: presentation.title,
    markdown,
  };
}

async function loadSecondOpinionReport(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  const db = getWorkerDb(env);
  const row = await db
    .select({
      id: secondOpinionReports.id,
      patientId: secondOpinionReports.patientId,
      status: secondOpinionReports.status,
      report: secondOpinionReports.report,
      language: secondOpinionReports.language,
      promptVersion: secondOpinionReports.promptVersion,
      schemaVersion: secondOpinionReports.schemaVersion,
      reportManifest: secondOpinionReports.reportManifest,
    })
    .from(secondOpinionReports)
    .where(
      and(
        eq(secondOpinionReports.id, message.reportId),
        eq(secondOpinionReports.patientId, message.patientId),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!row) {
    throw new PdfWorkerError(
      `second-opinion report ${message.reportId} not found`,
      false,
    );
  }

  assertCompletedStatus("second-opinion", row.id, row.status);
  const localization = resolvePdfLocalization(row.language ?? message.language);

  const detailMarkdown = composeSecondOpinionMarkdown({
    language: row.language ?? localization.language,
    report: toMarkdown(row.report),
    dictionary: localization.dictionary,
  });
  assertMarkdownPresent("second-opinion", row.id, detailMarkdown);
  const markdown = resolveVersionedReportMarkdown({
    env,
    engine: "second_opinion",
    reportId: row.id,
    promptVersion: row.promptVersion,
    schemaVersion: row.schemaVersion,
    reportManifest: row.reportManifest,
    detailMarkdown,
    labels: localization.dictionary.common.analysisReportWorkspace,
  });
  const presentation = resolvePdfPresentation({
    reportType: "second-opinion",
    reportId: row.id,
    language: localization.language,
  });

  return {
    reportType: "second-opinion",
    reportId: row.id,
    patientId: row.patientId,
    language: localization.language,
    requestedLanguage: localization.requestedLanguage,
    fallbackReason: localization.fallbackReason,
    title: presentation.title,
    markdown,
  };
}

async function loadDeepSearchReport(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  const db = getWorkerDb(env);
  const row = await db
    .select({
      id: deepSearchReports.id,
      patientId: deepSearchReports.patientId,
      status: deepSearchReports.status,
      fullReport: deepSearchReports.fullReport,
      promptVersion: deepSearchReports.promptVersion,
      schemaVersion: deepSearchReports.schemaVersion,
      reportManifest: deepSearchReports.reportManifest,
      metadata: deepSearchReports.metadata,
    })
    .from(deepSearchReports)
    .where(
      and(
        eq(deepSearchReports.id, message.reportId),
        eq(deepSearchReports.patientId, message.patientId),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!row) {
    throw new PdfWorkerError(
      `deep-search report ${message.reportId} not found`,
      false,
    );
  }

  assertCompletedStatus("deep-search", row.id, row.status);

  const detailMarkdown = toMarkdown(row.fullReport);
  assertMarkdownPresent("deep-search", row.id, detailMarkdown);
  const localization = resolveArtifactLocalization(
    [row.reportManifest, row.metadata],
    message.language,
  );
  const presentation = resolvePdfPresentation({
    reportType: "deep-search",
    reportId: row.id,
    language: localization.language,
  });
  const markdown = resolveVersionedReportMarkdown({
    env,
    engine: "deep_search",
    reportId: row.id,
    promptVersion: row.promptVersion,
    schemaVersion: row.schemaVersion,
    reportManifest: row.reportManifest,
    detailMarkdown,
    labels: localization.dictionary.common.analysisReportWorkspace,
  });

  return {
    reportType: "deep-search",
    reportId: row.id,
    patientId: row.patientId,
    language: localization.language,
    requestedLanguage: localization.requestedLanguage,
    fallbackReason: localization.fallbackReason,
    title: presentation.title,
    markdown,
  };
}

async function loadMtbReport(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  const db = getWorkerDb(env);
  const row = await db
    .select({
      id: molecularTumorBoardReports.id,
      patientId: molecularTumorBoardReports.patientId,
      status: molecularTumorBoardReports.status,
      language: molecularTumorBoardReports.language,
      reportMarkdown: molecularTumorBoardReports.reportMarkdown,
      promptVersion: molecularTumorBoardReports.promptVersion,
      schemaVersion: molecularTumorBoardReports.schemaVersion,
      reportManifest: molecularTumorBoardReports.reportManifest,
      metadata: molecularTumorBoardReports.metadata,
    })
    .from(molecularTumorBoardReports)
    .where(
      and(
        eq(molecularTumorBoardReports.id, message.reportId),
        eq(molecularTumorBoardReports.patientId, message.patientId),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!row) {
    throw new PdfWorkerError(`mtb report ${message.reportId} not found`, false);
  }

  assertCompletedStatus("mtb", row.id, row.status);
  if (!hasAuditedGrounding(row.metadata))
    throw new PdfWorkerError(
      "MTB source evidence has not been audited; regenerate the report",
      false,
    );

  const detailMarkdown = toMarkdown(row.reportMarkdown);
  assertMarkdownPresent("mtb", row.id, detailMarkdown);
  const localization = resolvePdfLocalization(row.language);
  const markdown = resolveVersionedReportMarkdown({
    env,
    engine: "molecular_tumor_board",
    reportId: row.id,
    promptVersion: row.promptVersion,
    schemaVersion: row.schemaVersion,
    reportManifest: row.reportManifest,
    detailMarkdown,
    labels: localization.dictionary.common.analysisReportWorkspace,
  });
  const presentation = resolvePdfPresentation({
    reportType: "mtb",
    reportId: row.id,
    language: localization.language,
  });

  return {
    reportType: "mtb",
    reportId: row.id,
    patientId: row.patientId,
    language: localization.language,
    requestedLanguage: localization.requestedLanguage,
    fallbackReason: localization.fallbackReason,
    title: presentation.title,
    markdown,
  };
}

async function loadPatientEducationReport(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  const db = getWorkerDb(env);
  const row = await db.query.llmJobs.findFirst({
    where: and(
      eq(llmJobs.id, message.reportId),
      eq(llmJobs.patientId, message.patientId),
      eq(llmJobs.worker, "pro-reports"),
      eq(llmJobs.jobType, "patient_education"),
    ),
  });
  if (!row) throw new PdfWorkerError("Patient education not found", false);
  assertCompletedStatus("patient-education", row.id, row.status);
  const markdown = await readEducationSource(getR2Binding(env), row);
  if (!markdown || !row.resultRef)
    throw new PdfWorkerError(
      "Patient education is missing or incompatible",
      false,
    );
  const localization = resolveArtifactLocalization(
    [row.payload],
    message.language,
  );
  const presentation = resolvePdfPresentation({
    reportType: "patient-education",
    reportId: row.id,
    language: localization.language,
  });

  return {
    reportType: "patient-education",
    reportId: row.id,
    patientId: row.patientId,
    language: localization.language,
    requestedLanguage: localization.requestedLanguage,
    fallbackReason: localization.fallbackReason,
    title: presentation.title,
    educationSourceRef: row.resultRef,
    markdown,
  };
}

function parseStringArray(source: string | null): string[] {
  if (!source) {
    return [];
  }
  try {
    const parsed = JSON.parse(source) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string");
    }
  } catch {
    // Ignore malformed legacy JSON strings.
  }
  return [];
}

async function loadTrialSearchReport(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  const db = getWorkerDb(env);

  const job = await db
    .select({
      id: trialMatchingJobs.id,
      language: trialMatchingJobs.language,
      patientId: trialMatchingJobs.patientId,
      status: trialMatchingJobs.status,
      contextHash: trialMatchingJobs.contextHash,
      matchCount: trialMatchingJobs.matchCount,
      promptVersion: trialMatchingJobs.promptVersion,
      schemaVersion: trialMatchingJobs.schemaVersion,
      reportManifest: trialMatchingJobs.reportManifest,
      createdAt: trialMatchingJobs.createdAt,
    })
    .from(trialMatchingJobs)
    .where(
      and(
        eq(trialMatchingJobs.id, message.reportId),
        eq(trialMatchingJobs.patientId, message.patientId),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!job) {
    throw new PdfWorkerError(
      `trial-search report ${message.reportId} not found`,
      false,
    );
  }

  assertCompletedStatus("trial-search", job.id, job.status);
  const localization = resolveArtifactLocalization(
    [job.reportManifest],
    job.language ?? message.language,
  );
  const { dictionary } = localization;

  const matches = await loadTrialPublicationRows(db, {
    id: job.id,
    patientId: job.patientId,
    contextHash: job.contextHash,
    promptVersion: job.promptVersion,
    schemaVersion: job.schemaVersion,
    matchCount: job.matchCount,
    createdAt: job.createdAt,
  });

  const unknownLabel = dictionary.common.messages.unknown;
  const statusLabel = trimTranslatedLabel(
    dictionary.common.reports.fields.status,
  );
  const locationLabel = trimTranslatedLabel(
    dictionary.dashboard.trials.eligibility.labels.location,
  );
  const decisionLabel = trimTranslatedLabel(
    dictionary.dashboard.trials.filterBar.decision,
  );
  const rationaleLabel = trimTranslatedLabel(
    dictionary.dashboard.secondOpinionPage.report.treatmentOptions.labels
      .rationale,
  );
  const matchedCriteriaLabel = trimTranslatedLabel(
    dictionary.dashboard.trials.eligibility.labels.matchedCriteria,
  );

  const sections = matches.map((match, index) => {
    const criteria = matchedInclusionCriteria(match)
      .map((item) => `- ${item}`)
      .join("\n");

    const missing = parseStringArray(match.missingInformation)
      .map((item) => `- ${item}`)
      .join("\n");
    const location = registryLocationSummary({
      ...match,
      sites: readTrialRanking(match.scoreBreakdown)?.sites,
    });
    const parts = [
      `## ${index + 1}. ${match.trialTitle}`,
      `NCT: ${match.nctId}`,
      `Study ${statusLabel}: ${match.trialStatus ?? unknownLabel}`,
      `${locationLabel}: ${location} · ${match.registryUpdatedAt?.toISOString().slice(0, 10) ?? unknownLabel}`,
      `${decisionLabel}: ${match.decision}`,
    ];

    if (missing)
      parts.push(
        dictionary.dashboard.trials.eligibility.labels.nextSteps +
          ":\n" +
          missing,
      );
    if (match.rationale) {
      parts.push(`${rationaleLabel}: ${match.rationale}`);
    }

    if (criteria) {
      parts.push(`${matchedCriteriaLabel}:\n${criteria}`);
    }

    return parts.join("\n\n");
  });

  const summary =
    job.matchCount > 0
      ? formatCountTranslation(
          dictionary.dashboard.trials.matching.matches,
          job.matchCount,
          localization.language,
        )
      : dictionary.dashboard.trials.matching.matches.none;

  const detailMarkdown = [
    `# ${dictionary.dashboard.trials.printHeader.subtitle}`,
    summary,
    sections.length > 0
      ? sections.join("\n\n")
      : dictionary.dashboard.trials.matching.matches.none,
  ].join("\n\n");
  const markdown = resolveVersionedReportMarkdown({
    env,
    engine: "trial_matcher",
    reportId: job.id,
    promptVersion: job.promptVersion,
    schemaVersion: job.schemaVersion,
    reportManifest: job.reportManifest,
    detailMarkdown,
    labels: localization.dictionary.common.analysisReportWorkspace,
  });
  const presentation = resolvePdfPresentation({
    reportType: "trial-search",
    reportId: job.id,
    language: localization.language,
    matchCount: job.matchCount,
  });

  return {
    reportType: "trial-search",
    reportId: job.id,
    patientId: job.patientId,
    language: localization.language,
    requestedLanguage: localization.requestedLanguage,
    fallbackReason: localization.fallbackReason,
    title: presentation.title,
    markdown,
    contextHash: job.contextHash,
    matchCount: job.matchCount,
    promptVersion: job.promptVersion,
    schemaVersion: job.schemaVersion,
  };
}

function resolveArtifactLocalization(
  sources: (string | null | undefined)[],
  legacyLanguage: string,
) {
  const records = sources.flatMap((source) => {
    if (!source) return [];
    try {
      const value: unknown = JSON.parse(source);
      return value && typeof value === "object" && !Array.isArray(value)
        ? [value as Record<string, unknown>]
        : [];
    } catch {
      return [];
    }
  });
  const language =
    records
      .map((value) => value.effectiveLanguage ?? value.language)
      .find(
        (value): value is string =>
          typeof value === "string" && Boolean(value.trim()),
      ) ?? legacyLanguage;
  const localization = resolvePdfLocalization(language);
  const provenance = records.find(
    (value) => typeof value.requestedLanguage === "string",
  );
  if (!provenance) return localization;
  const reason = provenance.fallbackReason;
  return {
    ...localization,
    requestedLanguage: String(provenance.requestedLanguage),
    fallbackReason:
      reason === "unsupported_locale" ||
      reason === "locale_not_released" ||
      reason === "dictionary_load_failed"
        ? reason
        : localization.fallbackReason,
  };
}

export function labelOriginalArtifact(
  data: LoadedReportData,
): LoadedReportData {
  if (!data.fallbackReason || !data.requestedLanguage) return data;
  const dictionary = resolvePdfLocalization(data.language).dictionary;
  const knownLanguage = resolveKnownLanguageCode(data.requestedLanguage);
  const languageName = knownLanguage
    ? getLanguageMetadata(knownLanguage).nativeName
    : data.requestedLanguage;
  const notice = formatTranslation(
    dictionary.common.localeAvailability.pdfOriginalArtifactNoticeTemplate,
    { language: languageName },
  );
  return {
    ...data,
    notices: [
      dictionary.common.analysisReportWorkspace.clinicianReviewWarning,
      notice,
    ],
    markdown: `> ${notice}\n\n${data.markdown}`,
  };
}

export async function loadReportData(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  let loaded: LoadedReportData;
  switch (message.reportType) {
    case "guideline":
      loaded = await loadGuidelineReport(env, message);
      break;
    case "second-opinion":
      loaded = await loadSecondOpinionReport(env, message);
      break;
    case "deep-search":
      loaded = await loadDeepSearchReport(env, message);
      break;
    case "mtb":
      loaded = await loadMtbReport(env, message);
      break;
    case "patient-education":
      loaded = await loadPatientEducationReport(env, message);
      break;
    case "trial-search":
      loaded = await loadTrialSearchReport(env, message);
      break;
    default:
      throw new PdfWorkerError(
        `Unsupported report type: ${message.reportType}`,
        false,
      );
  }
  return labelOriginalArtifact(loaded);
}

export async function persistPdfKey(
  env: PdfWorkerEnv,
  data: LoadedReportData,
  pdfKey: string,
): Promise<void> {
  const db = getWorkerDb(env);
  const now = new Date();

  switch (data.reportType) {
    case "guideline":
      await db
        .update(guidelineAnalysisRuns)
        .set({ pdfKey, updatedAt: now })
        .where(
          and(
            eq(guidelineAnalysisRuns.id, data.reportId),
            eq(guidelineAnalysisRuns.patientId, data.patientId),
          ),
        );
      return;
    case "second-opinion":
      await db
        .update(secondOpinionReports)
        .set({ pdfKey, updatedAt: now })
        .where(
          and(
            eq(secondOpinionReports.id, data.reportId),
            eq(secondOpinionReports.patientId, data.patientId),
          ),
        );
      return;
    case "deep-search":
      await db
        .update(deepSearchReports)
        .set({ pdfKey, updatedAt: now })
        .where(
          and(
            eq(deepSearchReports.id, data.reportId),
            eq(deepSearchReports.patientId, data.patientId),
          ),
        );
      return;
    case "mtb":
      await db
        .update(molecularTumorBoardReports)
        .set({ pdfKey, updatedAt: now })
        .where(
          and(
            eq(molecularTumorBoardReports.id, data.reportId),
            eq(molecularTumorBoardReports.patientId, data.patientId),
          ),
        );
      return;
    case "patient-education": {
      if (!data.educationSourceRef)
        throw new PdfWorkerError("Missing education source", false);
      const [accepted] = await db
        .update(llmJobs)
        .set({ pdfKey, updatedAt: now })
        .where(
          and(
            eq(llmJobs.id, data.reportId),
            eq(llmJobs.patientId, data.patientId),
            eq(llmJobs.worker, "pro-reports"),
            eq(llmJobs.jobType, "patient_education"),
            eq(llmJobs.status, "completed"),
            eq(llmJobs.resultRef, data.educationSourceRef),
          ),
        )
        .returning({ id: llmJobs.id });
      if (!accepted)
        throw new PdfWorkerError("Education source changed", false);
      return;
    }
    case "trial-search": {
      const contextHash = data.contextHash;
      const promptVersion = data.promptVersion;
      const schemaVersion = data.schemaVersion;
      if (!contextHash || !promptVersion || !schemaVersion) {
        throw new PdfWorkerError(
          `trial-search report ${data.reportId} missing versioned context`,
          false,
        );
      }

      await db
        .insert(trialSearchPdfs)
        .values({
          id: data.reportId,
          patientId: data.patientId,
          contextHash,
          promptVersion,
          schemaVersion,
          pdfKey,
          matchCount: data.matchCount ?? 0,
          createdAt: now,
        })
        .onConflictDoUpdate({
          target: trialSearchPdfs.id,
          set: {
            patientId: data.patientId,
            contextHash,
            promptVersion,
            schemaVersion,
            pdfKey,
            matchCount: data.matchCount ?? 0,
            createdAt: now,
          },
        });
      return;
    }
    default:
      throw new PdfWorkerError(
        `Unsupported report type: ${data.reportType}`,
        false,
      );
  }
}

export async function markPdfFailed(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<void> {
  const db = getWorkerDb(env);
  const now = new Date();

  switch (message.reportType) {
    case "guideline":
      await db
        .update(guidelineAnalysisRuns)
        .set({ pdfKey: "failed", updatedAt: now })
        .where(
          and(
            eq(guidelineAnalysisRuns.id, message.reportId),
            isNull(guidelineAnalysisRuns.pdfKey),
            eq(guidelineAnalysisRuns.patientId, message.patientId),
          ),
        );
      return;
    case "second-opinion":
      await db
        .update(secondOpinionReports)
        .set({ pdfKey: "failed", updatedAt: now })
        .where(
          and(
            eq(secondOpinionReports.id, message.reportId),
            isNull(secondOpinionReports.pdfKey),
            eq(secondOpinionReports.patientId, message.patientId),
          ),
        );
      return;
    case "deep-search":
      await db
        .update(deepSearchReports)
        .set({ pdfKey: "failed", updatedAt: now })
        .where(
          and(
            eq(deepSearchReports.id, message.reportId),
            isNull(deepSearchReports.pdfKey),
            eq(deepSearchReports.patientId, message.patientId),
          ),
        );
      return;
    case "mtb":
      await db
        .update(molecularTumorBoardReports)
        .set({ pdfKey: "failed", updatedAt: now })
        .where(
          and(
            eq(molecularTumorBoardReports.id, message.reportId),
            isNull(molecularTumorBoardReports.pdfKey),
            eq(molecularTumorBoardReports.patientId, message.patientId),
          ),
        );
      return;
    case "patient-education":
      await db
        .update(llmJobs)
        .set({ pdfKey: "failed", updatedAt: now })
        .where(
          and(
            eq(llmJobs.id, message.reportId),
            isNull(llmJobs.pdfKey),
            eq(llmJobs.patientId, message.patientId),
            eq(llmJobs.worker, "pro-reports"),
            eq(llmJobs.jobType, "patient_education"),
          ),
        );
      return;
    case "trial-search": {
      const job = await db
        .select({
          id: trialMatchingJobs.id,
          patientId: trialMatchingJobs.patientId,
          contextHash: trialMatchingJobs.contextHash,
          matchCount: trialMatchingJobs.matchCount,
          promptVersion: trialMatchingJobs.promptVersion,
          schemaVersion: trialMatchingJobs.schemaVersion,
        })
        .from(trialMatchingJobs)
        .where(
          and(
            eq(trialMatchingJobs.id, message.reportId),
            eq(trialMatchingJobs.patientId, message.patientId),
          ),
        )
        .limit(1)
        .then((rows) => rows[0] ?? null);

      if (!job) {
        return;
      }

      await db
        .insert(trialSearchPdfs)
        .values({
          id: job.id,
          patientId: job.patientId,
          contextHash: job.contextHash,
          promptVersion: job.promptVersion,
          schemaVersion: job.schemaVersion,
          pdfKey: "failed",
          matchCount: job.matchCount,
          createdAt: now,
        })
        .onConflictDoUpdate({
          target: trialSearchPdfs.id,
          setWhere: or(
            isNull(trialSearchPdfs.pdfKey),
            eq(trialSearchPdfs.pdfKey, "failed"),
          ),
          set: {
            pdfKey: "failed",
            matchCount: job.matchCount,
            contextHash: job.contextHash,
            patientId: job.patientId,
            promptVersion: job.promptVersion,
            schemaVersion: job.schemaVersion,
            createdAt: now,
          },
        });
      return;
    }
    default:
      return;
  }
}
