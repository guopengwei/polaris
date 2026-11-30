import { createMetricsDispatcher } from "@workers/shared/metrics";
import { and, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import {
  CREDITS_PER_ANALYSIS,
  MOLECULAR_TUMOR_BOARD_CREDITS,
} from "~/lib/constants/credits";
import { isAdminRole } from "~/lib/constants/roles";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  guidelineJobs,
  jobPaymentRecords,
  patientContextSnapshots,
  runAllChildDependencies,
  runAllChildJobs,
  runAllRuns,
  userGuidelineSelections,
} from "~/lib/database/schema";
import {
  parsePatientSnapshotMetadata,
  serializePatientSnapshotMetadata,
} from "~/lib/documents/metadata-contracts";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";
import { createLogger } from "~/lib/observability/logger";
import { runWithConcurrencyLimit } from "./bounded-concurrency";
import {
  getLatestCaseRefreshRunAllCompatibility,
  startCaseRefreshFromRunAll,
} from "./case-refresh-run-all-compat.server";
import type { TumorBoardSources } from "./molecular-tumor-board.server";
import { ensureLatestSnapshot } from "./patient-context.server";
import { refundPaymentRecord } from "./payment-gate.server";
import { resolveRunAllOrchestrationVersion } from "./run-all-canary";
import { buildRunAllOutcomeMetrics } from "./run-all-metrics";
import {
  classifyRunAllChildState,
  classifyRunAllParentOutcome,
  GUIDELINE_NOT_APPLICABLE_CODE,
  isEmptyGuidelineRecommendationResult,
  normalizeRunAllOutcomeCode,
  PREREQUISITE_NOT_APPLICABLE_CODE,
} from "./run-all-outcome";
import {
  createRunAllPlanWithPayments,
  recoverRunAllPaymentPlanning,
} from "./run-all-payments.server";
import type { RunAllPollingSnapshot } from "./run-all-polling-types";
import {
  type ChildPayload,
  type DispatchChildResult,
  parseRunAllChildPayload,
  RUN_ALL_TOOL_ADAPTERS,
  type RunAllChildRow,
  type RunAllRunRow,
  type RunAllTool,
  type RunAllToolAdapter,
  stringifyRunAllChildPayload,
} from "./run-all-tool-adapters.server";
import { DEFAULT_TRIAL_ASSESSMENT_LIMIT } from "./trial-matching/constants";

const logger = /* @__PURE__ */ createLogger("run-all-orchestrator");

export {
  RUN_ALL_TOOL_ADAPTERS,
  type RunAllTool,
  type RunAllToolAdapter,
} from "./run-all-tool-adapters.server";

type RunAllChildStatus = (typeof runAllChildJobs.$inferSelect)["status"];

export type StartRunAllResult =
  | {
      success: true;
      runId: string;
      startedTools: RunAllTool[];
      skippedTools: RunAllTool[];
    }
  | {
      success: false;
      error: "payment_required" | "active_run_exists" | "server_error";
      creditBalance?: number;
      freeTrialRemaining?: number;
    }
  | {
      success: false;
      error: "primary_condition_ambiguous";
      patientSnapshotId: string;
      conditionCandidates: Array<{ label: string }>;
    };

type BuildInitialChildPlansInput = {
  runId: string;
  patientId: string;
  language: string;
  userRole: string;
  includeMolecularTumorBoard: boolean;
  sources: TumorBoardSources;
  now: Date;
  orchestrationVersion?: 1 | 2;
  patientSnapshotId?: string;
  patientSnapshotHash?: string;
  conditionKey?: string;
  force?: boolean;
  recoverySourceId?: string;
};

const ACTIVE_RUN_STATUSES = [
  "planning",
  "waiting_for_recommendation",
  "dispatching",
  "processing",
] as const;

const ACTIVE_CHILD_STATUSES = [
  "planned",
  "blocked",
  "waiting",
  "ready",
  "dispatching",
  "queued",
  "running",
  "retrying",
] as const;

const TERMINAL_RUN_STATUSES = [
  "completed",
  "partial_failed",
  "failed",
  "canceled",
] as const;

const REFUNDABLE_PAYMENT_STATUSES = ["reserved", "free_trial"] as const;

function parsePayload(payload: string | null): ChildPayload {
  return parseRunAllChildPayload(payload);
}

function stringifyPayload(payload: ChildPayload): string {
  return stringifyRunAllChildPayload(payload);
}

function resolveLanguageCode(language: string): LanguageCode {
  return isLanguageCode(language) ? language : DEFAULT_LANGUAGE;
}

function resolveSnapshotCondition(
  snapshotMetadata: string | null | undefined,
): string | null {
  const metadata = parsePatientSnapshotMetadata(snapshotMetadata);
  const condition = metadata?.condition?.label.trim();
  return condition || null;
}

function createConditionKey(label: string, snapshotHash: string): string {
  const slug = label
    .normalize("NFKC")
    .toLocaleLowerCase("en-US")
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return slug || `condition-${snapshotHash.slice(0, 16)}`;
}

function createChildPlan(input: {
  runId: string;
  tool: RunAllTool;
  serviceType: NonNullable<RunAllChildRow["serviceType"]>;
  status: RunAllChildStatus;
  dependencyTool?: RunAllTool | null;
  payload: ChildPayload;
  creditsRequired?: number;
  requiresPayment?: boolean;
  paymentRecordId?: string | null;
  now: Date;
  deterministic?: boolean;
}): typeof runAllChildJobs.$inferInsert {
  return {
    id: input.deterministic
      ? `${input.runId}:${input.tool}:child`
      : crypto.randomUUID(),
    runId: input.runId,
    tool: input.tool,
    serviceType: input.serviceType,
    jobId: input.deterministic
      ? `${input.runId}:${input.tool}:job`
      : crypto.randomUUID(),
    status: input.status,
    requiresPayment: input.requiresPayment ?? true,
    paymentRecordId:
      input.requiresPayment === false
        ? null
        : (input.paymentRecordId ??
          (input.deterministic
            ? `${input.runId}:${input.tool}:payment`
            : crypto.randomUUID())),
    creditsRequired: input.creditsRequired ?? CREDITS_PER_ANALYSIS,
    dependencyTool: input.dependencyTool ?? null,
    payload: stringifyPayload(input.payload),
    dispatchAttempts: 0,
    maxDispatchAttempts: 5,
    nextAttemptAt: null,
    lastError: null,
    createdAt: input.now,
    updatedAt: input.now,
  };
}

