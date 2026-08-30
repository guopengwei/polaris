import { desc, eq, inArray } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  deepSearchReports,
  guidelineAnalysisRuns,
  molecularTumorBoardReports,
  patientContextSnapshots,
  secondOpinionReports,
  trialMatchingJobs,
  trialSearchPdfs,
  user,
} from "~/lib/database/schema";
import { patientRoutes, supportPatientRoutes, withQuery } from "~/lib/routes";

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
  | "failed";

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

  const [guidelines, trials, secondOpinions, deepSearches, tumorBoards] =
    await Promise.all([
      db
        .select()
        .from(guidelineAnalysisRuns)
        .where(inArray(guidelineAnalysisRuns.patientId, uniquePatientIds))
        .orderBy(desc(guidelineAnalysisRuns.updatedAt)),
      db
        .select()
        .from(trialMatchingJobs)
        .where(inArray(trialMatchingJobs.patientId, uniquePatientIds))
        .orderBy(desc(trialMatchingJobs.updatedAt)),
      db
        .select({
          report: secondOpinionReports,
          snapshotId: guidelineAnalysisRuns.snapshotId,
        })
        .from(secondOpinionReports)
        .leftJoin(
          guidelineAnalysisRuns,
          eq(secondOpinionReports.analysisRunId, guidelineAnalysisRuns.id),
        )
        .where(inArray(secondOpinionReports.patientId, uniquePatientIds))
        .orderBy(desc(secondOpinionReports.updatedAt)),
      db
        .select()
        .from(deepSearchReports)
        .where(inArray(deepSearchReports.patientId, uniquePatientIds))
        .orderBy(desc(deepSearchReports.updatedAt)),
      db
        .select()
        .from(molecularTumorBoardReports)
        .where(inArray(molecularTumorBoardReports.patientId, uniquePatientIds))
        .orderBy(desc(molecularTumorBoardReports.updatedAt)),
    ]);

  const trialPdfRows = await db
    .select({
      patientId: trialSearchPdfs.patientId,
      contextHash: trialSearchPdfs.contextHash,
    })
    .from(trialSearchPdfs)
    .where(inArray(trialSearchPdfs.patientId, uniquePatientIds));
  const trialPdfKeys = new Set(
    trialPdfRows.map((row) => `${row.patientId}:${row.contextHash}`),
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
      pdfAvailable: Boolean(row.pdfKey),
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
      pdfAvailable: trialPdfKeys.has(`${row.patientId}:${row.contextHash}`),
      failureText:
        row.status === "failed" ? recoverableFailure(row.lastError) : null,
    })),
    ...secondOpinions.map(({ report, snapshotId }) => ({
      artifactId: report.id,
      patientId: report.patientId,
      family: "second-opinion" as const,
      status: normalizeStatus(report.status),
      generatedAt: normalizeReportDate(report.generatedAt),
      updatedAt: normalizeReportDate(report.updatedAt),
      language: report.language,
      snapshotId,
      pdfAvailable: Boolean(report.pdfKey),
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
      pdfAvailable: Boolean(row.pdfKey),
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
      pdfAvailable: Boolean(row.pdfKey),
      failureText:
        row.status === "failed" ? recoverableFailure(row.lastError) : null,
    })),
  ];

  const latestSnapshots = await getLatestSnapshots(uniquePatientIds);
  const patientNames = await getPatientNames(uniquePatientIds);
  const sortedRows = rows.sort(
    (left, right) => right.updatedAt.getTime() - left.updatedAt.getTime(),
  );
  const families = REPORT_FAMILIES.map((reportFamily) => {
    const latest = sortedRows.find((row) => row.family === reportFamily);
    return latest
      ? toFamilySummary(latest, latestSnapshots, scope)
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
    .sort(
      (left, right) => right.generatedAt.getTime() - left.generatedAt.getTime(),
    );
  const safePageSize = Math.max(1, Math.min(pageSize, 50));
  const total = completed.length;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const offset = (safePage - 1) * safePageSize;
  const artifacts = completed
    .slice(offset, offset + safePageSize)
    .map((row) => toArtifactSummary(row, latestSnapshots, patientNames, scope));

  return { families, artifacts, page: safePage, pageSize: safePageSize, total };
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
  const rows = await db
    .select({
      id: patientContextSnapshots.id,
      patientId: patientContextSnapshots.patientId,
      generatedAt: patientContextSnapshots.generatedAt,
    })
    .from(patientContextSnapshots)
    .where(inArray(patientContextSnapshots.patientId, patientIds))
    .orderBy(desc(patientContextSnapshots.generatedAt));
  const result = new Map<string, string>();
  for (const row of rows) {
    if (!result.has(row.patientId)) result.set(row.patientId, row.id);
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
    destination: destination(row, scope),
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
