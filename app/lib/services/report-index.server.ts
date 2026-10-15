import { and, count, desc, eq, gte, inArray, lte } from "drizzle-orm";
import { getActiveReleaseSet } from "~/lib/case-refresh/release";
import { db } from "~/lib/database/db.server";
import {
  deepSearchReports,
  guidelineAnalysisRuns,
  molecularTumorBoardReports,
  patientAnalysisState,
  patientSnapshotHeads,
  secondOpinionReports,
  trialMatchingJobs,
  trialSearchPdfs,
  user,
} from "~/lib/database/schema";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import { patientRoutes, supportPatientRoutes, withQuery } from "~/lib/routes";
import { getLatestPatientSnapshot } from "./patient-snapshot-read.server";

export const REPORT_FAMILIES = [
  "guideline",
  "trial-candidate",
  "second-opinion",
  "deep-search",
  "molecular-tumor-board",
] as const;

export type ReportFamily = (typeof REPORT_FAMILIES)[number];
export type ReportIndexStatus =
  | "not-started"
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "excluded";

export type ReportFamilySummary = {
  family: ReportFamily;
  latestStatus: ReportIndexStatus;
  updatedAt: string | null;
  effectiveLanguage: string | null;
  snapshotFreshness: "current" | "stale" | "unavailable";
  latestDestination: string;
  failureText: string | null;
};

export type ReportArtifactSummary = {
  artifactId: string;
  family: ReportFamily;
  patient: { id: string; name: string } | null;
  generatedAt: string;
  effectiveLanguage: string | null;
  snapshotReference: string | null;
  snapshotFreshness: "current" | "stale" | "unavailable";
  pdfAvailable: boolean;
  destination: string;
};

export type ReportIndexResult = {
  families: ReportFamilySummary[];
  artifacts: ReportArtifactSummary[];
  page: number;
  pageSize: number;
  total: number;
};

type ReportIndexScope = "patient" | "support";

type GetReportIndexArgs = {
  patientIds: string[];
  scope: ReportIndexScope;
  family?: ReportFamily | null;
  from?: Date | null;
  to?: Date | null;
  page?: number;
  pageSize?: number;
};

type NormalizedRow = {
  artifactId: string;
  patientId: string;
  family: ReportFamily;
  status: ReportIndexStatus;
  generatedAt: Date;
  updatedAt: Date;
  language: string | null;
  snapshotId: string | null;
  pdfAvailable: boolean;
  failureText: string | null;
};

const EARLIEST_PLAUSIBLE_REPORT_TIME = Date.UTC(2020, 0, 1);
const LATEST_PLAUSIBLE_REPORT_TIME = Date.UTC(2100, 0, 1);

function normalizeReportDate(value: Date): Date {
  const timestamp = value.getTime();
  if (
    !Number.isFinite(timestamp) ||
    timestamp <= LATEST_PLAUSIBLE_REPORT_TIME
  ) {
    return value;
  }

  const timestampFromMicroseconds = Math.trunc(timestamp / 1000);
  if (
    timestampFromMicroseconds >= EARLIEST_PLAUSIBLE_REPORT_TIME &&
    timestampFromMicroseconds <= LATEST_PLAUSIBLE_REPORT_TIME
  ) {
    return new Date(timestampFromMicroseconds);
  }

  return value;
}