export function buildInitialChildPlans({
  runId,
  patientId,
  language,
  userRole,
  includeMolecularTumorBoard,
  sources,
  now,
  orchestrationVersion = 1,
  patientSnapshotId,
  patientSnapshotHash,
  conditionKey,
  force,
  recoverySourceId,
}: BuildInitialChildPlansInput): Array<typeof runAllChildJobs.$inferInsert> {
  const isV2 = orchestrationVersion === 2;
  const basePayload = {
    patientId,
    language,
    userRole,
    patientSnapshotId,
    patientSnapshotHash,
    conditionKey,
    force,
    recoverySourceId,
  };
  const plans: Array<typeof runAllChildJobs.$inferInsert> = [
    createChildPlan({
      runId,
      tool: "guidelineRecommendation",
      serviceType: "guideline_recommendation",
      status: isV2 ? "ready" : "planned",
      payload: {
        ...basePayload,
        limit: 1,
      },
      now,
      deterministic: Boolean(recoverySourceId),
      ...(isV2 ? { requiresPayment: false, paymentRecordId: null } : {}),
    }),
    createChildPlan({
      runId,
      tool: "guidelineAnalysis",
      serviceType: "guideline_analysis",
      status: isV2 ? "waiting" : "blocked",
      dependencyTool: "guidelineRecommendation",
      payload: {
        ...basePayload,
        guidelineId: null,
        audience: "caregiver",
      },
      now,
      deterministic: Boolean(recoverySourceId),
    }),
    createChildPlan({
      runId,
      tool: "secondOpinion",
      serviceType: "second_opinion",
      status: isV2 ? "waiting" : "blocked",
      dependencyTool: "guidelineAnalysis",
      payload: {
        ...basePayload,
        guidelineId: null,
      },
      now,
      deterministic: Boolean(recoverySourceId),
    }),
    createChildPlan({
      runId,
      tool: "trials",
      serviceType: "trial_matcher",
      status: isV2 ? "ready" : "blocked",
      dependencyTool: isV2 ? null : "guidelineRecommendation",
      payload: {
        ...basePayload,
        guidelineId: null,
        assessmentLimit: DEFAULT_TRIAL_ASSESSMENT_LIMIT,
      },
      now,
      deterministic: Boolean(recoverySourceId),
    }),
  ];

  if (includeMolecularTumorBoard) {
    plans.push(
      createChildPlan({
        runId,
        tool: "molecularTumorBoard",
        serviceType: "molecular_tumor_board",
        status: isV2 ? "ready" : "blocked",
        dependencyTool: isV2 ? null : "guidelineRecommendation",
        creditsRequired: MOLECULAR_TUMOR_BOARD_CREDITS,
        payload: {
          ...basePayload,
          guidelineId: null,
          sources,
        },
        now,
        deterministic: Boolean(recoverySourceId),
      }),
    );
  }

  return plans;
}

async function persistV2Dependencies(
  runId: string,
  childPlans: Array<typeof runAllChildJobs.$inferInsert>,
  now: Date,
): Promise<void> {
  const byTool = new Map(childPlans.map((child) => [child.tool, child]));
  for (const [childTool, adapter] of Object.entries(
    RUN_ALL_TOOL_ADAPTERS,
  ) as Array<[RunAllTool, RunAllToolAdapter]>) {
    for (const prerequisiteTool of adapter.dependencies) {
      const child = byTool.get(childTool);
      const prerequisite = byTool.get(prerequisiteTool);
      if (!child || !prerequisite) continue;
      await db
        .insert(runAllChildDependencies)
        .values({
          id: crypto.randomUUID(),
          runId,
          childJobId: child.id,
          prerequisiteChildJobId: prerequisite.id,
          createdAt: now,
        })
        .onConflictDoNothing();
    }
  }
}

