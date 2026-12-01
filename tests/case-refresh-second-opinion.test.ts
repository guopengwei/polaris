import { randomUUID } from "node:crypto";
import { hydrateSecondOpinionMessageFromCanonicalJob } from "@workers/second-opinion/queue-payload";
import { assertLlmJobQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { WORKLOAD_DEFINITIONS } from "~/lib/case-refresh/workloads";
import {
  caseRefreshes,
  caseRefreshItems,
  guidelineAnalysisRuns,
  guidelineJobs,
  llmJobs,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { seedLineageSnapshot } from "./utils/analysis-lineage-fixtures";
import { seedCaseRefreshAnalysisPrerequisite } from "./utils/case-refresh-analysis-fixture";
import { createTestContext } from "./utils/test-env";

it("dispatches Case Refresh second opinions with the worker's default question identity", async () => {
  const context = await createTestContext({ seed: false });
  try {
    const patientId = randomUUID();
    const releaseSetId = randomUUID();
    const analysisId = randomUUID();
    const snapshotId = randomUUID();
    const refreshItemId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      emailVerified: true,
      name: "Fixture",
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(releaseSets).values({
      id: releaseSetId,
      gitSha: "a".repeat(40),
      lockfileDigest: "sha256:fixture",
      migrationHighWaterMark: "0063",
      manifestDigest: "sha256:fixture",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    await seedLineageSnapshot(context.db, {
      snapshotId,
      patientId,
      contextHash: "fixture-context-hash",
      at: now,
      summary: "Fixture summary",
    });
    await context.db.insert(guidelineAnalysisRuns).values({
      id: analysisId,
      patientId,
      snapshotId,
      guidelineId: "current-care-plan",
      contextHash: "fixture-context-hash",
      analysis: "Fixture analysis",
      status: "completed",
      model: "fixture-model",
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(caseRefreshes).values({
      id: refreshItemId,
      patientId,
      snapshotId,
      releaseSetId,
      trigger: "document_change",
      actorKind: "system",
      billingOwnerId: patientId,
      policyVersion: "fixture-policy",
      idempotencyKey: refreshItemId,
      initializedRevision: 1,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(caseRefreshItems).values({
      id: refreshItemId,
      refreshId: refreshItemId,
      workType: "second_opinion",
      sequence: 3,
      admissionWeight: 3,
      createdAt: now,
      updatedAt: now,
    });
    await seedCaseRefreshAnalysisPrerequisite(context.db, {
      refreshId: refreshItemId,
      dependentItemId: refreshItemId,
      patientId,
      releaseSetId,
      analysisId,
      guidelineId: "current-care-plan",
      model: "fixture-model",
      policyVersion: "fixture-policy",
      promptVersion: 1,
      schemaVersion: 1,
      at: now,
    });
    context.env.SECOND_OPINION_QUEUE = context.queues.ai;
    const result = await WORKLOAD_DEFINITIONS.second_opinion.dispatch({
      db: context.db,
      env: context.env,
      patientId,
      snapshotId,
      snapshotHash: "fixture-context-hash",
      snapshotMetadata: JSON.stringify({ sourceInsights: [] }),
      refreshItemId,
      requestedBy: null,
      billingOwnerId: patientId,
      releaseSetId,
      policyVersion: "fixture-policy",
      language: "en",
      contract: { model: "fixture-model", promptVersion: 2, schemaVersion: 2 },
    });
    expect(result.status).toBe("queued");
    const message = assertLlmJobQueueMessage(context.queues.ai.drain()[0]);
    const job = await context.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, message.jobId),
    });
    if (!job) throw new Error("Missing canonical job");
    expect(hydrateSecondOpinionMessageFromCanonicalJob(job)).toMatchObject({
      jobId: message.jobId,
      questionHash: "default-no-questions",
      analysisRunId: analysisId,
    });
    const legacy = await context.db.query.guidelineJobs.findFirst({
      where: eq(guidelineJobs.id, message.jobId),
    });
    expect(legacy?.questionHash).toBe("default-no-questions");
  } finally {
    context.dispose();
  }
});
