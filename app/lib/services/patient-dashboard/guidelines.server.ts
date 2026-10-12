import { and, eq, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { guidelineAnalysisRuns, guidelineJobs } from "~/lib/database/schema";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";
import type {
  GuidelineAnalysisRow,
  GuidelineJobRow,
  PatientOverviewData,
} from "./types";
import { toIsoString } from "./utils";

export function determineGuidelineStatus(
  job: GuidelineJobRow | undefined,
  run: GuidelineAnalysisRow | undefined,
): PatientOverviewData["guidelineStatus"] {
  const runCompletedAfterJob =
    job &&
    job.status !== "completed" &&
    run?.status === "completed" &&
    run.generatedAt.getTime() >= job.queuedAt.getTime() &&
    (job.resultId === run.id ||
      (job.guidelineId === run.guidelineId &&
        job.contextHash === run.contextHash &&
        job.language === run.language &&
        job.audience === run.audience));

  if (runCompletedAfterJob && run) {
    return {
      state: "completed",
      guidelineId: run.guidelineId,
      updatedAt: toIsoString(run.generatedAt),
    };
  }

  if (job && job.status !== "completed") {
    return {
      state: job.status,
      guidelineId: job.guidelineId ?? null,
      updatedAt: job.startedAt
        ? toIsoString(job.startedAt)
        : toIsoString(job.queuedAt),
    };
  }

  if (run) {
    const state = run.status === "pending" ? "processing" : run.status;
    return {
      state,
      guidelineId: run.guidelineId,
      updatedAt: toIsoString(run.generatedAt),
    };
  }

  if (job) {
    return {
      state: job.status,
      guidelineId: job.guidelineId ?? null,
      updatedAt: toIsoString(job.completedAt),
    };
  }

  return {
    state: "not_started",
    guidelineId: null,
    updatedAt: null,
  };
}

export async function getPatientGuidelineStatus(
  patientId: string,
  language?: LanguageCode,
  audience: GuidelineAnalysisRow["audience"] | "all" = "patient",
) {
  const runWhere = language
    ? and(
        eq(guidelineAnalysisRuns.patientId, patientId),
        audience === "all"
          ? undefined
          : eq(guidelineAnalysisRuns.audience, audience),
        eq(
          sql<string>`coalesce(${guidelineAnalysisRuns.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      )
    : and(
        eq(guidelineAnalysisRuns.patientId, patientId),
        audience === "all"
          ? undefined
          : eq(guidelineAnalysisRuns.audience, audience),
      );
  const jobWhere = language
    ? and(
        eq(guidelineJobs.patientId, patientId),
        audience === "all" ? undefined : eq(guidelineJobs.audience, audience),
        eq(guidelineJobs.type, "analysis"),
        eq(
          sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      )
    : and(
        eq(guidelineJobs.patientId, patientId),
        audience === "all" ? undefined : eq(guidelineJobs.audience, audience),
        eq(guidelineJobs.type, "analysis"),
      );

  const [latestGuidelineRun, latestGuidelineJob] = await Promise.all([
    db.query.guidelineAnalysisRuns.findFirst({
      where: runWhere,
      orderBy: (run, { desc: orderDesc }) => [
        orderDesc(run.generatedAt),
        orderDesc(run.createdAt),
      ],
    }),
    db.query.guidelineJobs.findFirst({
      where: jobWhere,
      orderBy: (job, { desc: orderDesc }) => [orderDesc(job.queuedAt)],
    }),
  ]);

  return determineGuidelineStatus(
    latestGuidelineJob ?? undefined,
    latestGuidelineRun ?? undefined,
  );
}