export async function startProxyPatientRunAll(
  env: Env,
  input: {
    patientId: string;
    requestedBy: string;
    billingUserId: string;
    userRole: string;
    language: string;
    sources: TumorBoardSources;
    primaryConditionSelection?: {
      patientSnapshotId: string;
      label: string;
    };
    recovery?: { sourceRunId?: string; sourceArtifactId?: string };
  },
): Promise<StartRunAllResult> {
  const now = new Date();
  const recoverySourceId =
    input.recovery?.sourceRunId ?? input.recovery?.sourceArtifactId;
  if (recoverySourceId && !isAdminRole(input.userRole)) {
    return { success: false, error: "server_error" };
  }
  const cutover = await startCaseRefreshFromRunAll({
    ...input,
    recoverySourceId: recoverySourceId ?? null,
  });
  if (cutover) return cutover;
  const runId = recoverySourceId
    ? `rework:v3:run-all:${recoverySourceId}`
    : crypto.randomUUID();
  const traceId = crypto.randomUUID();
  const rolloutEnv = env as Env & {
    RUN_ALL_ORCHESTRATION_V2?: string;
    RUN_ALL_ORCHESTRATION_V2_PERCENT?: string;
  };
  const orchestrationVersion = recoverySourceId
    ? 2
    : resolveRunAllOrchestrationVersion({
        patientId: input.patientId,
        enabled: rolloutEnv.RUN_ALL_ORCHESTRATION_V2,
        percent: rolloutEnv.RUN_ALL_ORCHESTRATION_V2_PERCENT,
      });
  const snapshot =
    orchestrationVersion === 2
      ? await ensureLatestSnapshot(db, input.patientId, {
          language: resolveLanguageCode(input.language),
        })
      : null;
  if (orchestrationVersion === 2 && !snapshot) {
    return { success: false, error: "server_error" };
  }
  let conditionLabel = resolveSnapshotCondition(snapshot?.metadata);
  const snapshotMetadata = parsePatientSnapshotMetadata(snapshot?.metadata);
  const conditionCandidates = snapshotMetadata?.conditionCandidates ?? [];
  if (
    orchestrationVersion === 2 &&
    !conditionLabel &&
    snapshot &&
    conditionCandidates.length > 1
  ) {
    const selection = input.primaryConditionSelection;
    const selectedCandidate =
      selection?.patientSnapshotId === snapshot.id
        ? conditionCandidates.find(
            (candidate) => candidate.label === selection.label.trim(),
          )
        : undefined;

    if (!selectedCandidate) {
      return {
        success: false,
        error: "primary_condition_ambiguous",
        patientSnapshotId: snapshot.id,
        conditionCandidates: conditionCandidates.map(({ label }) => ({
          label,
        })),
      };
    }

    const conditionFingerprint = await sha256Hex(
      JSON.stringify({
        resolverVersion: 3,
        label: selectedCandidate.label
          .normalize("NFKC")
          .toLocaleLowerCase("en-US"),
        selectionRule: "caregiver_selected_diagnosis_v1",
        sourceDocumentIds: [selectedCandidate.sourceDocumentId],
        sourceJobIds: [selectedCandidate.sourceJobId],
      }),
    );
    const metadata = serializePatientSnapshotMetadata({
      ...snapshotMetadata,
      condition: {
        label: selectedCandidate.label,
        source: "diagnosis_entity",
        selectionRule: "caregiver_selected_diagnosis_v1",
        sourceDocumentId: selectedCandidate.sourceDocumentId,
        sourceJobId: selectedCandidate.sourceJobId,
        selectedByUserId: input.requestedBy,
        selectedAt: now.toISOString(),
        resolverVersion: 3,
        conditionFingerprint,
        sourceDocumentIds: [selectedCandidate.sourceDocumentId],
        sourceJobIds: [selectedCandidate.sourceJobId],
      },
    });
    const updated = await db
      .update(patientContextSnapshots)
      .set({ metadata })
      .where(
        and(
          eq(patientContextSnapshots.id, snapshot.id),
          snapshot.metadata === null
            ? isNull(patientContextSnapshots.metadata)
            : eq(patientContextSnapshots.metadata, snapshot.metadata),
        ),
      )
      .returning({ id: patientContextSnapshots.id });
    if (updated.length === 0) {
      return { success: false, error: "server_error" };
    }
    conditionLabel = selectedCandidate.label;
  }
  const resolvedConditionLabel = conditionLabel ?? "";
  const conditionKey = createConditionKey(
    resolvedConditionLabel,
    snapshot?.inputHash ?? "unknown",
  );
  const includeMolecularTumorBoard = Boolean(
    input.sources.pathologyReport && input.sources.genomicsReport,
  );
  const childPlans = buildInitialChildPlans({
    runId,
    patientId: input.patientId,
    language: input.language,
    userRole: input.userRole,
    includeMolecularTumorBoard,
    sources: input.sources,
    now,
    orchestrationVersion,
    patientSnapshotId: snapshot?.id,
    patientSnapshotHash: snapshot?.inputHash,
    conditionKey,
    force: Boolean(recoverySourceId),
    recoverySourceId,
  });

  try {
    const created = await createRunAllPlanWithPayments({
      run: {
        id: runId,
        patientId: input.patientId,
        requestedBy: input.requestedBy,
        billingUserId: input.billingUserId,
        audience: "caregiver",
        language: input.language,
        orchestrationVersion,
        patientSnapshotId: snapshot?.id ?? null,
        patientSnapshotHash: snapshot?.inputHash ?? null,
        conditionKey: orchestrationVersion === 2 ? conditionKey : null,
        conditionLabel: orchestrationVersion === 2 ? conditionLabel : null,
        revision: orchestrationVersion === 2 ? 1 : 0,
        status: "planning",
        traceId,
        createdAt: now,
        updatedAt: now,
      },
      userId: input.billingUserId,
      userRole: input.userRole,
      childPlans,
      now,
    });

    if (!created.canProceed) {
      return {
        success: false,
        error: "payment_required",
        creditBalance: created.creditBalance,
        freeTrialRemaining: created.freeTrialRemaining,
      };
    }

    if (created.activeRunConflict) {
      return { success: false, error: "active_run_exists" };
    }

    if (orchestrationVersion === 2) {
      await persistV2Dependencies(runId, childPlans, now);
    }

    await dispatchRunAllRun(env, runId);

    return {
      success: true,
      runId,
      startedTools:
        orchestrationVersion === 2
          ? [
              "guidelineRecommendation",
              "trials",
              ...(includeMolecularTumorBoard
                ? (["molecularTumorBoard"] as const)
                : []),
            ]
          : ["guidelineRecommendation"],
      skippedTools: includeMolecularTumorBoard ? [] : ["molecularTumorBoard"],
    };
  } catch (error) {
    logger.error("Failed to start run-all orchestration", undefined, error);
    return { success: false, error: "server_error" };
  }
}

export async function getLatestRunAllPollingStatus(
  patientId: string,
  env?: Env,
): Promise<RunAllRunRow | null> {
  const caseRefresh = await getLatestCaseRefreshRunAllCompatibility(patientId);
  if (caseRefresh) return caseRefresh.run;
  let run = await db.query.runAllRuns.findFirst({
    where: eq(runAllRuns.patientId, patientId),
    orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
  });

  if (run && env && ACTIVE_RUN_STATUSES.includes(run.status as never)) {
    await dispatchRunAllRun(env, run.id);
    run = await db.query.runAllRuns.findFirst({
      where: eq(runAllRuns.id, run.id),
    });
  }

  return run ?? null;
}