export async function getReportIndex({
  patientIds,
  scope,
  family,
  from,
  to,
  page = 1,
  pageSize = 20,
}: GetReportIndexArgs): Promise<ReportIndexResult> {
  const uniquePatientIds = Array.from(new Set(patientIds));
  if (uniquePatientIds.length === 0) {
    return emptyResult(pageSize);
  }

  const safePageSize = Math.max(1, Math.min(pageSize, 50));
  const countFor = async (
    reportFamily: ReportFamily,
    query: Promise<Array<{ count: number }>>,
  ) =>
    !family || family === reportFamily
      ? Number((await query)[0]?.count ?? 0)
      : 0;
  const counts = await Promise.all([
    countFor(
      "guideline",
      db
        .select({ count: count() })
        .from(guidelineAnalysisRuns)
        .where(
          and(
            inArray(guidelineAnalysisRuns.patientId, uniquePatientIds),
            eq(guidelineAnalysisRuns.status, "completed"),
            from ? gte(guidelineAnalysisRuns.generatedAt, from) : undefined,
            to ? lte(guidelineAnalysisRuns.generatedAt, to) : undefined,
          ),
        ),
    ),
    countFor(
      "trial-candidate",
      db
        .select({ count: count() })
        .from(trialMatchingJobs)
        .where(
          and(
            inArray(trialMatchingJobs.patientId, uniquePatientIds),
            eq(trialMatchingJobs.status, "completed"),
            from ? gte(trialMatchingJobs.completedAt, from) : undefined,
            to ? lte(trialMatchingJobs.completedAt, to) : undefined,
          ),
        ),
    ),
    countFor(
      "second-opinion",
      db
        .select({ count: count() })
        .from(secondOpinionReports)
        .where(
          and(
            inArray(secondOpinionReports.patientId, uniquePatientIds),
            eq(secondOpinionReports.status, "completed"),
            from ? gte(secondOpinionReports.generatedAt, from) : undefined,
            to ? lte(secondOpinionReports.generatedAt, to) : undefined,
          ),
        ),
    ),
    countFor(
      "deep-search",
      db
        .select({ count: count() })
        .from(deepSearchReports)
        .where(
          and(
            inArray(deepSearchReports.patientId, uniquePatientIds),
            eq(deepSearchReports.status, "completed"),
            from ? gte(deepSearchReports.completedAt, from) : undefined,
            to ? lte(deepSearchReports.completedAt, to) : undefined,
          ),
        ),
    ),
    countFor(
      "molecular-tumor-board",
      db
        .select({ count: count() })
        .from(molecularTumorBoardReports)
        .where(
          and(
            inArray(molecularTumorBoardReports.patientId, uniquePatientIds),
            eq(molecularTumorBoardReports.status, "completed"),
            from
              ? gte(molecularTumorBoardReports.completedAt, from)
              : undefined,
            to ? lte(molecularTumorBoardReports.completedAt, to) : undefined,
          ),
        ),
    ),
  ]);
  const total = counts.reduce((sum, value) => sum + value, 0);
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const offset = (safePage - 1) * safePageSize;
  const windowSize = offset + safePageSize;

  const [guidelines, trials, secondOpinions, deepSearches, tumorBoards] =
    await Promise.all([
      db
        .select({
          id: guidelineAnalysisRuns.id,
          patientId: guidelineAnalysisRuns.patientId,
          status: guidelineAnalysisRuns.status,
          generatedAt: guidelineAnalysisRuns.generatedAt,
          updatedAt: guidelineAnalysisRuns.updatedAt,
          language: guidelineAnalysisRuns.language,
          snapshotId: guidelineAnalysisRuns.snapshotId,
          pdfKey: guidelineAnalysisRuns.pdfKey,
        })
        .from(guidelineAnalysisRuns)
        .where(
          and(
            inArray(guidelineAnalysisRuns.patientId, uniquePatientIds),
            eq(guidelineAnalysisRuns.status, "completed"),
            from ? gte(guidelineAnalysisRuns.generatedAt, from) : undefined,
            to ? lte(guidelineAnalysisRuns.generatedAt, to) : undefined,
          ),
        )
        .orderBy(desc(guidelineAnalysisRuns.generatedAt))
        .limit(windowSize),
      db
        .select({
          id: trialMatchingJobs.id,
          patientId: trialMatchingJobs.patientId,
          status: trialMatchingJobs.status,
          completedAt: trialMatchingJobs.completedAt,
          createdAt: trialMatchingJobs.createdAt,
          updatedAt: trialMatchingJobs.updatedAt,
          language: trialMatchingJobs.language,
          snapshotId: trialMatchingJobs.snapshotId,
          lastError: trialMatchingJobs.lastError,
        })
        .from(trialMatchingJobs)
        .where(
          and(
            inArray(trialMatchingJobs.patientId, uniquePatientIds),
            eq(trialMatchingJobs.status, "completed"),
            from ? gte(trialMatchingJobs.completedAt, from) : undefined,
            to ? lte(trialMatchingJobs.completedAt, to) : undefined,
          ),
        )
        .orderBy(desc(trialMatchingJobs.completedAt))
        .limit(windowSize),
      db
        .select({
          id: secondOpinionReports.id,
          patientId: secondOpinionReports.patientId,
          status: secondOpinionReports.status,
          generatedAt: secondOpinionReports.generatedAt,
          updatedAt: secondOpinionReports.updatedAt,
          language: secondOpinionReports.language,
          pdfKey: secondOpinionReports.pdfKey,
          snapshotId: guidelineAnalysisRuns.snapshotId,
        })
        .from(secondOpinionReports)
        .leftJoin(
          guidelineAnalysisRuns,
          eq(secondOpinionReports.analysisRunId, guidelineAnalysisRuns.id),
        )
        .where(
          and(
            inArray(secondOpinionReports.patientId, uniquePatientIds),
            eq(secondOpinionReports.status, "completed"),
            from ? gte(secondOpinionReports.generatedAt, from) : undefined,
            to ? lte(secondOpinionReports.generatedAt, to) : undefined,
          ),
        )
        .orderBy(desc(secondOpinionReports.generatedAt))
        .limit(windowSize),
      db
        .select({
          id: deepSearchReports.id,
          patientId: deepSearchReports.patientId,
          status: deepSearchReports.status,
          completedAt: deepSearchReports.completedAt,
          createdAt: deepSearchReports.createdAt,
          updatedAt: deepSearchReports.updatedAt,
          reportManifest: deepSearchReports.reportManifest,
          patientSnapshotId: deepSearchReports.patientSnapshotId,
          pdfKey: deepSearchReports.pdfKey,
        })
        .from(deepSearchReports)
        .where(
          and(
            inArray(deepSearchReports.patientId, uniquePatientIds),
            eq(deepSearchReports.status, "completed"),
            from ? gte(deepSearchReports.completedAt, from) : undefined,
            to ? lte(deepSearchReports.completedAt, to) : undefined,
          ),
        )
        .orderBy(desc(deepSearchReports.completedAt))
        .limit(windowSize),
      db
        .select({
          id: molecularTumorBoardReports.id,
          patientId: molecularTumorBoardReports.patientId,
          status: molecularTumorBoardReports.status,
          completedAt: molecularTumorBoardReports.completedAt,
          createdAt: molecularTumorBoardReports.createdAt,
          updatedAt: molecularTumorBoardReports.updatedAt,
          language: molecularTumorBoardReports.language,
          pdfKey: molecularTumorBoardReports.pdfKey,
          lastError: molecularTumorBoardReports.lastError,
        })
        .from(molecularTumorBoardReports)
        .where(
          and(
            inArray(molecularTumorBoardReports.patientId, uniquePatientIds),
            eq(molecularTumorBoardReports.status, "completed"),
            from
              ? gte(molecularTumorBoardReports.completedAt, from)
              : undefined,
            to ? lte(molecularTumorBoardReports.completedAt, to) : undefined,
          ),
        )
        .orderBy(desc(molecularTumorBoardReports.completedAt))
        .limit(windowSize),
    ]);

  const trialPdfRows =
    trials.length === 0
      ? []
      : await db
          .select({
            id: trialSearchPdfs.id,
            pdfKey: trialSearchPdfs.pdfKey,
          })
          .from(trialSearchPdfs)
          .where(
            inArray(
              trialSearchPdfs.id,
              trials.map((row) => row.id),
            ),
          )
          .limit(windowSize);
  const trialPdfKeys = new Map(
    trialPdfRows.map((row) => [row.id, row.pdfKey] as const),
  );

  const rows: NormalizedRow[] = [
    ...guidelines.map((row) => ({
      artifactId: row.id,
      patientId: row.patientId,
      family: "guideline" as const,
      status: normalizeStatus(row.status),
      generatedAt: normalizeReportDate(row.generatedAt),
      updatedAt: normalizeReportDate(row.updatedAt),
      language: row.language,
      snapshotId: row.snapshotId,
      pdfAvailable:
        resolveReportPdfState({
          exists: true,
          reportStatus: row.status,
          pdfKey: row.pdfKey,
        }) === "ready",
      failureText: row.status === "failed" ? "report_generation_failed" : null,
    })),
    ...trials.map((row) => ({
      artifactId: row.id,
      patientId: row.patientId,
      family: "trial-candidate" as const,
      status: normalizeStatus(row.status),
      generatedAt: normalizeReportDate(row.completedAt ?? row.createdAt),
      updatedAt: normalizeReportDate(row.updatedAt),
      language: row.language,
      snapshotId: row.snapshotId,
      pdfAvailable:
        resolveReportPdfState({
          exists: true,
          reportStatus: row.status,
          pdfKey: trialPdfKeys.get(row.id),
        }) === "ready",
      failureText:
        row.status === "failed" ? recoverableFailure(row.lastError) : null,
    })),
    ...secondOpinions.map(({ snapshotId, ...report }) => ({
      artifactId: report.id,
      patientId: report.patientId,
      family: "second-opinion" as const,
      status: normalizeStatus(report.status),
      generatedAt: normalizeReportDate(report.generatedAt),
      updatedAt: normalizeReportDate(report.updatedAt),
      language: report.language,
      snapshotId,
      pdfAvailable:
        resolveReportPdfState({
          exists: true,
          reportStatus: report.status,
          pdfKey: report.pdfKey,
        }) === "ready",
      failureText:
        report.status === "failed" ? "report_generation_failed" : null,
    })),
    ...deepSearches.map((row) => ({
      artifactId: row.id,
      patientId: row.patientId,
      family: "deep-search" as const,
      status: normalizeStatus(row.status),
      generatedAt: normalizeReportDate(row.completedAt ?? row.createdAt),
      updatedAt: normalizeReportDate(row.updatedAt),
      language: readManifestLanguage(row.reportManifest),
      snapshotId: row.patientSnapshotId,
      pdfAvailable:
        resolveReportPdfState({
          exists: true,
          reportStatus: row.status,
          pdfKey: row.pdfKey,
        }) === "ready",
      failureText: row.status === "failed" ? "report_generation_failed" : null,
    })),
    ...tumorBoards.map((row) => ({
      artifactId: row.id,
      patientId: row.patientId,
      family: "molecular-tumor-board" as const,
      status: normalizeStatus(row.status),
      generatedAt: normalizeReportDate(row.completedAt ?? row.createdAt),
      updatedAt: normalizeReportDate(row.updatedAt),
      language: row.language,
      snapshotId: null,
      pdfAvailable:
        resolveReportPdfState({
          exists: true,
          reportStatus: row.status,
          pdfKey: row.pdfKey,
        }) === "ready",
      failureText:
        row.status === "failed" ? recoverableFailure(row.lastError) : null,
    })),
  ];

  const latestSnapshots = await getLatestSnapshots(uniquePatientIds);
  const [analysisStates, activeRelease] = await Promise.all([
    db
      .select()
      .from(patientAnalysisState)
      .where(inArray(patientAnalysisState.patientId, uniquePatientIds)),
    getActiveReleaseSet(db),
  ]);
  const analysisStateByFamily = new Map(
    analysisStates.map((state) => [
      `${state.patientId}:${toAnalysisFamily(state.reportFamily)}`,
      state,
    ]),
  );
  const patientNames = await getPatientNames(uniquePatientIds);
  const latestFamilyRows = await getLatestReportFamilyRows(uniquePatientIds);
  const sortedRows = rows.sort(
    (left, right) => right.updatedAt.getTime() - left.updatedAt.getTime(),
  );
  const families = REPORT_FAMILIES.map((reportFamily) => {
    const latest = latestFamilyRows.find((row) => row.family === reportFamily);
    return latest
      ? withProjectedFreshness(
          toFamilySummary(latest, latestSnapshots, scope),
          latest,
          analysisStateByFamily,
          latestSnapshots,
          activeRelease?.release.id ?? null,
        )
      : emptyFamilySummary(reportFamily, uniquePatientIds[0] ?? "", scope);
  });

  const completed = sortedRows
    .filter(
      (row) =>
        row.status === "completed" &&
        (!family || row.family === family) &&
        (!from || row.generatedAt >= from) &&
        (!to || row.generatedAt <= to),
    )
    .sort((left, right) => {
      const time = right.generatedAt.getTime() - left.generatedAt.getTime();
      return (
        time ||
        left.family.localeCompare(right.family) ||
        left.artifactId.localeCompare(right.artifactId)
      );
    });
  const artifacts = completed
    .slice(offset, offset + safePageSize)
    .map((row) =>
      withProjectedFreshness(
        toArtifactSummary(row, latestSnapshots, patientNames, scope),
        row,
        analysisStateByFamily,
        latestSnapshots,
        activeRelease?.release.id ?? null,
      ),
    );

  return { families, artifacts, page: safePage, pageSize: safePageSize, total };
}

