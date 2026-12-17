import { snapshotPin } from "@workers/shared/analysis-lineage";
import {
  completedTrialPublication,
  loadTrialPublicationRows,
} from "@workers/shared/trial-publication";
import { and, desc, eq, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as databaseSchema from "~/lib/database/schema";
import {
  analysisLineage,
  deepSearchReports,
  guidelineAnalysisRuns,
  molecularTumorBoardReports,
  patientContextSnapshots,
  secondOpinionReports,
} from "~/lib/database/schema";
import {
  matchedInclusionCriteria,
  readTrialRanking,
  registryLocationSummary,
} from "~/lib/trial-ranking-evidence";
import { formatDateLabel } from "~/lib/utils";
import { getPatientAnalysisState } from "./case-refresh.server";

type PolarisDb = DrizzleD1Database<typeof databaseSchema>;

const MAX_GUIDELINE_REPORTS = 3;
const MAX_SECOND_OPINIONS = 3;
const MAX_TRIAL_MATCHES = 8;
const MAX_MOLECULAR_REPORTS = 2;
const MAX_RESEARCH_REPORTS = 3;
const MAX_LONG_SECTION_CHARS = 2_400;
const MAX_MEDIUM_SECTION_CHARS = 1_200;

type AssistantSnapshot = {
  contextHash: string;
  documentIds: string[];
  metadata: string | null;
};
export async function buildAssistantSupplementalContext(
  db: PolarisDb,
  patientId: string,
  currentContext: AssistantSnapshot,
): Promise<string> {
  const [
    guidelines,
    secondOpinions,
    trialMatches,
    molecularReports,
    researchReports,
    analysisState,
  ] = await Promise.all([
    fetchGuidelineReports(db, patientId, currentContext.contextHash),
    fetchSecondOpinions(db, patientId, currentContext.contextHash),
    fetchTrialMatches(db, patientId, currentContext.contextHash),
    fetchMolecularReports(db, patientId, currentContext),
    fetchResearchReports(db, patientId, currentContext.contextHash),
    getPatientAnalysisState(patientId),
  ]);

  const sections = [
    buildAnalysisCurrentnessSection(analysisState),
    buildGuidelineSection(guidelines),
    buildSecondOpinionSection(secondOpinions),
    buildTrialSearchSection(trialMatches),
    buildMolecularSection(molecularReports),
    buildResearchSection(researchReports),
  ].filter((section): section is string => Boolean(section));

  if (sections.length === 0) return "";

  return [
    "## Additional Clinical Intelligence",
    "",
    "The following completed Polaris analyses are available for this patient. Use them as supporting context when relevant, cite generated or completed dates when relying on them, and say when an answer depends on missing or stale information.",
    "",
    ...sections,
  ].join("\n");
}

function buildAnalysisCurrentnessSection(
  state: Awaited<ReturnType<typeof getPatientAnalysisState>>,
): string | null {
  if (state.families.length === 0) return null;
  return [
    "### Analysis Currentness",
    ...state.families.map(
      (family) =>
        `- ${family.reportFamily}: ${family.currentness}${
          family.reasonCode ? ` (${family.reasonCode})` : ""
        }`,
    ),
  ].join("\n");
}

function fetchGuidelineReports(
  db: PolarisDb,
  patientId: string,
  contextHash: string,
) {
  return db
    .select({
      id: guidelineAnalysisRuns.id,
      guidelineId: guidelineAnalysisRuns.guidelineId,
      language: guidelineAnalysisRuns.language,
      summary: guidelineAnalysisRuns.summary,
      analysis: guidelineAnalysisRuns.analysis,
      generatedAt: guidelineAnalysisRuns.generatedAt,
    })
    .from(guidelineAnalysisRuns)
    .where(
      and(
        eq(guidelineAnalysisRuns.patientId, patientId),
        eq(guidelineAnalysisRuns.status, "completed"),
        eq(guidelineAnalysisRuns.contextHash, contextHash),
      ),
    )
    .orderBy(desc(guidelineAnalysisRuns.generatedAt))
    .limit(MAX_GUIDELINE_REPORTS);
}

function fetchSecondOpinions(
  db: PolarisDb,
  patientId: string,
  contextHash: string,
) {
  return db
    .select({
      id: secondOpinionReports.id,
      guidelineId: secondOpinionReports.guidelineId,
      language: secondOpinionReports.language,
      questions: secondOpinionReports.questions,
      report: secondOpinionReports.report,
      generatedAt: secondOpinionReports.generatedAt,
    })
    .from(secondOpinionReports)
    .where(
      and(
        eq(secondOpinionReports.patientId, patientId),
        eq(secondOpinionReports.status, "completed"),
        eq(secondOpinionReports.contextHash, contextHash),
      ),
    )
    .orderBy(desc(secondOpinionReports.generatedAt))
    .limit(MAX_SECOND_OPINIONS);
}

async function fetchTrialMatches(
  db: PolarisDb,
  patientId: string,
  contextHash: string,
) {
  const publication = await completedTrialPublication(db, patientId);
  if (
    !publication ||
    publication.contextHash !== contextHash ||
    publication.matchCount === 0
  )
    return [];
  return (await loadTrialPublicationRows(db, publication)).slice(
    0,
    MAX_TRIAL_MATCHES,
  );
}

function fetchMolecularReports(
  db: PolarisDb,
  patientId: string,
  snapshot: AssistantSnapshot,
) {
  const pin = snapshotPin(patientId, snapshot.contextHash, snapshot.metadata);
  if (!pin?.sources.length) return Promise.resolve([]);
  // As in loadSnapshotTumorBoardInputs, only the first (narrative)
  // revision per document is eligible. Later entries can be retained
  // solely as provenance for individual historical facts.
  const documentIds = new Set(snapshot.documentIds);
  const accepted = new Map<string, (typeof pin.sources)[number]>();
  for (const ref of pin.sources) {
    if (documentIds.has(ref.documentId) && !accepted.has(ref.documentId))
      accepted.set(ref.documentId, ref);
  }
  if (!accepted.size) return Promise.resolve([]);
  const report = molecularTumorBoardReports;
  const lineage = analysisLineage;
  // Bind the entire manifest once (D1's 100-parameter limit). Require
  // exact role coverage and reject partial, mixed, or unknown lineage
  // *before* applying the report limit.
  const matches = sql`EXISTS (
    SELECT 1 FROM ${lineage}
    LEFT JOIN json_each(${JSON.stringify([...accepted.values()])}) AS accepted
      ON json_extract(accepted.value, '$.documentId') = ${lineage.documentId}
     AND json_extract(accepted.value, '$.documentInsightId') = ${lineage.documentInsightId}
     AND json_extract(accepted.value, '$.sourceJobId') = ${lineage.sourceJobId}
     AND ${lineage.contextHash} = ${report.inputHash}
     AND ${lineage.patientId} = ${report.patientId}
    WHERE ${lineage.analysisType} = 'molecular_tumor_board'
      AND ${lineage.analysisRunId} = ${report.id}
    GROUP BY ${lineage.analysisRunId}
    HAVING count(*) = count(accepted.value)
      AND count(*) = CASE WHEN ${report.pathologyDocumentId} = ${report.genomicsDocumentId} THEN 1 ELSE 2 END
      AND max(${lineage.documentId} = ${report.pathologyDocumentId}) = 1
      AND max(${lineage.documentId} = ${report.genomicsDocumentId}) = 1
  )`;
  return db
    .select({
      id: molecularTumorBoardReports.id,
      agent: molecularTumorBoardReports.agent,
      language: molecularTumorBoardReports.language,
      pathologyDocumentId: molecularTumorBoardReports.pathologyDocumentId,
      genomicsDocumentId: molecularTumorBoardReports.genomicsDocumentId,
      reportMarkdown: molecularTumorBoardReports.reportMarkdown,
      completedAt: molecularTumorBoardReports.completedAt,
      updatedAt: molecularTumorBoardReports.updatedAt,
    })
    .from(molecularTumorBoardReports)
    .where(
      and(
        eq(molecularTumorBoardReports.patientId, patientId),
        eq(molecularTumorBoardReports.status, "completed"),
        matches,
      ),
    )
    .orderBy(
      desc(molecularTumorBoardReports.completedAt),
      desc(molecularTumorBoardReports.updatedAt),
    )
    .limit(MAX_MOLECULAR_REPORTS);
}

function fetchResearchReports(
  db: PolarisDb,
  patientId: string,
  contextHash: string,
) {
  return db
    .select({
      id: deepSearchReports.id,
      userQuery: deepSearchReports.userQuery,
      biomarkerContext: deepSearchReports.biomarkerContext,
      fullReport: deepSearchReports.fullReport,
      citationCount: deepSearchReports.citationCount,
      completedAt: deepSearchReports.completedAt,
      createdAt: deepSearchReports.createdAt,
    })
    .from(deepSearchReports)
    .innerJoin(
      patientContextSnapshots,
      eq(deepSearchReports.patientSnapshotId, patientContextSnapshots.id),
    )
    .where(
      and(
        eq(deepSearchReports.patientId, patientId),
        eq(deepSearchReports.status, "completed"),
        eq(patientContextSnapshots.inputHash, contextHash),
      ),
    )
    .orderBy(
      desc(deepSearchReports.completedAt),
      desc(deepSearchReports.createdAt),
    )
    .limit(MAX_RESEARCH_REPORTS);
}

function buildGuidelineSection(
  reports: Awaited<ReturnType<typeof fetchGuidelineReports>>,
) {
  if (reports.length === 0) return null;

  const lines = ["### Guideline Analysis"];
  for (const report of reports) {
    const payload = safeParseJson(report.analysis);
    const record = isRecord(payload) ? payload : null;
    lines.push(
      "",
      `#### ${report.guidelineId} (${formatDateLabel(report.generatedAt)}, ${report.language})`,
    );
    appendNamedValue(lines, "Executive summary", [
      getString(record, "executiveSummary"),
      report.summary,
    ]);
    appendNamedValue(lines, "Overall assessment", [
      getString(record, "overallAssessment"),
    ]);
    appendNamedValue(lines, "Compliance score", [
      getNumber(record, "complianceScore")?.toString(),
    ]);
    appendList(
      lines,
      "Recommendations",
      getStringList(record, "recommendations"),
    );
    appendList(lines, "Gaps", getStringList(record, "gaps"));
    if (!record) {
      appendNamedValue(lines, "Report", [
        truncateText(report.analysis, MAX_MEDIUM_SECTION_CHARS),
      ]);
    }
  }

  return lines.join("\n");
}

function buildSecondOpinionSection(
  reports: Awaited<ReturnType<typeof fetchSecondOpinions>>,
) {
  if (reports.length === 0) return null;

  const lines = ["### Second Opinion"];
  for (const report of reports) {
    const redacted = redactSecondOpinion(safeParseJson(report.report));
    const record = isRecord(redacted) ? redacted : null;
    lines.push(
      "",
      `#### ${report.guidelineId} (${formatDateLabel(report.generatedAt)}, ${report.language})`,
    );
    appendList(lines, "Questions", parseStringArray(report.questions));
    appendNamedValue(lines, "Executive summary", [
      getString(record, "executiveSummary"),
      getString(record, "summary"),
    ]);
    appendNamedValue(lines, "Key concerns", [
      getString(record, "keyConcerns"),
      getString(record, "criticalIssues"),
    ]);
    appendList(lines, "Action plan", getStringList(record, "actionPlan"));
    if (record) {
      appendNamedValue(lines, "Report excerpt", [
        compactJson(record, MAX_MEDIUM_SECTION_CHARS),
      ]);
    } else if (typeof redacted === "string") {
      appendNamedValue(lines, "Report", [
        truncateText(redacted, MAX_MEDIUM_SECTION_CHARS),
      ]);
    }
  }

  return lines.join("\n");
}

function buildTrialSearchSection(
  matches: Awaited<ReturnType<typeof fetchTrialMatches>>,
) {
  if (matches.length === 0) return null;

  const lines = ["### Trial Search Results"];
  for (const match of matches) {
    const details = [
      match.phase,
      match.trialStatus
        ? `Overall study status: ${match.trialStatus}; confirm local availability`
        : null,
      match.resultSetId ? null : "Historical legacy record",
      match.sponsor,
      registryLocationSummary({
        ...match,
        sites: readTrialRanking(match.scoreBreakdown)?.sites,
      }),
    ].filter(Boolean);
    lines.push(
      "",
      `- ${match.nctId}: ${sanitizeText(match.trialTitle)} (${details.join("; ") || "details unavailable"})`,
      `  Decision: ${sanitizeText(match.decision)}; score: ${match.rankingScore}; matched: ${formatDateLabel(match.matchedAt)}.`,
    );
    appendIndentedValue(lines, "Rationale", match.rationale);
    appendIndentedList(
      lines,
      "Matched criteria",
      matchedInclusionCriteria(match),
    );
    appendIndentedList(
      lines,
      "Missing information",
      parseStringArray(match.missingInformation),
    );
  }

  return lines.join("\n");
}

function buildMolecularSection(
  reports: Awaited<ReturnType<typeof fetchMolecularReports>>,
) {
  const availableReports = reports.filter((report) =>
    Boolean(report.reportMarkdown?.trim()),
  );
  if (availableReports.length === 0) return null;

  const lines = ["### Molecular Results"];
  for (const report of availableReports) {
    lines.push(
      "",
      `#### Report ${report.id} (${formatDateLabel(report.completedAt ?? report.updatedAt)}, ${report.language})`,
      `Source documents: pathology ${report.pathologyDocumentId}; genomics ${report.genomicsDocumentId}. Agent: ${report.agent}.`,
      "",
      truncateText(report.reportMarkdown, MAX_LONG_SECTION_CHARS),
    );
  }

  return lines.join("\n");
}

function buildResearchSection(
  reports: Awaited<ReturnType<typeof fetchResearchReports>>,
) {
  const hasDeepSearch = reports.some((report) => report.fullReport?.trim());
  if (!hasDeepSearch) return null;

  const lines = ["### Research Results"];
  for (const report of reports) {
    if (!report.fullReport?.trim()) continue;
    lines.push(
      "",
      `#### Deep Search: ${sanitizeText(report.userQuery)} (${formatDateLabel(report.completedAt ?? report.createdAt)})`,
      `Citations: ${report.citationCount}.`,
    );
    appendNamedValue(lines, "Biomarker context", [report.biomarkerContext]);
    lines.push("", truncateText(report.fullReport, MAX_LONG_SECTION_CHARS));
  }

  return lines.join("\n");
}

function appendNamedValue(
  lines: string[],
  label: string,
  candidates: Array<string | null | undefined>,
) {
  const value = candidates.find((candidate) => Boolean(candidate?.trim()));
  if (!value) return;
  lines.push(`- ${label}: ${truncateText(value, MAX_MEDIUM_SECTION_CHARS)}`);
}

function appendList(lines: string[], label: string, items: string[]) {
  if (items.length === 0) return;
  lines.push(`- ${label}: ${items.map(sanitizeText).join("; ")}`);
}

function appendIndentedValue(
  lines: string[],
  label: string,
  value: string | null | undefined,
) {
  if (!value?.trim()) return;
  lines.push(`  ${label}: ${truncateText(value, MAX_MEDIUM_SECTION_CHARS)}`);
}

function appendIndentedList(lines: string[], label: string, items: string[]) {
  if (items.length === 0) return;
  lines.push(`  ${label}: ${items.map(sanitizeText).join("; ")}`);
}

function safeParseJson(value: string | null | undefined): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function parseStringArray(value: string | null | undefined): string[] {
  const parsed = safeParseJson(value);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item) => {
      if (typeof item === "string") return item;
      if (isRecord(item)) return compactJson(item, 300);
      return null;
    })
    .filter((item): item is string => Boolean(item?.trim()));
}

function redactSecondOpinion(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactSecondOpinion);
  if (!isRecord(value)) return value;

  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key.toLowerCase() !== "candidassessment")
      .map(([key, entry]) => [key, redactSecondOpinion(entry)]),
  );
}

function getString(
  record: Record<string, unknown> | null,
  key: string,
): string | null {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value : null;
}

function getNumber(
  record: Record<string, unknown> | null,
  key: string,
): number | null {
  const value = record?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function getStringList(
  record: Record<string, unknown> | null,
  key: string,
): string[] {
  const value = record?.[key];
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") return item;
      if (isRecord(item)) return compactJson(item, 300);
      return null;
    })
    .filter((item): item is string => Boolean(item?.trim()));
}

function compactJson(value: unknown, maxChars: number): string {
  return truncateText(JSON.stringify(value, null, 2), maxChars);
}

function truncateText(value: string | null | undefined, maxChars: number) {
  const text = sanitizeText(value);
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars).trimEnd()}\n[truncated]`;
}

function sanitizeText(value: string | null | undefined) {
  return (value ?? "").replace(/\r\n?/g, "\n").trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
