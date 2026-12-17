import { inArray, type SQL, sql } from "drizzle-orm";
import { getActiveReleaseSet } from "~/lib/case-refresh/release";
import { db } from "~/lib/database/db.server";
import {
  patientAnalysisState,
  patientSnapshotHeads,
  user,
} from "~/lib/database/schema";
import { projectSecondOpinionPdfKey } from "~/lib/report-pdf/presentation";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import { patientRoutes, supportPatientRoutes, withQuery } from "~/lib/routes";
import { getLatestPatientSnapshot } from "./patient-snapshot-read.server";

import {
  REPORT_FAMILIES,
  type ReportFamily,
  type ReportSource,
  reportSeconds,
  reportSources,
} from "./report-index-sources.server";

export {
  REPORT_FAMILIES,
  type ReportFamily,
} from "./report-index-sources.server";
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

type IndexRow = {
  artifactId: string;
  patientId: string;
  family: ReportFamily;
  status: string;
  generatedAt: number;
  updatedAt: number;
  language: string | null;
  snapshotId: string | null;
  pdfKey: string | null;
  lastError: string | null;
};

function normalizeIndexRow(row: IndexRow): NormalizedRow {
  return {
    artifactId: row.artifactId,
    patientId: row.patientId,
    family: row.family,
    status: normalizeStatus(row.status),
    generatedAt: new Date(row.generatedAt * 1000),
    updatedAt: new Date(row.updatedAt * 1000),
    language: typeof row.language === "string" ? row.language : null,
    snapshotId: row.snapshotId,
    pdfAvailable:
      resolveReportPdfState({
        reportStatus: row.status,
        pdfKey:
          row.family === "second-opinion"
            ? projectSecondOpinionPdfKey({ ...row, id: row.artifactId })
            : row.pdfKey,
      }) === "ready",
    failureText:
      row.status === "failed" ? recoverableFailure(row.lastError) : null,
  };
}

function reportSelect(
  family: ReportFamily,
  patientScope: SQL,
  where: SQL,
  latest = false,
) {
  const source = reportSources[family];
  const query = sql`SELECT r.id AS artifactId, r.patient_id AS patientId, ${family} AS family, r.status,
    ${reportSeconds(source.generated)} AS generatedAt, ${reportSeconds(sql`r.updated_at`)} AS updatedAt,
    ${source.language} AS language, ${source.snapshot} AS snapshotId, ${source.pdfKey} AS pdfKey,
    ${source.error ?? sql`NULL`} AS lastError FROM ${source.table} ${source.join ?? sql``}
    WHERE r.patient_id IN ${patientScope} ${where}`;
  return latest
    ? sql`SELECT * FROM (${query} ORDER BY updatedAt DESC, artifactId LIMIT 1)`
    : query;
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
  const patientScope = sql`(SELECT value FROM json_each(${JSON.stringify(uniquePatientIds)}))`;
  const selectedFamilies = family ? [family] : REPORT_FAMILIES;
  const whereFor = (source: ReportSource) => sql`AND r.status = 'completed'
    ${from ? sql`AND ${reportSeconds(source.generated)} >= ${from.getTime() / 1000}` : sql``}
    ${to ? sql`AND ${reportSeconds(source.generated)} <= ${to.getTime() / 1000}` : sql``}`;
  const countsSql = sql.join(
    selectedFamilies.map((key) => {
      const source = reportSources[key];
      return sql`SELECT count(*) AS subtotal FROM ${source.table} WHERE r.patient_id IN ${patientScope} ${whereFor(source)}`;
    }),
    sql` UNION ALL `,
  );
  const historyKeys = sql.join(
    selectedFamilies.map((key) => {
      const source = reportSources[key];
      return sql`SELECT r.id AS artifactId, ${key} AS family, ${reportSeconds(source.generated)} AS generatedAt
      FROM ${source.table} WHERE r.patient_id IN ${patientScope} ${whereFor(source)}`;
    }),
    sql` UNION ALL `,
  );
  const [counts, latestRows, activeRelease] = await Promise.all([
    db.all<{ total: number }>(
      sql`SELECT sum(subtotal) AS total FROM (${countsSql})`,
    ),
    db.all<IndexRow>(
      sql.join(
        REPORT_FAMILIES.map((key) =>
          reportSelect(key, patientScope, sql``, true),
        ),
        sql` UNION ALL `,
      ),
    ),
    getActiveReleaseSet(db),
  ]);
  const total = Number(counts[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const offset = (safePage - 1) * safePageSize;
  const pageDetails = sql.join(
    selectedFamilies.map((key) =>
      reportSelect(
        key,
        patientScope,
        sql`AND r.id IN (SELECT artifactId FROM page WHERE family = ${key})`,
      ),
    ),
    sql` UNION ALL `,
  );
  const pageRows = await db.all<IndexRow>(sql`WITH page AS MATERIALIZED (
    SELECT * FROM (${historyKeys}) ORDER BY generatedAt DESC, family, artifactId LIMIT ${safePageSize} OFFSET ${offset})
    SELECT * FROM (${pageDetails}) ORDER BY generatedAt DESC, family, artifactId`);
  const visiblePatients = [
    ...new Set([...latestRows, ...pageRows].map((row) => row.patientId)),
  ];
  const visibleScope = sql`(SELECT value FROM json_each(${JSON.stringify(visiblePatients)}))`;
  const [latestSnapshots, patientNames, analysisStates] = await Promise.all([
    getLatestSnapshots(visiblePatients),
    getPatientNames(visibleScope),
    db
      .select()
      .from(patientAnalysisState)
      .where(sql`${patientAnalysisState.patientId} IN ${visibleScope}`),
  ]);
  const analysisStateByFamily = new Map(
    analysisStates.map((state) => [
      `${state.patientId}:${toAnalysisFamily(state.reportFamily)}`,
      state,
    ]),
  );
  const latestFamilyRows = latestRows.map(normalizeIndexRow);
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

  const artifacts = pageRows
    .map(normalizeIndexRow)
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

async function getPatientNames(patientScope: SQL) {
  const rows = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .where(sql`${user.id} IN ${patientScope}`);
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
