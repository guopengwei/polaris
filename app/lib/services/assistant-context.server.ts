import { and, desc, eq, inArray } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import type * as databaseSchema from "~/lib/database/schema";
import {
  clinicalTrialMatches,
  deepResearchRequests,
  deepResearchSections,
  deepResearchTrials,
  deepSearchReports,
  guidelineAnalysisRuns,
  molecularTumorBoardReports,
  secondOpinionReports,
} from "~/lib/database/schema";

type PolarisDb = DrizzleD1Database<typeof databaseSchema>;

const MAX_GUIDELINE_REPORTS = 3;
const MAX_SECOND_OPINIONS = 3;
const MAX_TRIAL_MATCHES = 8;
const MAX_MOLECULAR_REPORTS = 2;
const MAX_RESEARCH_REPORTS = 3;
const MAX_DEEP_RESEARCH_REQUESTS = 2;
const MAX_LONG_SECTION_CHARS = 2_400;
const MAX_MEDIUM_SECTION_CHARS = 1_200;

export async function buildAssistantSupplementalContext(
  db: PolarisDb,
  patientId: string,
): Promise<string> {
  const [
    guidelines,
    secondOpinions,
    trialMatches,
    molecularReports,
    researchReports,
    deepResearch,
  ] = await Promise.all([
    fetchGuidelineReports(db, patientId),
    fetchSecondOpinions(db, patientId),
    fetchTrialMatches(db, patientId),
    fetchMolecularReports(db, patientId),
    fetchResearchReports(db, patientId),
    fetchDeepResearch(db, patientId),
  ]);

  const sections = [
    buildGuidelineSection(guidelines),
    buildSecondOpinionSection(secondOpinions),
    buildTrialSearchSection(trialMatches),
    buildMolecularSection(molecularReports),
    buildResearchSection(researchReports, deepResearch),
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

function fetchGuidelineReports(db: PolarisDb, patientId: string) {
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
      ),
    )
    .orderBy(desc(guidelineAnalysisRuns.generatedAt))
    .limit(MAX_GUIDELINE_REPORTS);
}

function fetchSecondOpinions(db: PolarisDb, patientId: string) {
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
      ),
    )
    .orderBy(desc(secondOpinionReports.generatedAt))
    .limit(MAX_SECOND_OPINIONS);
}

function fetchTrialMatches(db: PolarisDb, patientId: string) {
  return db
    .select({
      nctId: clinicalTrialMatches.nctId,
      trialTitle: clinicalTrialMatches.trialTitle,
      phase: clinicalTrialMatches.phase,
      trialStatus: clinicalTrialMatches.trialStatus,
      sponsor: clinicalTrialMatches.sponsor,
      location: clinicalTrialMatches.location,
      decision: clinicalTrialMatches.decision,
      rankingScore: clinicalTrialMatches.rankingScore,
      rationale: clinicalTrialMatches.rationale,
      matchedCriteria: clinicalTrialMatches.matchedCriteria,
      missingInformation: clinicalTrialMatches.missingInformation,
      matchedAt: clinicalTrialMatches.matchedAt,
    })
    .from(clinicalTrialMatches)
    .where(eq(clinicalTrialMatches.patientId, patientId))
    .orderBy(
      desc(clinicalTrialMatches.rankingScore),
      desc(clinicalTrialMatches.matchedAt),
    )
    .limit(MAX_TRIAL_MATCHES);
}

function fetchMolecularReports(db: PolarisDb, patientId: string) {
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
      ),
    )
    .orderBy(
      desc(molecularTumorBoardReports.completedAt),
      desc(molecularTumorBoardReports.updatedAt),
    )
    .limit(MAX_MOLECULAR_REPORTS);
}

function fetchResearchReports(db: PolarisDb, patientId: string) {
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
    .where(
      and(
        eq(deepSearchReports.patientId, patientId),
        eq(deepSearchReports.status, "completed"),
      ),
    )
    .orderBy(
      desc(deepSearchReports.completedAt),
      desc(deepSearchReports.createdAt),
    )
    .limit(MAX_RESEARCH_REPORTS);
}