function toAnalysisFamily(reportFamily: string): ReportFamily | null {
  switch (reportFamily) {
    case "guideline_analysis":
      return "guideline";
    case "trial_candidate_assessment":
      return "trial-candidate";
    case "second_opinion":
      return "second-opinion";
    case "deep_search":
      return "deep-search";
    case "molecular_tumor_board":
      return "molecular-tumor-board";
    default:
      return null;
  }
}

function withProjectedFreshness<
  T extends { snapshotFreshness: "current" | "stale" | "unavailable" },
>(
  value: T,
  row: Pick<NormalizedRow, "artifactId" | "family" | "patientId">,
  states: Map<string, typeof patientAnalysisState.$inferSelect>,
  snapshots: Map<string, string>,
  activeReleaseSetId: string | null,
): T {
  const state = states.get(`${row.patientId}:${row.family}`);
  if (state?.currentness === "excluded") {
    return {
      ...value,
      ...("latestStatus" in value
        ? { latestStatus: "excluded" as const, failureText: null }
        : {}),
      snapshotFreshness: "stale",
    };
  }
  if (!activeReleaseSetId) return value;
  const current =
    state?.currentness === "current" &&
    state.artifactId === row.artifactId &&
    state.snapshotId === snapshots.get(row.patientId) &&
    state.releaseSetId === activeReleaseSetId;
  return { ...value, snapshotFreshness: current ? "current" : "stale" };
}

