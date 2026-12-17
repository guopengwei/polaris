import { asc, desc, eq, getTableColumns, sql } from "drizzle-orm";
import { getActiveReleaseSet } from "~/lib/case-refresh/release";
import { caseRefreshReportPdfKey } from "~/lib/case-refresh/report-pdf-key";
import { isAdminRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  caseRefreshes,
  caseRefreshItems,
  jobPaymentRecords,
  patientContextSnapshots,
  type runAllChildJobs,
  type runAllRuns,
} from "~/lib/database/schema";
import {
  type ReportPdfState,
  resolveReportPdfState,
} from "~/lib/report-pdf/state";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";
import { requestCaseRefresh } from "./case-refresh.server";
import { PaymentRequiredError } from "./payment-gate.server";

type Run = typeof runAllRuns.$inferSelect;
type Child = typeof runAllChildJobs.$inferSelect & {
  pdfState?: ReportPdfState;
};

const TOOL_BY_WORK = {
  guideline_recommendation: "guidelineRecommendation",
  guideline_analysis: "guidelineAnalysis",
  second_opinion: "secondOpinion",
  trial_candidate_assessment: "trials",
  molecular_tumor_board: "molecularTumorBoard",
} as const;

const SERVICE_BY_WORK = {
  guideline_recommendation: "guideline_recommendation",
  guideline_analysis: "guideline_analysis",
  second_opinion: "second_opinion",
  trial_candidate_assessment: "trial_matcher",
  molecular_tumor_board: "molecular_tumor_board",
} as const;

type CompatibleWorkType = keyof typeof TOOL_BY_WORK;
type CompatibleTool = (typeof TOOL_BY_WORK)[CompatibleWorkType];

function isCompatibleWorkType(value: string): value is CompatibleWorkType {
  return value in TOOL_BY_WORK;
}

function runStatus(
  status: typeof caseRefreshes.$inferSelect.status,
): Run["status"] {
  switch (status) {
    case "planned":
      return "planning";
    case "waiting_for_review":
      return "waiting_for_recommendation";
    case "queued":
      return "dispatching";
    case "running":
      return "processing";
    case "partial":
      return "partial_failed";
    case "excluded":
    case "canceled":
      return "canceled";
    default:
      return status;
  }
}

function childStatus(
  status: typeof caseRefreshItems.$inferSelect.status,
): Child["status"] {
  switch (status) {
    case "admitted":
      return "dispatching";
    case "not_applicable":
    case "excluded":
      return "skipped";
    case "review_required":
      return "waiting";
    default:
      return status;
  }
}