export async function getLatestRunAllPollingSnapshot(
  patientId: string,
): Promise<RunAllPollingSnapshot | null> {
  const caseRefresh = await getLatestCaseRefreshRunAllCompatibility(patientId);
  if (caseRefresh) return caseRefresh;
  const run = await getLatestRunAllPollingStatus(patientId);
  if (!run) return null;

  const [children, latestSnapshot] = await Promise.all([
    db.query.runAllChildJobs.findMany({
      where: eq(runAllChildJobs.runId, run.id),
      orderBy: (table, { asc }) => [asc(table.createdAt)],
    }),
    db.query.patientContextSnapshots.findFirst({
      where: eq(patientContextSnapshots.patientId, patientId),
      orderBy: (table, { desc }) => [desc(table.generatedAt)],
    }),
  ]);

  return {
    run,
    children,
    basedOnEarlierSnapshot: Boolean(
      run.orchestrationVersion === 2 &&
        run.patientSnapshotHash &&
        latestSnapshot?.inputHash &&
        run.patientSnapshotHash !== latestSnapshot.inputHash,
    ),
  };
}

export async function dispatchRunAllRun(
  env: Env,
  runId: string,
): Promise<void> {
  const run = await db.query.runAllRuns.findFirst({
    where: eq(runAllRuns.id, runId),
  });
  if (!run) return;
  if (run.status === "planning") {
    const paymentPlanComplete = await recoverRunAllPaymentPlanning(runId);
    if (!paymentPlanComplete) return;
  }

  await reconcileRunAllRun(runId, env);
  await recoverStaleDispatchingChildren(runId);
  await resolveRecommendationAndUnblock(runId);
  await advanceV2Dependencies(runId);
  await advanceLegacySecondOpinion(runId);
  await dispatchReadyChildren(env, runId);
  await reconcileRunAllRun(runId, env);
  await recoverStaleDispatchingChildren(runId);
  await resolveRecommendationAndUnblock(runId);
  await advanceV2Dependencies(runId);
  await advanceLegacySecondOpinion(runId);
  await dispatchReadyChildren(env, runId);
  await reconcileRunAllRun(runId, env);
}

async function advanceLegacySecondOpinion(runId: string): Promise<void> {
  const run = await db.query.runAllRuns.findFirst({
    where: eq(runAllRuns.id, runId),
  });
  if (!run || run.orchestrationVersion === 2 || !run.recommendedGuidelineId) {
    return;
  }
  const [analysisChild, secondOpinionChild] = await Promise.all([
    getChild(runId, "guidelineAnalysis"),
    getChild(runId, "secondOpinion"),
  ]);
  if (
    analysisChild?.status !== "completed" ||
    secondOpinionChild?.status !== "blocked" ||
    secondOpinionChild.dependencyTool !== "guidelineAnalysis"
  ) {
    return;
  }
  const analysisJob = await db.query.guidelineJobs.findFirst({
    where: eq(guidelineJobs.id, analysisChild.jobId),
  });
  if (!analysisJob?.resultId) return;
  const now = new Date();
  await db
    .update(runAllChildJobs)
    .set({
      status: "planned",
      dependencyTool: null,
      payload: stringifyPayload({
        ...parsePayload(secondOpinionChild.payload),
        patientId: run.patientId,
        language: run.language,
        guidelineId: run.recommendedGuidelineId,
        analysisRunId: analysisJob.resultId,
      }),
      nextAttemptAt: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(runAllChildJobs.id, secondOpinionChild.id),
        eq(runAllChildJobs.status, "blocked"),
      ),
    );
}

export async function dispatchReadyChildren(
  env: Env,
  runId: string,
): Promise<void> {
  const now = new Date();
  const readyChildren = await db.query.runAllChildJobs.findMany({
    where: and(
      eq(runAllChildJobs.runId, runId),
      inArray(runAllChildJobs.status, ["planned", "ready"]),
      isNull(runAllChildJobs.dependencyTool),
      or(
        isNull(runAllChildJobs.nextAttemptAt),
        lte(runAllChildJobs.nextAttemptAt, now),
      ),
    ),
    orderBy: (table, { asc }) => [asc(table.createdAt)],
  });

  await runWithConcurrencyLimit(readyChildren, 4, async (child) => {
    const claimed = await claimChildForDispatch(child.id, now);
    if (claimed) await dispatchClaimedChild(env, claimed);
  });
}

async function recoverStaleDispatchingChildren(runId: string): Promise<void> {
  const now = new Date();
  const staleChildren = await db.query.runAllChildJobs.findMany({
    where: and(
      eq(runAllChildJobs.runId, runId),
      eq(runAllChildJobs.status, "dispatching"),
      or(
        isNull(runAllChildJobs.nextAttemptAt),
        lte(runAllChildJobs.nextAttemptAt, now),
      ),
    ),
    orderBy: (table, { asc }) => [asc(table.updatedAt)],
  });

  for (const child of staleChildren) {
    if (child.dispatchAttempts >= child.maxDispatchAttempts) {
      const expired = await db
        .update(runAllChildJobs)
        .set({
          status: "failed",
          lastError: "run_all_dispatch_lease_expired",
          nextAttemptAt: null,
          completedAt: now,
          updatedAt: now,
        })
        .where(staleDispatchingChildGuard(child))
        .returning({ id: runAllChildJobs.id });
      if (expired.length > 0) {
        await refundChildPayment(child, "run_all_dispatch_lease_expired");
      }
      continue;
    }

    await db
      .update(runAllChildJobs)
      .set({
        status: "planned",
        lastError: "run_all_dispatch_lease_expired",
        nextAttemptAt: null,
        updatedAt: now,
      })
      .where(staleDispatchingChildGuard(child));
  }
}

async function claimChildForDispatch(
  childId: string,
  now: Date,
): Promise<RunAllChildRow | null> {
  const leaseExpiresAt = new Date(now.getTime() + 60 * 1000);
  const [claimed] = await db
    .update(runAllChildJobs)
    .set({
      status: "dispatching",
      dispatchAttempts: sql`${runAllChildJobs.dispatchAttempts} + 1`,
      nextAttemptAt: leaseExpiresAt,
      updatedAt: now,
    })
    .where(
      and(
        eq(runAllChildJobs.id, childId),
        inArray(runAllChildJobs.status, ["planned", "ready"]),
        isNull(runAllChildJobs.dependencyTool),
        or(
          isNull(runAllChildJobs.nextAttemptAt),
          lte(runAllChildJobs.nextAttemptAt, now),
        ),
      ),
    )
    .returning();

  return claimed ?? null;
}