async function getLatestReportFamilyRows(
  patientIds: string[],
): Promise<NormalizedRow[]> {
  const [guidelines, trials, secondOpinions, deepSearches, tumorBoards] =
    await Promise.all([
      db
        .select({
          id: guidelineAnalysisRuns.id,
          patientId: guidelineAnalysisRuns.patientId,
          status: guidelineAnalysisRuns.status,
          generatedAt: guidelineAnalysisRuns.generatedAt,
          updatedAt: guidelineAnalysisRuns.updatedAt,
          language: guidelineAnalysisRuns.language,
          snapshotId: guidelineAnalysisRuns.snapshotId,
          pdfKey: guidelineAnalysisRuns.pdfKey,
        })
        .from(guidelineAnalysisRuns)
        .where(inArray(guidelineAnalysisRuns.patientId, patientIds))
        .orderBy(desc(guidelineAnalysisRuns.updatedAt))
        .limit(10),
      db
        .select({
          id: trialMatchingJobs.id,
          patientId: trialMatchingJobs.patientId,
          status: trialMatchingJobs.status,
          completedAt: trialMatchingJobs.completedAt,
          createdAt: trialMatchingJobs.createdAt,
          updatedAt: trialMatchingJobs.updatedAt,
          language: trialMatchingJobs.language,
          snapshotId: trialMatchingJobs.snapshotId,
          lastError: trialMatchingJobs.lastError,
        })
        .from(trialMatchingJobs)
        .where(inArray(trialMatchingJobs.patientId, patientIds))
        .orderBy(desc(trialMatchingJobs.updatedAt))
        .limit(10),
      db
        .select({
          id: secondOpinionReports.id,
          patientId: secondOpinionReports.patientId,
          status: secondOpinionReports.status,
          generatedAt: secondOpinionReports.generatedAt,
          updatedAt: secondOpinionReports.updatedAt,
          language: secondOpinionReports.language,
          pdfKey: secondOpinionReports.pdfKey,
          snapshotId: guidelineAnalysisRuns.snapshotId,
        })
        .from(secondOpinionReports)
        .leftJoin(
          guidelineAnalysisRuns,
          eq(secondOpinionReports.analysisRunId, guidelineAnalysisRuns.id),
        )
        .where(inArray(secondOpinionReports.patientId, patientIds))
        .orderBy(desc(secondOpinionReports.updatedAt))
        .limit(10),
      db
        .select({
          id: deepSearchReports.id,
          patientId: deepSearchReports.patientId,
          status: deepSearchReports.status,
          completedAt: deepSearchReports.completedAt,
          createdAt: deepSearchReports.createdAt,
          updatedAt: deepSearchReports.updatedAt,
          reportManifest: deepSearchReports.reportManifest,
          patientSnapshotId: deepSearchReports.patientSnapshotId,
          pdfKey: deepSearchReports.pdfKey,
        })
        .from(deepSearchReports)
        .where(inArray(deepSearchReports.patientId, patientIds))
        .orderBy(desc(deepSearchReports.updatedAt))
        .limit(10),
      db
        .select({
          id: molecularTumorBoardReports.id,
          patientId: molecularTumorBoardReports.patientId,
          status: molecularTumorBoardReports.status,
          completedAt: molecularTumorBoardReports.completedAt,
          createdAt: molecularTumorBoardReports.createdAt,
          updatedAt: molecularTumorBoardReports.updatedAt,
          language: molecularTumorBoardReports.language,
          pdfKey: molecularTumorBoardReports.pdfKey,
          lastError: molecularTumorBoardReports.lastError,
        })
        .from(molecularTumorBoardReports)
        .where(inArray(molecularTumorBoardReports.patientId, patientIds))
        .orderBy(desc(molecularTumorBoardReports.updatedAt))
        .limit(10),
    ]);
  const trialPdfs =
    trials.length > 0
      ? await db
          .select({ id: trialSearchPdfs.id, pdfKey: trialSearchPdfs.pdfKey })
          .from(trialSearchPdfs)
          .where(
            inArray(
              trialSearchPdfs.id,
              trials.map((row) => row.id),
            ),
          )
          .limit(10)
      : [];
  const trialPdfKeys = new Map(
    trialPdfs.map((row) => [row.id, row.pdfKey] as const),
  );

  const normalized: NormalizedRow[] = [
    ...guidelines.map((row) => ({
      artifactId: row.id,
      patientId: row.patientId,
      family: "guideline" as const,
      status: normalizeStatus(row.status),
      generatedAt: normalizeReportDate(row.generatedAt),
      updatedAt: normalizeReportDate(row.updatedAt),
      language: row.language,
      snapshotId: row.snapshotId,
      pdfAvailable:
        resolveReportPdfState({
          reportStatus: row.status,
          pdfKey: row.pdfKey,
        }) === "ready",
      failureText: row.status === "failed" ? "report_generation_failed" : null,
    })),
    ...trials.map((row) => ({
      artifactId: row.id,
      patientId: row.patientId,
      family: "trial-candidate" as const,
      status: normalizeStatus(row.status),
      generatedAt: normalizeReportDate(row.completedAt ?? row.createdAt),
      updatedAt: normalizeReportDate(row.updatedAt),
      language: row.language,
      snapshotId: row.snapshotId,
      pdfAvailable:
        resolveReportPdfState({
          reportStatus: row.status,
          pdfKey: trialPdfKeys.get(row.id),
        }) === "ready",
      failureText:
        row.status === "failed" ? recoverableFailure(row.lastError) : null,
    })),
    ...secondOpinions.map((row) => ({
      artifactId: row.id,
      patientId: row.patientId,
      family: "second-opinion" as const,
      status: normalizeStatus(row.status),
      generatedAt: normalizeReportDate(row.generatedAt),
      updatedAt: normalizeReportDate(row.updatedAt),
      language: row.language,
      snapshotId: row.snapshotId,
      pdfAvailable:
        resolveReportPdfState({
          reportStatus: row.status,
          pdfKey: row.pdfKey,
        }) === "ready",
      failureText: row.status === "failed" ? "report_generation_failed" : null,
    })),
    ...deepSearches.map((row) => ({
      artifactId: row.id,
      patientId: row.patientId,
      family: "deep-search" as const,
      status: normalizeStatus(row.status),
      generatedAt: normalizeReportDate(row.completedAt ?? row.createdAt),
      updatedAt: normalizeReportDate(row.updatedAt),
      language: readManifestLanguage(row.reportManifest),
      snapshotId: row.patientSnapshotId,
      pdfAvailable:
        resolveReportPdfState({
          reportStatus: row.status,
          pdfKey: row.pdfKey,
        }) === "ready",
      failureText: row.status === "failed" ? "report_generation_failed" : null,
    })),
    ...tumorBoards.map((row) => ({
      artifactId: row.id,
      patientId: row.patientId,
      family: "molecular-tumor-board" as const,
      status: normalizeStatus(row.status),
      generatedAt: normalizeReportDate(row.completedAt ?? row.createdAt),
      updatedAt: normalizeReportDate(row.updatedAt),
      language: row.language,
      snapshotId: null,
      pdfAvailable:
        resolveReportPdfState({
          reportStatus: row.status,
          pdfKey: row.pdfKey,
        }) === "ready",
      failureText:
        row.status === "failed" ? recoverableFailure(row.lastError) : null,
    })),
  ];
  return normalized.sort(
    (left, right) =>
      left.family.localeCompare(right.family) ||
      right.updatedAt.getTime() - left.updatedAt.getTime() ||
      left.artifactId.localeCompare(right.artifactId),
  );
}