export async function getLatestCaseRefreshRunAllCompatibility(
  patientId: string,
): Promise<{
  run: Run;
  children: Child[];
  basedOnEarlierSnapshot: boolean;
  reviewState: {
    status: typeof caseRefreshes.$inferSelect.status;
    items: Array<{
      id: string;
      tool: string;
      status: typeof caseRefreshItems.$inferSelect.status;
      reasonCode: string | null;
    }>;
  };
} | null> {
  if (!(await isCaseRefreshCutoverActive())) return null;
  const refresh = await db.query.caseRefreshes.findFirst({
    where: eq(caseRefreshes.patientId, patientId),
    orderBy: [
      desc(caseRefreshes.createdAt),
      desc(caseRefreshes.activationRevision),
    ],
  });
  if (!refresh) return null;
  const [items, snapshot, latestSnapshot] = await Promise.all([
    db
      .select({
        ...getTableColumns(caseRefreshItems),
        pdfKey: sql<
          string | null
        >`CASE WHEN ${caseRefreshItems.status} = 'retrying' AND ${caseRefreshItems.failureCode} = 'pdf_pending'
          THEN ${caseRefreshReportPdfKey(caseRefreshItems.workType, caseRefreshItems.canonicalJobId)} END`,
      })
      .from(caseRefreshItems)
      .where(eq(caseRefreshItems.refreshId, refresh.id))
      .orderBy(asc(caseRefreshItems.sequence)),
    db.query.patientContextSnapshots.findFirst({
      where: eq(patientContextSnapshots.id, refresh.snapshotId),
    }),
    getLatestPatientSnapshot(db, patientId),
  ]);
  const run: Run = {
    id: refresh.id,
    patientId: refresh.patientId,
    requestedBy: refresh.actorId ?? refresh.billingOwnerId,
    billingUserId: refresh.billingOwnerId,
    audience: refresh.actorId === refresh.patientId ? "patient" : "caregiver",
    language: "en",
    orchestrationVersion: 3,
    patientSnapshotId: refresh.snapshotId,
    patientSnapshotHash: snapshot?.inputHash ?? null,
    conditionKey: null,
    conditionLabel: null,
    revision: refresh.revision,
    recommendedGuidelineId: null,
    status: runStatus(refresh.status),
    traceId: null,
    lastError: refresh.reasonCode,
    startedAt: refresh.status === "planned" ? null : refresh.updatedAt,
    completedAt: refresh.completedAt,
    createdAt: refresh.createdAt,
    updatedAt: refresh.updatedAt,
  };
  const children: Child[] = items
    .filter((item): item is typeof item & { workType: CompatibleWorkType } =>
      isCompatibleWorkType(item.workType),
    )
    .map((item) => ({
      id: item.id,
      runId: refresh.id,
      tool: TOOL_BY_WORK[item.workType],
      serviceType: SERVICE_BY_WORK[item.workType],
      jobId: item.canonicalJobId ?? item.id,
      status: childStatus(item.status),
      pdfState:
        item.status === "retrying" && item.failureCode === "pdf_pending"
          ? resolveReportPdfState({
              reportStatus: "completed",
              pdfKey: item.pdfKey,
            })
          : undefined,
      requiresPayment: item.paymentRecordId !== null,
      paymentRecordId: item.paymentRecordId,
      creditsRequired: 0,
      dependencyTool:
        item.workType === "guideline_analysis" && item.status === "blocked"
          ? "guidelineRecommendation"
          : null,
      payload: null,
      dispatchAttempts: 0,
      maxDispatchAttempts: 5,
      executionAttempt: item.retryGeneration,
      maxExecutionAttempts: 3,
      sanitizedErrorCode: item.failureCode,
      resultReference: item.resultArtifactId,
      nextAttemptAt: null,
      lastError: item.failureCode,
      dispatchedAt: item.startedAt,
      completedAt: item.completedAt,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));
  return {
    run,
    children,
    reviewState: {
      status: refresh.status,
      items: items
        .filter((item) => isCompatibleWorkType(item.workType))
        .map((item) => ({
          id: item.id,
          tool: TOOL_BY_WORK[item.workType as CompatibleWorkType],
          status: item.status,
          reasonCode: item.terminalReason ?? item.failureCode,
        })),
    },
    basedOnEarlierSnapshot:
      latestSnapshot !== undefined && latestSnapshot?.id !== refresh.snapshotId,
  };
}

export async function isCaseRefreshCutoverActive(): Promise<boolean> {
  return Boolean(await getActiveReleaseSet(db));
}

export async function startCaseRefreshFromRunAll(input: {
  patientId: string;
  requestedBy: string;
  billingUserId: string;
  userRole: string;
  recoverySourceId: string | null;
}): Promise<
  | null
  | {
      success: true;
      runId: string;
      startedTools: CompatibleTool[];
      skippedTools: CompatibleTool[];
      waitingTools: CompatibleTool[];
      reservedTools: CompatibleTool[];
    }
  | {
      success: false;
      error: "payment_required";
      creditBalance: number;
      freeTrialRemaining: number;
    }
> {
  if (!(await isCaseRefreshCutoverActive())) return null;
  try {
    const receipt = await requestCaseRefresh({
      patientId: input.patientId,
      trigger: input.recoverySourceId
        ? "clinical_rework"
        : isAdminRole(input.userRole)
          ? "operator"
          : "user_request",
      actorId: input.requestedBy,
      billingOwnerId: input.billingUserId,
      idempotencyKey: input.recoverySourceId
        ? `clinical-rework:${input.recoverySourceId}`
        : crypto.randomUUID(),
      reasonCode: input.recoverySourceId ? "clinical_rework" : "user_request",
    });
    const items = await db
      .select({
        family: caseRefreshItems.workType,
        status: caseRefreshItems.status,
        paymentStatus: jobPaymentRecords.paymentStatus,
      })
      .from(caseRefreshItems)
      .leftJoin(
        jobPaymentRecords,
        eq(jobPaymentRecords.id, caseRefreshItems.paymentRecordId),
      )
      .where(eq(caseRefreshItems.refreshId, receipt.refreshId))
      .orderBy(asc(caseRefreshItems.sequence));
    const startedTools: CompatibleTool[] = [];
    const skippedTools: CompatibleTool[] = [];
    const waitingTools: CompatibleTool[] = [];
    const reservedTools: CompatibleTool[] = [];
    for (const item of items) {
      if (!isCompatibleWorkType(item.family)) continue;
      const tool = TOOL_BY_WORK[item.family];
      if (
        ["not_applicable", "excluded", "canceled", "failed"].includes(
          item.status,
        )
      )
        skippedTools.push(tool);
      else if (["review_required", "blocked"].includes(item.status))
        waitingTools.push(tool);
      else startedTools.push(tool);
      if (
        item.paymentStatus === "reserved" ||
        item.paymentStatus === "free_trial"
      )
        reservedTools.push(tool);
    }
    return {
      success: true,
      runId: receipt.refreshId,
      startedTools,
      skippedTools,
      waitingTools,
      reservedTools,
    };
  } catch (error) {
    if (error instanceof PaymentRequiredError) {
      return {
        success: false,
        error: "payment_required",
        creditBalance: error.creditBalance,
        freeTrialRemaining: error.freeTrialRemaining,
      };
    }
    throw error;
  }
}
