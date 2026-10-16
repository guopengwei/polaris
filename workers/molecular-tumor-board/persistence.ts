import type { getWorkerDb } from "@workers/shared/database";
import { finalizeJobPayment } from "@workers/shared/payment";
import { and, eq, inArray } from "drizzle-orm";
import type { MtbResult } from "~/lib/analysis-report/mtb-result";
import {
  aiTaskOutputs,
  aiTasks,
  molecularTumorBoardReports,
} from "~/lib/database/schema";
import { releaseFailedAnalysisReportUpgradeJob } from "~/lib/services/analysis-report-upgrade.server";
import { cleanMolecularTumorBoardReportMarkdown } from "~/lib/services/molecular-tumor-board-report-cleanup";
import { MOLECULAR_TUMOR_BOARD_TASK_TYPE } from "./constants";
import type {
  MolecularTumorBoardStructuredExtraction,
  MolecularTumorBoardTaskWriteGuard,
} from "./types";

export async function upsertTumorBoardOutput(
  db: ReturnType<typeof getWorkerDb>,
  input: {
    taskId: string;
    reportMarkdown: string;
    structuredResult?: MtbResult | null;
    metadata: Record<string, unknown>;
    extraction: MolecularTumorBoardStructuredExtraction | null;
  },
) {
  const now = new Date();
  const cleanReport = cleanMolecularTumorBoardReportMarkdown(
    input.reportMarkdown,
  );
  const outputResult = {
    reportMarkdown: cleanReport,
    extraction: input.extraction,
    structuredResult: input.structuredResult ?? null,
  };

  await db
    .insert(aiTaskOutputs)
    .values({
      taskId: input.taskId,
      artifactType: "molecular_tumor_board_report",
      artifactKey: "latest",
      result: JSON.stringify(outputResult),
      metadata: JSON.stringify(input.metadata),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [aiTaskOutputs.taskId],
      set: {
        artifactType: "molecular_tumor_board_report",
        artifactKey: "latest",
        result: JSON.stringify(outputResult),
        metadata: JSON.stringify(input.metadata),
        updatedAt: now,
      },
    });
}

export async function markMolecularTumorBoardFailure(
  db: ReturnType<typeof getWorkerDb>,
  input: {
    taskId: string;
    patientId?: string;
    error: string;
    completedAt?: Date;
    expectedAttempts?: number;
    expectedTraceId?: string;
  },
) {
  const timestamp = input.completedAt ?? new Date();
  const updated = await db
    .update(aiTasks)
    .set({
      status: "failed",
      lastError: input.error,
      completedAt: timestamp,
      updatedAt: timestamp,
    })
    .where(
      buildMolecularTumorBoardTaskWhere({
        taskId: input.taskId,
        patientId: input.patientId,
        statuses: ["queued", "processing"],
        guard:
          typeof input.expectedAttempts === "number" &&
          typeof input.expectedTraceId === "string"
            ? {
                expectedAttempts: input.expectedAttempts,
                expectedTraceId: input.expectedTraceId,
              }
            : null,
      }),
    )
    .returning({ id: aiTasks.id });

  if (updated.length === 0) {
    return false;
  }

  await db
    .update(molecularTumorBoardReports)
    .set({
      status: "failed",
      lastError: input.error,
      completedAt: timestamp,
      updatedAt: timestamp,
    })
    .where(eq(molecularTumorBoardReports.id, input.taskId));

  await finalizeJobPayment(db, input.taskId, "molecular_tumor_board", false);
  await releaseFailedAnalysisReportUpgradeJob({
    database: db,
    engine: "molecular_tumor_board",
    jobId: input.taskId,
    error: input.error,
  });
  return true;
}

export function buildMolecularTumorBoardTaskWhere(input: {
  taskId: string;
  patientId?: string;
  statuses:
    | readonly ["queued"]
    | readonly ["processing"]
    | readonly ["queued", "processing"];
  guard?: MolecularTumorBoardTaskWriteGuard | null;
}) {
  const conditions = [
    eq(aiTasks.id, input.taskId),
    eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
  ];

  if (input.patientId) {
    conditions.push(eq(aiTasks.patientId, input.patientId));
  }

  if (input.statuses.length === 1) {
    conditions.push(eq(aiTasks.status, input.statuses[0]));
  } else {
    conditions.push(inArray(aiTasks.status, input.statuses));
  }

  if (input.guard) {
    conditions.push(eq(aiTasks.attempts, input.guard.expectedAttempts));
    conditions.push(eq(aiTasks.traceId, input.guard.expectedTraceId));
  }

  return and(...conditions);
}

export function attachTaskWriteGuard(
  error: Error,
  guard: MolecularTumorBoardTaskWriteGuard,
) {
  (
    error as Error & {
      mtbTaskWriteGuard?: MolecularTumorBoardTaskWriteGuard;
    }
  ).mtbTaskWriteGuard = guard;
  return error;
}

export function readTaskWriteGuard(
  error: Error,
): MolecularTumorBoardTaskWriteGuard | null {
  const guard = (
    error as Error & {
      mtbTaskWriteGuard?: MolecularTumorBoardTaskWriteGuard;
    }
  ).mtbTaskWriteGuard;

  if (
    guard &&
    typeof guard.expectedAttempts === "number" &&
    typeof guard.expectedTraceId === "string"
  ) {
    return guard;
  }

  return null;
}