function emptyResult(pageSize: number): ReportIndexResult {
  return { families: [], artifacts: [], page: 1, pageSize, total: 0 };
}

function normalizeStatus(status: string): ReportIndexStatus {
  if (status === "completed") return "completed";
  if (status === "failed") return "failed";
  if (status === "processing") return "processing";
  return "pending";
}

function recoverableFailure(value: string | null) {
  return value
    ? "report_generation_failed_retry_available"
    : "report_generation_failed";
}

function readManifestLanguage(manifest: string | null) {
  if (!manifest) return null;
  try {
    const parsed = JSON.parse(manifest) as Record<string, unknown>;
    const language = parsed.effectiveLanguage ?? parsed.language;
    return typeof language === "string" ? language : null;
  } catch {
    return null;
  }
}

async function getLatestSnapshots(patientIds: string[]) {
  const result = new Map<string, string>();
  for (let offset = 0; offset < patientIds.length; offset += 90) {
    const ids = patientIds.slice(offset, offset + 90);
    const heads = await db
      .select()
      .from(patientSnapshotHeads)
      .where(inArray(patientSnapshotHeads.patientId, ids));
    for (const head of heads)
      if (head.snapshotId) result.set(head.patientId, head.snapshotId);
    for (const id of ids)
      if (!result.has(id)) {
        const snapshot = await getLatestPatientSnapshot(db, id);
        if (snapshot) result.set(id, snapshot.id);
      }
  }
  return result;
}

