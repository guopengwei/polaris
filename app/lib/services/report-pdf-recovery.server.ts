import { getQueueBinding } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { createLogger } from "@workers/shared/logger";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { and, eq, isNull, lt } from "drizzle-orm";

import { guidelineAnalysisRuns } from "~/lib/database/schema";

type StaleGuidelinePdf = {
  id: string;
  patientId: string;
  language: string;
};

type RecoveryDependencies = {
  loadCandidates: (env: Env, staleBefore: Date) => Promise<StaleGuidelinePdf[]>;
  enqueue: typeof enqueueReportPdfJob;
};

const STALE_AFTER_MS = 2 * 60 * 1_000;
const RECOVERY_BATCH_SIZE = 25;

async function loadCandidates(
  env: Env,
  staleBefore: Date,
): Promise<StaleGuidelinePdf[]> {
  return getWorkerDb(env)
    .select({
      id: guidelineAnalysisRuns.id,
      patientId: guidelineAnalysisRuns.patientId,
      language: guidelineAnalysisRuns.language,
    })
    .from(guidelineAnalysisRuns)
    .where(
      and(
        eq(guidelineAnalysisRuns.status, "completed"),
        isNull(guidelineAnalysisRuns.pdfKey),
        lt(guidelineAnalysisRuns.updatedAt, staleBefore),
      ),
    )
    .limit(RECOVERY_BATCH_SIZE);
}

const defaultDependencies: RecoveryDependencies = {
  loadCandidates,
  enqueue: enqueueReportPdfJob,
};

export async function recoverStaleGuidelinePdfs(
  env: Env,
  options: {
    now?: Date;
    dependencies?: RecoveryDependencies;
  } = {},
) {
  const dependencies = options.dependencies ?? defaultDependencies;
  const staleBefore = new Date(
    (options.now ?? new Date()).getTime() - STALE_AFTER_MS,
  );
  const candidates = await dependencies.loadCandidates(env, staleBefore);
  const queue = getQueueBinding(env, "pdf");
  const logger = createLogger("app", { task: "stale-guideline-pdf-repair" });
  let enqueued = 0;

  for (const candidate of candidates) {
    const accepted = await dependencies.enqueue({
      queue,
      logger,
      reportType: "guideline",
      reportId: candidate.id,
      patientId: candidate.patientId,
      language: candidate.language,
      metadata: { source: "scheduled-stale-pdf-repair" },
    });
    if (accepted) enqueued += 1;
  }

  return {
    scanned: candidates.length,
    enqueued,
    failed: candidates.length - enqueued,
  };
}