function dispatchingChildGuard(child: RunAllChildRow) {
  return and(
    eq(runAllChildJobs.id, child.id),
    eq(runAllChildJobs.status, "dispatching"),
    eq(runAllChildJobs.dispatchAttempts, child.dispatchAttempts),
    child.nextAttemptAt
      ? eq(runAllChildJobs.nextAttemptAt, child.nextAttemptAt)
      : isNull(runAllChildJobs.nextAttemptAt),
  );
}

function staleDispatchingChildGuard(child: RunAllChildRow) {
  return dispatchingChildGuard(child);
}

function observedChildGuard(child: RunAllChildRow) {
  return and(
    eq(runAllChildJobs.id, child.id),
    eq(runAllChildJobs.status, child.status),
    eq(runAllChildJobs.dispatchAttempts, child.dispatchAttempts),
    child.nextAttemptAt
      ? eq(runAllChildJobs.nextAttemptAt, child.nextAttemptAt)
      : isNull(runAllChildJobs.nextAttemptAt),
    eq(runAllChildJobs.updatedAt, child.updatedAt),
  );
}

async function dispatchClaimedChild(
  env: Env,
  child: RunAllChildRow,
): Promise<void> {
  const now = new Date();
  const attempts = child.dispatchAttempts;

  try {
    const run = await db.query.runAllRuns.findFirst({
      where: eq(runAllRuns.id, child.runId),
    });
    if (!run) {
      throw new Error("run_all_parent_missing");
    }

    const result = await dispatchChildByTool(env, run, child);
    if (result.status === "skipped") {
      const skipped = await db
        .update(runAllChildJobs)
        .set({
          status: "skipped",
          dispatchAttempts: attempts,
          lastError: result.reason,
          nextAttemptAt: null,
          completedAt: now,
          updatedAt: now,
        })
        .where(dispatchingChildGuard(child))
        .returning({ id: runAllChildJobs.id });
      if (skipped.length > 0) {
        await refundChildPayment(child, result.reason);
      }
      return;
    }

    if (result.status === "completed") {
      const nextPayload = mergeDispatchResultIntoPayload(
        parsePayload(child.payload),
        result,
      );

      const completed = await db
        .update(runAllChildJobs)
        .set({
          status: "completed",
          payload: stringifyPayload(nextPayload),
          dispatchAttempts: attempts,
          lastError: null,
          nextAttemptAt: null,
          dispatchedAt: now,
          completedAt: now,
          updatedAt: now,
        })
        .where(dispatchingChildGuard(child))
        .returning({ id: runAllChildJobs.id });
      if (completed.length > 0 && result.refundReason) {
        await refundChildPayment(child, result.refundReason);
      }
      return;
    }

    const queuedPayload = result.linkedJobId
      ? stringifyPayload({
          ...parsePayload(child.payload),
          linkedJobId: result.linkedJobId,
        })
      : child.payload;

    const queued = await db
      .update(runAllChildJobs)
      .set({
        status: run.orchestrationVersion === 2 ? "running" : "queued",
        payload: queuedPayload,
        dispatchAttempts: attempts,
        lastError: null,
        nextAttemptAt: null,
        dispatchedAt: now,
        updatedAt: now,
      })
      .where(dispatchingChildGuard(child))
      .returning({ id: runAllChildJobs.id });
    if (queued.length > 0 && result.refundReason) {
      await refundChildPayment(child, result.refundReason);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (attempts >= child.maxDispatchAttempts) {
      const failed = await db
        .update(runAllChildJobs)
        .set({
          status: "failed",
          dispatchAttempts: attempts,
          lastError: message,
          nextAttemptAt: null,
          completedAt: now,
          updatedAt: now,
        })
        .where(dispatchingChildGuard(child))
        .returning({ id: runAllChildJobs.id });
      if (failed.length > 0) {
        await refundChildPayment(child, "run_all_dispatch_failed");
      }
      return;
    }

    await db
      .update(runAllChildJobs)
      .set({
        status: "planned",
        dispatchAttempts: attempts,
        lastError: message,
        nextAttemptAt: nextRetryAt(now, attempts),
        updatedAt: now,
      })
      .where(dispatchingChildGuard(child));
  }
}

async function dispatchChildByTool(
  env: Env,
  run: RunAllRunRow,
  child: RunAllChildRow,
): Promise<DispatchChildResult> {
  const payload = parsePayload(child.payload);
  const language = payload.language || run.language;
  return RUN_ALL_TOOL_ADAPTERS[child.tool].dispatch(
    env,
    run,
    child,
    payload,
    language,
  );
}

function mergeDispatchResultIntoPayload(
  payload: ChildPayload,
  result: Extract<DispatchChildResult, { status: "completed" }>,
): ChildPayload {
  return {
    ...payload,
    ...(result.linkedJobId ? { linkedJobId: result.linkedJobId } : {}),
    ...(result.result === undefined
      ? {}
      : { recommendationResult: result.result }),
    ...(result.outcome ? { recommendationOutcome: result.outcome } : {}),
  };
}

function nextRetryAt(now: Date, attempts: number): Date {
  const minutes = Math.min(15, Math.max(1, attempts));
  return new Date(now.getTime() + minutes * 60 * 1000);
}

async function refundChildPayment(
  child: RunAllChildRow,
  reason: string,
): Promise<void> {
  if (!child.requiresPayment || !child.paymentRecordId) return;
  await refundPaymentRecord(child.paymentRecordId, reason);
}

function terminalChildRefundReason(child: RunAllChildRow): string | null {
  if (child.status === "failed") {
    return child.lastError ?? "run_all_child_failed";
  }

  if (child.status === "skipped" || child.status === "canceled") {
    return child.lastError ?? `run_all_child_${child.status}`;
  }

  if (child.status === "completed" && parsePayload(child.payload).linkedJobId) {
    return child.lastError ?? "run_all_child_reused_completed";
  }

  return null;
}

async function retryTerminalChildRefundIfNeeded(
  child: RunAllChildRow,
): Promise<void> {
  const reason = terminalChildRefundReason(child);
  if (!reason || !child.requiresPayment || !child.paymentRecordId) return;

  const paymentRecord = await db.query.jobPaymentRecords.findFirst({
    where: and(
      eq(jobPaymentRecords.id, child.paymentRecordId),
      inArray(
        jobPaymentRecords.paymentStatus,
        Array.from(REFUNDABLE_PAYMENT_STATUSES),
      ),
    ),
  });
  if (!paymentRecord) return;

  await refundChildPayment(child, reason);
}

async function resolveRecommendationAndUnblock(runId: string): Promise<void> {
  const run = await db.query.runAllRuns.findFirst({
    where: eq(runAllRuns.id, runId),
  });
  if (!run) return;

  const recommendationChild = await getChild(runId, "guidelineRecommendation");
  if (!recommendationChild) return;

  if (run.recommendedGuidelineId) {
    await unblockGuidelineDependents(run, run.recommendedGuidelineId);
    return;
  }

  if (recommendationChild.status === "completed") {
    const guidelineId =
      (await extractFirstGuidelineIdFromRecommendationChild(
        recommendationChild,
      )) ?? null;
    if (!guidelineId) {
      if (run.orchestrationVersion === 2) {
        const now = new Date();
        const notApplicable =
          await recommendationIsNotApplicable(recommendationChild);
        const code = notApplicable
          ? GUIDELINE_NOT_APPLICABLE_CODE
          : "guideline_recommendation_invalid_output";
        await db
          .update(runAllChildJobs)
          .set({
            status: notApplicable ? "skipped" : "failed",
            sanitizedErrorCode: code,
            lastError: code,
            completedAt: now,
            updatedAt: now,
          })
          .where(eq(runAllChildJobs.id, recommendationChild.id));
        await advanceV2Dependencies(runId);
        return;
      }
      await refundChildPayment(recommendationChild, "no_recommendations");
      await failRunAndRefundBlockedChildren(runId, "no_recommendations");
      return;
    }
    await saveRecommendedGuidelineAndUnblock(run, guidelineId);
    return;
  }

  if (
    recommendationChild.status === "failed" ||
    recommendationChild.status === "skipped" ||
    recommendationChild.status === "canceled"
  ) {
    if (run.orchestrationVersion === 2) {
      const state = classifyRunAllChildState(recommendationChild);
      if (
        state.phase === "terminal" &&
        state.outcome === "not_applicable" &&
        (recommendationChild.status !== "skipped" ||
          recommendationChild.sanitizedErrorCode !==
            GUIDELINE_NOT_APPLICABLE_CODE)
      ) {
        const now = new Date();
        await db
          .update(runAllChildJobs)
          .set({
            status: "skipped",
            sanitizedErrorCode: GUIDELINE_NOT_APPLICABLE_CODE,
            lastError: GUIDELINE_NOT_APPLICABLE_CODE,
            completedAt: recommendationChild.completedAt ?? now,
            updatedAt: now,
          })
          .where(eq(runAllChildJobs.id, recommendationChild.id));
      }
      await advanceV2Dependencies(runId);
      return;
    }
    const reason =
      recommendationChild.lastError ===
      "guideline_recommendation_not_applicable"
        ? "no_recommendations"
        : "recommendation_unavailable";
    await failRunAndRefundBlockedChildren(runId, reason);
  }
}

async function recommendationIsNotApplicable(
  child: RunAllChildRow,
): Promise<boolean> {
  const payload = parsePayload(child.payload);
  if (
    payload.recommendationOutcome === "not_applicable" ||
    isEmptyGuidelineRecommendationResult(payload.recommendationResult)
  ) {
    return true;
  }

  const jobIds = [payload.linkedJobId, child.jobId].filter(
    (jobId, index, values): jobId is string =>
      Boolean(jobId) && values.indexOf(jobId) === index,
  );
  for (const jobId of jobIds) {
    const job = await db.query.guidelineJobs.findFirst({
      where: eq(guidelineJobs.id, jobId),
    });
    if (!job?.result) continue;
    try {
      if (isEmptyGuidelineRecommendationResult(JSON.parse(job.result))) {
        return true;
      }
    } catch {
      // Invalid persisted output is an unexpected failure, not no-result.
    }
  }
  return false;
}

async function getChild(
  runId: string,
  tool: RunAllTool,
): Promise<RunAllChildRow | null> {
  const child = await db.query.runAllChildJobs.findFirst({
    where: and(
      eq(runAllChildJobs.runId, runId),
      eq(runAllChildJobs.tool, tool),
    ),
  });
  return child ?? null;
}

async function saveRecommendedGuidelineAndUnblock(
  run: RunAllRunRow,
  guidelineId: string,
): Promise<void> {
  const now = new Date();
  await db
    .update(runAllRuns)
    .set({
      recommendedGuidelineId: guidelineId,
      status: "dispatching",
      updatedAt: now,
    })
    .where(eq(runAllRuns.id, run.id));
  await db
    .insert(userGuidelineSelections)
    .values({
      patientId: run.patientId,
      selectedGuidelineId: guidelineId,
      selectedAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [userGuidelineSelections.patientId],
      set: {
        selectedGuidelineId: guidelineId,
        selectedAt: now,
        updatedAt: now,
      },
    });

  await unblockGuidelineDependents(run, guidelineId);
}

async function unblockGuidelineDependents(
  run: RunAllRunRow,
  guidelineId: string,
): Promise<void> {
  const now = new Date();
  const blockedChildren = await db.query.runAllChildJobs.findMany({
    where: and(
      eq(runAllChildJobs.runId, run.id),
      eq(runAllChildJobs.status, "blocked"),
      eq(runAllChildJobs.dependencyTool, "guidelineRecommendation"),
    ),
  });

  if (blockedChildren.length === 0) return;

  for (const child of blockedChildren) {
    const payload = {
      ...parsePayload(child.payload),
      patientId: run.patientId,
      language: run.language,
      guidelineId,
    };
    await db
      .update(runAllChildJobs)
      .set({
        status: "planned",
        dependencyTool: null,
        payload: stringifyPayload(payload),
        nextAttemptAt: null,
        updatedAt: now,
      })
      .where(eq(runAllChildJobs.id, child.id));
  }
}

async function advanceV2Dependencies(runId: string): Promise<void> {
  const run = await db.query.runAllRuns.findFirst({
    where: eq(runAllRuns.id, runId),
  });
  if (run?.orchestrationVersion !== 2) return;
  const children = await db.query.runAllChildJobs.findMany({
    where: eq(runAllChildJobs.runId, runId),
  });
  const dependencies = await db.query.runAllChildDependencies.findMany({
    where: eq(runAllChildDependencies.runId, runId),
  });
  const childrenById = new Map(children.map((child) => [child.id, child]));
  const now = new Date();

  for (const child of children) {
    if (child.status !== "waiting") continue;
    const prerequisites = dependencies
      .filter((edge) => edge.childJobId === child.id)
      .flatMap((edge) => {
        const prerequisite = childrenById.get(edge.prerequisiteChildJobId);
        return prerequisite ? [prerequisite] : [];
      });
    if (prerequisites.length === 0) continue;
    const prerequisiteStates = prerequisites.map((prerequisite) => ({
      prerequisite,
      state: classifyRunAllChildState(prerequisite),
    }));
    const unavailablePrerequisite = prerequisiteStates.find(
      ({ state }) =>
        state.phase === "terminal" && state.outcome !== "completed",
    );
    if (unavailablePrerequisite) {
      const prerequisiteState = unavailablePrerequisite.state;
      if (prerequisiteState.phase !== "terminal") continue;
      const expected =
        prerequisiteState.outcome === "not_applicable" ||
        (prerequisiteState.outcome === "dependency_unavailable" &&
          prerequisiteState.code === PREREQUISITE_NOT_APPLICABLE_CODE);
      const code = expected
        ? PREREQUISITE_NOT_APPLICABLE_CODE
        : (normalizeRunAllOutcomeCode(prerequisiteState.code) ??
          "dependency_unavailable");
      await db
        .update(runAllChildJobs)
        .set({
          status: "skipped",
          sanitizedErrorCode: code,
          lastError: code,
          completedAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(runAllChildJobs.id, child.id),
            eq(runAllChildJobs.status, "waiting"),
          ),
        );
      await refundChildPayment(child, code);
      continue;
    }
    if (
      !prerequisites.every(
        (prerequisite) => prerequisite.status === "completed",
      )
    ) {
      continue;
    }
    await db
      .update(runAllChildJobs)
      .set({
        status: "ready",
        dependencyTool: null,
        payload: stringifyPayload({
          ...parsePayload(child.payload),
          patientId: run.patientId,
          language: run.language,
          guidelineId: run.recommendedGuidelineId,
          patientSnapshotId: run.patientSnapshotId ?? undefined,
          patientSnapshotHash: run.patientSnapshotHash ?? undefined,
          conditionKey: run.conditionKey ?? undefined,
        }),
        nextAttemptAt: null,
        updatedAt: now,
      })
      .where(
        and(
          eq(runAllChildJobs.id, child.id),
          eq(runAllChildJobs.status, "waiting"),
        ),
      );
  }
}

async function failRunAndRefundBlockedChildren(
  runId: string,
  reason: string,
): Promise<void> {
  const now = new Date();
  const blockedChildren = await db.query.runAllChildJobs.findMany({
    where: and(
      eq(runAllChildJobs.runId, runId),
      inArray(runAllChildJobs.status, ["planned", "blocked"]),
    ),
  });

  for (const child of blockedChildren) {
    await refundChildPayment(child, reason);
  }

  await db
    .update(runAllRuns)
    .set({
      status: "failed",
      lastError: reason,
      completedAt: now,
      updatedAt: now,
    })
    .where(eq(runAllRuns.id, runId));

  for (const child of blockedChildren) {
    await db
      .update(runAllChildJobs)
      .set({
        status: "skipped",
        lastError: reason,
        completedAt: now,
        updatedAt: now,
      })
      .where(eq(runAllChildJobs.id, child.id));
  }
}

async function extractFirstGuidelineIdFromRecommendationChild(
  child: RunAllChildRow,
): Promise<string | null> {
  const payload = parsePayload(child.payload);
  const payloadGuidelineId = findGuidelineId(payload.recommendationResult);
  if (payloadGuidelineId) return payloadGuidelineId;

  if (payload.linkedJobId) {
    const linkedGuidelineId = await findGuidelineIdFromGuidelineJob(
      payload.linkedJobId,
    );
    if (linkedGuidelineId) return linkedGuidelineId;
  }

  return findGuidelineIdFromGuidelineJob(child.jobId);
}

const MIN_RUN_ALL_GUIDELINE_CONFIDENCE = 0.55;

async function findGuidelineIdFromGuidelineJob(
  jobId: string,
): Promise<string | null> {
  const job = await db.query.guidelineJobs.findFirst({
    where: eq(guidelineJobs.id, jobId),
  });
  if (!job?.result) return null;

  try {
    return findGuidelineId(JSON.parse(job.result));
  } catch {
    return null;
  }
}

function findGuidelineId(value: unknown): string | null {
  if (!value) return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findGuidelineId(item);
      if (found) return found;
    }
    return null;
  }
  if (typeof value !== "object") return null;

  const record = value as Record<string, unknown>;
  if (typeof record.guidelineId === "string" && record.guidelineId.trim()) {
    const confidence =
      typeof record.confidence === "number"
        ? record.confidence
        : typeof record.confidence === "string"
          ? Number(record.confidence)
          : Number.NaN;
    return Number.isFinite(confidence) &&
      confidence >= MIN_RUN_ALL_GUIDELINE_CONFIDENCE
      ? record.guidelineId.trim()
      : null;
  }

  for (const key of ["recommendations", "result", "data"]) {
    const found = findGuidelineId(record[key]);
    if (found) return found;
  }
  return null;
}