async function getPatientNames(patientIds: string[]) {
  const rows = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .where(inArray(user.id, patientIds));
  return new Map(rows.map((row) => [row.id, row.name ?? row.email]));
}

function freshness(row: NormalizedRow, latestSnapshots: Map<string, string>) {
  if (!row.snapshotId) return "unavailable" as const;
  return latestSnapshots.get(row.patientId) === row.snapshotId
    ? ("current" as const)
    : ("stale" as const);
}

function toFamilySummary(
  row: NormalizedRow,
  snapshots: Map<string, string>,
  scope: ReportIndexScope,
): ReportFamilySummary {
  return {
    family: row.family,
    latestStatus: row.status,
    updatedAt: row.updatedAt.toISOString(),
    effectiveLanguage: row.language,
    snapshotFreshness: freshness(row, snapshots),
    latestDestination: destination(row, scope),
    failureText: row.failureText,
  };
}

function emptyFamilySummary(
  family: ReportFamily,
  patientId: string,
  scope: ReportIndexScope,
): ReportFamilySummary {
  const row = {
    artifactId: "",
    patientId,
    family,
  } as NormalizedRow;
  return {
    family,
    latestStatus: "not-started",
    updatedAt: null,
    effectiveLanguage: null,
    snapshotFreshness: "unavailable",
    latestDestination: destination(row, scope),
    failureText: null,
  };
}

