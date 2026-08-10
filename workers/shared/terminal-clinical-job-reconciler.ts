import { and, eq, inArray } from "drizzle-orm";
import {
  aiTaskOutputs,
  aiTasks,
  deepSearchReports,
  guidelineJobs,
  jobPaymentRecords,
  molecularTumorBoardReports,
  trialMatchingJobs,
} from "~/lib/database/schema";
import { getQueueBinding } from "./bindings";
import { getWorkerDb } from "./database";
import { createLogger } from "./logger";
import { finalizeJobPayment, type ServiceType } from "./payment";
import { enqueueReportPdfJob } from "./report-pdf";

const RECONCILE_LIMIT = 100;
const TERMINAL_ARTIFACT_MISSING = "terminal_artifact_missing";
const RECONCILABLE_SERVICES = [
  "guideline_analysis",
  "guideline_recommendation",
  "second_opinion",
  "deep_search",
  "trial_matcher",
  "molecular_tumor_board",
] as const satisfies readonly ServiceType[];

type ReconciliationResult = {
  scanned: number;
  charged: number;
  refunded: number;
  deferred: number;
};

function hasText(value: string | null | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function readLanguage(metadata: string | null | undefined): string {
  if (!metadata) return "en";
  try {
    const parsed = JSON.parse(metadata) as { language?: unknown };
    return typeof parsed.language === "string" && parsed.language.trim()
      ? parsed.language
      : "en";
  } catch {
    return "en";
  }
}

export async function reconcileTerminalClinicalJobs(
  env: Env,
): Promise<ReconciliationResult> {
  const db = getWorkerDb(env);
  const logger = createLogger("terminal-clinical-job-reconciler");
  const pdfQueue = getQueueBinding(env, "pdf");
  const payments = await db
    .select({
      jobId: jobPaymentRecords.jobId,
      serviceType: jobPaymentRecords.serviceType,
    })
    .from(jobPaymentRecords)
    .where(
      and(
        inArray(jobPaymentRecords.paymentStatus, ["reserved", "free_trial"]),
        inArray(jobPaymentRecords.serviceType, RECONCILABLE_SERVICES),
      ),
    )
    .limit(RECONCILE_LIMIT);

  const result: ReconciliationResult = {
    scanned: payments.length,
    charged: 0,
    refunded: 0,
    deferred: 0,
  };

  for (const payment of payments) {
    const outcome = await reconcileOne({
      db,
      env,
      pdfQueue,
      logger,
      jobId: payment.jobId,
      serviceType: payment.serviceType,
    });
    result[outcome] += 1;
  }

  logger.info("Terminal clinical job reconciliation completed", result);
  return result;
}

async function reconcileOne(input: {
  db: ReturnType<typeof getWorkerDb>;
  env: Env;
  pdfQueue: Queue | undefined;
  logger: ReturnType<typeof createLogger>;
  jobId: string;
  serviceType: ServiceType;
}): Promise<"charged" | "refunded" | "deferred"> {
  const { db, pdfQueue, logger, jobId, serviceType } = input;

  if (serviceType === "deep_search") {
    const [report] = await db
      .select({
        patientId: deepSearchReports.patientId,
        status: deepSearchReports.status,
        fullReport: deepSearchReports.fullReport,
        metadata: deepSearchReports.metadata,
      })
      .from(deepSearchReports)
      .where(eq(deepSearchReports.id, jobId))
      .limit(1);
    if (!report || report.status !== "completed") return "deferred";
    if (!hasText(report.fullReport)) {
      await db
        .update(deepSearchReports)
        .set({ status: "failed", updatedAt: new Date() })
        .where(
          and(
            eq(deepSearchReports.id, jobId),
            eq(deepSearchReports.status, "completed"),
          ),
        );
      await finalizeJobPayment(db, jobId, serviceType, false);
      return "refunded";
    }
    const queued = await enqueueReportPdfJob({
      queue: pdfQueue,
      logger,
      reportType: "deep-search",
      reportId: jobId,
      patientId: report.patientId,
      language: readLanguage(report.metadata),
      traceId: jobId,
      metadata: { reconciliation: "terminal-v1" },
    });
    if (!queued) return "deferred";
    await finalizeJobPayment(db, jobId, serviceType, true);
    return "charged";
  }

  if (
    serviceType === "guideline_analysis" ||
    serviceType === "guideline_recommendation" ||
    serviceType === "second_opinion"
  ) {
    const [job] = await db
      .select({
        patientId: guidelineJobs.patientId,
        type: guidelineJobs.type,
        status: guidelineJobs.status,
        result: guidelineJobs.result,
        resultId: guidelineJobs.resultId,
        language: guidelineJobs.language,
      })
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, jobId))
      .limit(1);
    if (!job || job.status !== "completed") return "deferred";
    if (!hasText(job.result) && !hasText(job.resultId)) {
      await db
        .update(guidelineJobs)
        .set({
          status: "failed",
          lastError: TERMINAL_ARTIFACT_MISSING,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(guidelineJobs.id, jobId),
            eq(guidelineJobs.status, "completed"),
          ),
        );
      await finalizeJobPayment(db, jobId, serviceType, false);
      return "refunded";
    }

    if (serviceType !== "guideline_recommendation") {
      const queued = await enqueueReportPdfJob({
        queue: pdfQueue,
        logger,
        reportType:
          serviceType === "second_opinion" ? "second-opinion" : "guideline",
        reportId: jobId,
        patientId: job.patientId,
        language: job.language,
        traceId: jobId,
        metadata: { reconciliation: "terminal-v1" },
      });
      if (!queued) return "deferred";
    }

    await finalizeJobPayment(db, jobId, serviceType, true);
    return "charged";
  }

  if (serviceType === "trial_matcher") {
    const [job] = await db
      .select({
        patientId: trialMatchingJobs.patientId,
        status: trialMatchingJobs.status,
      })
      .from(trialMatchingJobs)
      .where(eq(trialMatchingJobs.id, jobId))
      .limit(1);
    if (!job || job.status !== "completed") return "deferred";
    const queued = await enqueueReportPdfJob({
      queue: pdfQueue,
      logger,
      reportType: "trial-search",
      reportId: jobId,
      patientId: job.patientId,
      language: "en",
      traceId: jobId,
      metadata: { reconciliation: "terminal-v1" },
    });
    if (!queued) return "deferred";
    await finalizeJobPayment(db, jobId, serviceType, true);
    return "charged";
  }

  if (serviceType === "molecular_tumor_board") {
    const [task] = await db
      .select({
        patientId: aiTasks.patientId,
        status: aiTasks.status,
      })
      .from(aiTasks)
      .where(eq(aiTasks.id, jobId))
      .limit(1);
    if (!task || task.status !== "completed") return "deferred";

    const [report] = await db
      .select({
        status: molecularTumorBoardReports.status,
        reportMarkdown: molecularTumorBoardReports.reportMarkdown,
        language: molecularTumorBoardReports.language,
      })
      .from(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.id, jobId))
      .limit(1);
    const [output] = await db
      .select({ result: aiTaskOutputs.result })
      .from(aiTaskOutputs)
      .where(eq(aiTaskOutputs.taskId, jobId))
      .limit(1);

    if (
      !report ||
      report.status !== "completed" ||
      !hasText(report.reportMarkdown) ||
      !output ||
      !hasText(output.result)
    ) {
      const now = new Date();
      await db
        .update(aiTasks)
        .set({
          status: "failed",
          lastError: TERMINAL_ARTIFACT_MISSING,
          updatedAt: now,
        })
        .where(and(eq(aiTasks.id, jobId), eq(aiTasks.status, "completed")));
      await db
        .update(molecularTumorBoardReports)
        .set({
          status: "failed",
          lastError: TERMINAL_ARTIFACT_MISSING,
          updatedAt: now,
        })
        .where(eq(molecularTumorBoardReports.id, jobId));
      await finalizeJobPayment(db, jobId, serviceType, false);
      return "refunded";
    }

    const queued = await enqueueReportPdfJob({
      queue: pdfQueue,
      logger,
      reportType: "mtb",
      reportId: jobId,
      patientId: task.patientId,
      language: report.language,
      traceId: jobId,
      metadata: { reconciliation: "terminal-v1" },
    });
    if (!queued) return "deferred";
    await finalizeJobPayment(db, jobId, serviceType, true);
    return "charged";
  }

  return "deferred";
}