export async function reconcileRunAllRun(
  runId: string,
  env?: Env,
): Promise<void> {
  const children = await db.query.runAllChildJobs.findMany({
    where: eq(runAllChildJobs.runId, runId),
  });

  for (const child of children) {
    await reconcileChildStatus(child);
  }

  await reconcileParentStatus(runId, env);
}

async function reconcileChildStatus(child: RunAllChildRow): Promise<void> {
  if (
    child.status === "completed" ||
    child.status === "failed" ||
    child.status === "skipped" ||
    child.status === "canceled"
  ) {
    await retryTerminalChildRefundIfNeeded(child);
    return;
  }

  const status = await readUnderlyingChildStatus(child);
  if (!status) return;

  const now = new Date();
  if (status.status === "completed") {
    await db
      .update(runAllChildJobs)
      .set({
        status: "completed",
        lastError: null,
        completedAt: status.completedAt ?? now,
        updatedAt: now,
      })
      .where(observedChildGuard(child));
    return;
  }

  if (status.status === "failed") {
    const failed = await db
      .update(runAllChildJobs)
      .set({
        status: "failed",
        lastError: status.lastError,
        completedAt: status.completedAt ?? now,
        updatedAt: now,
      })
      .where(observedChildGuard(child))
      .returning({ id: runAllChildJobs.id });
    if (failed.length > 0) {
      await refundChildPayment(child, "run_all_child_failed");
    }
    return;
  }

  if (
    child.status !== "queued" &&
    child.status !== "running" &&
    child.status !== "retrying"
  ) {
    await db
      .update(runAllChildJobs)
      .set({
        status: "queued",
        updatedAt: now,
      })
      .where(observedChildGuard(child));
  }
}