async function fetchDeepResearch(db: PolarisDb, patientId: string) {
  const requests = await db
    .select({
      id: deepResearchRequests.id,
      topic: deepResearchRequests.topic,
      totalRounds: deepResearchRequests.totalRounds,
      completedAt: deepResearchRequests.completedAt,
      updatedAt: deepResearchRequests.updatedAt,
    })
    .from(deepResearchRequests)
    .where(
      and(
        eq(deepResearchRequests.patientId, patientId),
        eq(deepResearchRequests.status, "completed"),
      ),
    )
    .orderBy(
      desc(deepResearchRequests.completedAt),
      desc(deepResearchRequests.updatedAt),
    )
    .limit(MAX_DEEP_RESEARCH_REQUESTS);

  const requestIds = requests.map((request) => request.id);
  if (requestIds.length === 0) {
    return {
      requests,
      sectionsByRequest: new Map(),
      trialsByRequest: new Map(),
    };
  }

  const [sections, trials] = await Promise.all([
    db
      .select({
        requestId: deepResearchSections.requestId,
        title: deepResearchSections.title,
        content: deepResearchSections.content,
        ordering: deepResearchSections.ordering,
      })
      .from(deepResearchSections)
      .where(inArray(deepResearchSections.requestId, requestIds))
      .orderBy(deepResearchSections.ordering),
    db
      .select({
        requestId: deepResearchTrials.requestId,
        nctId: deepResearchTrials.nctId,
        title: deepResearchTrials.title,
        phase: deepResearchTrials.phase,
        status: deepResearchTrials.status,
        matchLevel: deepResearchTrials.matchLevel,
        rationale: deepResearchTrials.rationale,
      })
      .from(deepResearchTrials)
      .where(inArray(deepResearchTrials.requestId, requestIds))
      .orderBy(desc(deepResearchTrials.createdAt)),
  ]);

  return {
    requests,
    sectionsByRequest: groupBy(sections, (section) => section.requestId),
    trialsByRequest: groupBy(trials, (trial) => trial.requestId),
  };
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
      match.trialStatus,
      match.sponsor,
      match.location,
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
      parseStringArray(match.matchedCriteria),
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
  deepResearch: Awaited<ReturnType<typeof fetchDeepResearch>>,
) {
  const hasDeepSearch = reports.some((report) => report.fullReport?.trim());
  const hasDeepResearch = deepResearch.requests.length > 0;
  if (!hasDeepSearch && !hasDeepResearch) return null;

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

  for (const request of deepResearch.requests) {
    const sections = deepResearch.sectionsByRequest.get(request.id) ?? [];
    const trials = deepResearch.trialsByRequest.get(request.id) ?? [];
    lines.push(
      "",
      `#### Deep Research: ${sanitizeText(request.topic ?? "Untitled research request")} (${formatDateLabel(request.completedAt ?? request.updatedAt)})`,
      `Rounds completed: ${request.totalRounds}.`,
    );
    for (const section of sections.slice(0, 4)) {
      appendNamedValue(lines, section.title, [
        truncateText(section.content, MAX_MEDIUM_SECTION_CHARS),
      ]);
    }
    if (trials.length > 0) {
      lines.push("Related trials:");
      for (const trial of trials.slice(0, 5)) {
        lines.push(
          `- ${trial.nctId}: ${sanitizeText(trial.title)} (${[trial.phase, trial.status, trial.matchLevel].filter(Boolean).join("; ") || "details unavailable"})`,
        );
        appendIndentedValue(lines, "Rationale", trial.rationale);
      }
    }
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

function formatDateLabel(value: Date | number | string | null | undefined) {
  const iso = toIsoString(value);
  return iso ?? "date unavailable";
}

function toIsoString(value: Date | number | string | null | undefined) {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? value : new Date(parsed).toISOString();
}

function groupBy<T, K>(items: T[], keyForItem: (item: T) => K) {
  const grouped = new Map<K, T[]>();
  for (const item of items) {
    const key = keyForItem(item);
    const bucket = grouped.get(key);
    if (bucket) {
      bucket.push(item);
    } else {
      grouped.set(key, [item]);
    }
  }
  return grouped;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