function toArtifactSummary(
  row: NormalizedRow,
  snapshots: Map<string, string>,
  names: Map<string, string>,
  scope: ReportIndexScope,
): ReportArtifactSummary {
  return {
    artifactId: row.artifactId,
    family: row.family,
    patient: names.get(row.patientId)
      ? { id: row.patientId, name: names.get(row.patientId) ?? "" }
      : null,
    generatedAt: row.generatedAt.toISOString(),
    effectiveLanguage: row.language,
    snapshotReference: row.snapshotId,
    snapshotFreshness: freshness(row, snapshots),
    pdfAvailable: row.pdfAvailable,
    destination: artifactDestination(row, scope),
  };
}

function destination(
  row: Pick<NormalizedRow, "patientId" | "family" | "artifactId">,
  scope: ReportIndexScope,
) {
  const routes =
    scope === "support"
      ? {
          guideline: supportPatientRoutes.guidelines(row.patientId),
          "trial-candidate": supportPatientRoutes.trials(row.patientId),
          "second-opinion": supportPatientRoutes.secondOpinion(row.patientId),
          "deep-search": supportPatientRoutes.deepSearch(row.patientId),
          "molecular-tumor-board": supportPatientRoutes.molecularTumorBoard(
            row.patientId,
          ),
        }
      : {
          guideline: patientRoutes.guidelines(),
          "trial-candidate": patientRoutes.trials(),
          "second-opinion": patientRoutes.secondOpinion(),
          "deep-search": patientRoutes.deepSearch(),
          "molecular-tumor-board": patientRoutes.molecularTumorBoard(),
        };
  const base = routes[row.family];
  return row.family === "deep-search" && row.artifactId
    ? withQuery(base, new URLSearchParams({ reportId: row.artifactId }))
    : base;
}

function artifactDestination(
  row: Pick<NormalizedRow, "patientId" | "family" | "artifactId">,
  scope: ReportIndexScope,
): string {
  const types = {
    guideline: "guideline",
    "trial-candidate": "trial-search",
    "second-opinion": "second-opinion",
    "deep-search": "deep-search",
    "molecular-tumor-board": "mtb",
  };
  const base =
    scope === "support"
      ? supportPatientRoutes.reports(row.patientId)
      : patientRoutes.reports();
  return `${base}/${types[row.family]}/${encodeURIComponent(row.artifactId)}`;
}