async function readUnderlyingChildStatus(child: RunAllChildRow): Promise<{
  status: "active" | "completed" | "failed";
  completedAt: Date | null;
  lastError: string | null;
} | null> {
  return RUN_ALL_TOOL_ADAPTERS[child.tool].readUnderlyingStatus(child);
}

async function reconcileParentStatus(runId: string, env?: Env): Promise<void> {
  const currentRun = await db.query.runAllRuns.findFirst({
    where: eq(runAllRuns.id, runId),
  });
  if (!currentRun) return;
  if (
    TERMINAL_RUN_STATUSES.includes(
      currentRun.status as (typeof TERMINAL_RUN_STATUSES)[number],
    )
  ) {
    return;
  }

  const children = await db.query.runAllChildJobs.findMany({
    where: eq(runAllChildJobs.runId, runId),
  });
  if (currentRun.orchestrationVersion === 2) {
    const outcome = classifyRunAllParentOutcome(children);
    const now = new Date();
    const terminal = outcome.status !== "active";
    const updated = await db
      .update(runAllRuns)
      .set({
        status: outcome.status === "active" ? "processing" : outcome.status,
        lastError: outcome.code,
        completedAt: outcome.status === "active" ? null : now,
        updatedAt: now,
      })
      .where(
        and(eq(runAllRuns.id, runId), eq(runAllRuns.status, currentRun.status)),
      )
      .returning();
    if (terminal && updated[0]) {
      await emitRunAllOutcomeMetrics(env, updated[0], children);
    }
    return;
  }
  const nonSkipped = children.filter(
    (child) => child.status !== "skipped" && child.status !== "canceled",
  );
  const now = new Date();
  const allSkippedOrCanceled = children.length > 0 && nonSkipped.length === 0;
  const terminal =
    nonSkipped.length > 0 &&
    nonSkipped.every(
      (child) => child.status === "completed" || child.status === "failed",
    );
  const hasActive = nonSkipped.some((child) =>
    ACTIVE_CHILD_STATUSES.includes(
      child.status as (typeof ACTIVE_CHILD_STATUSES)[number],
    ),
  );

  let status: RunAllRunRow["status"] = "processing";
  let completedAt: Date | null = null;

  if (allSkippedOrCanceled) {
    status = children.every((child) => child.status === "canceled")
      ? "canceled"
      : "completed";
    completedAt = now;
  } else if (terminal) {
    const completedCount = nonSkipped.filter(
      (child) => child.status === "completed",
    ).length;
    const failedCount = nonSkipped.filter(
      (child) => child.status === "failed",
    ).length;

    if (completedCount === nonSkipped.length) {
      status = "completed";
    } else if (failedCount === nonSkipped.length) {
      status = "failed";
    } else {
      status = "partial_failed";
    }
    completedAt = now;
  } else if (hasActive) {
    status = "processing";
  }

  const updated = await db
    .update(runAllRuns)
    .set({
      status,
      completedAt,
      updatedAt: now,
    })
    .where(
      and(eq(runAllRuns.id, runId), eq(runAllRuns.status, currentRun.status)),
    )
    .returning();
  if (completedAt && updated[0]) {
    await emitRunAllOutcomeMetrics(env, updated[0], children);
  }
}

