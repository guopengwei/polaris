import type { Database } from "~/lib/database/db.server";
import {
  caseRefreshDependencies,
  caseRefreshItems,
  guidelineJobs,
  llmJobs,
  releaseContracts,
} from "~/lib/database/schema";

/** Attach a validated analysis artifact to the exact prerequisite edge. */
export async function seedCaseRefreshAnalysisPrerequisite(
  db: Database,
  input: {
    refreshId: string;
    dependentItemId: string;
    patientId: string;
    releaseSetId: string;
    analysisId: string;
    guidelineId: string;
    model: string;
    policyVersion: string;
    promptVersion: number;
    schemaVersion: number;
    at: Date;
  },
) {
  const itemId = `${input.dependentItemId}:analysis-item`;
  const jobId = `${input.dependentItemId}:analysis-job`;
  await db
    .insert(releaseContracts)
    .values({
      id: `${input.releaseSetId}:analysis-contract`,
      releaseSetId: input.releaseSetId,
      reportFamily: "guideline_analysis",
      model: input.model,
      policyVersion: input.policyVersion,
      promptVersion: input.promptVersion,
      schemaVersion: input.schemaVersion,
      createdAt: input.at,
    })
    .onConflictDoNothing();
  await db.insert(llmJobs).values({
    id: jobId,
    worker: "guideline",
    jobType: "analysis",
    patientId: input.patientId,
    status: "completed",
    refreshItemId: itemId,
    releaseSetId: input.releaseSetId,
    policyVersion: input.policyVersion,
    promptVersion: input.promptVersion,
    schemaVersion: input.schemaVersion,
    resultRef: input.analysisId,
    availableAt: input.at,
    queuedAt: input.at,
    createdAt: input.at,
    updatedAt: input.at,
  });
  await db.insert(guidelineJobs).values({
    id: jobId,
    type: "analysis",
    patientId: input.patientId,
    guidelineId: input.guidelineId,
    status: "completed",
    resultId: input.analysisId,
    queuedAt: input.at,
    createdAt: input.at,
    updatedAt: input.at,
  });
  await db.insert(caseRefreshItems).values({
    id: itemId,
    refreshId: input.refreshId,
    workType: "guideline_analysis",
    sequence: 2,
    admissionWeight: 2,
    status: "completed",
    canonicalJobId: jobId,
    resultArtifactId: input.analysisId,
    initializedAt: input.at,
    createdAt: input.at,
    updatedAt: input.at,
  });
  await db.insert(caseRefreshDependencies).values({
    id: `${input.dependentItemId}:analysis-edge`,
    refreshId: input.refreshId,
    itemId: input.dependentItemId,
    prerequisiteItemId: itemId,
    createdAt: input.at,
  });
}