async function emitRunAllOutcomeMetrics(
  env: Env | undefined,
  run: RunAllRunRow,
  children: RunAllChildRow[],
): Promise<void> {
  if (!env?.METRICS) return;
  const paymentIds = children.flatMap((child) =>
    child.paymentRecordId ? [child.paymentRecordId] : [],
  );
  const payments =
    paymentIds.length > 0
      ? await db.query.jobPaymentRecords.findMany({
          where: inArray(jobPaymentRecords.id, paymentIds),
        })
      : [];
  const metrics = createMetricsDispatcher({
    dataset: env.METRICS,
    scope: "app",
  });
  for (const event of buildRunAllOutcomeMetrics({ run, children, payments })) {
    metrics.record("run_all.outcome", event);
  }
}

export async function recoverRunAllDispatches(env: Env): Promise<void> {
  const retryableRuns = await db
    .select({ id: runAllRuns.id })
    .from(runAllRuns)
    .where(inArray(runAllRuns.status, Array.from(ACTIVE_RUN_STATUSES)))
    .limit(25);

  for (const run of retryableRuns) {
    const paymentPlanComplete = await recoverRunAllPaymentPlanning(run.id);
    if (!paymentPlanComplete) continue;
    await resolveRecommendationAndUnblock(run.id);
    await dispatchRunAllRun(env, run.id);
  }
}
