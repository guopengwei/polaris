import { and, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  trialCandidateAssessmentPackages,
  trialCandidateAssessments,
} from "~/lib/database/schema";
import {
  getTrialCandidateAssessment,
  releasedAssessmentFilter,
} from "~/lib/trial-candidate-assessment/persistence.server";
import {
  assessmentContractForVersion,
  resolveTrialCandidateAssessmentStagingVersion,
} from "~/lib/trial-candidate-assessment/runtime";
import type { LlmJobRow } from "./llm-jobs/mirror";
import { safeParseObject } from "./llm-jobs/utils";

export function readAssessmentRuntime(value: unknown) {
  const runtime =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : safeParseObject(typeof value === "string" ? value : null);
  if (!runtime) return null;
  const flag = (key: string) =>
    typeof runtime[key] === "string" ? runtime[key] : undefined;
  return {
    environment: flag("environment"),
    v2Flag: flag("v2Flag"),
    v3Flag: flag("v3Flag"),
    v4Flag: flag("v4Flag"),
    v5Flag: flag("v5Flag"),
  };
}

/** The released marker is the immutable commit point, not a stale head or
 * an R2 staging artifact. Resolve it before any network work on redelivery. */
export async function recoverTrialAssessmentCompletion(
  db: DrizzleD1Database<typeof schema>,
  job: LlmJobRow,
) {
  if (
    job.worker !== "trial-matcher" ||
    job.jobType !== "trial-candidate-assessment"
  )
    return undefined;
  const payload = safeParseObject(job.payload);
  const runtime = readAssessmentRuntime(payload?.runtime);
  if (
    !runtime ||
    payload?.patientId !== job.patientId ||
    typeof payload.expectedSnapshotId !== "string" ||
    !payload.expectedSnapshotId
  )
    return undefined;

  let version: ReturnType<typeof resolveTrialCandidateAssessmentStagingVersion>;
  try {
    version = resolveTrialCandidateAssessmentStagingVersion(runtime);
  } catch {
    return undefined;
  }
  const contract = assessmentContractForVersion(version);
  const marker = await db.query.trialCandidateAssessments.findFirst({
    columns: {
      supersedesAssessmentId: true,
      payloadDigest: true,
      packageId: true,
      storageFormat: true,
      packageDigest: true,
    },
    where: and(
      releasedAssessmentFilter(),
      eq(trialCandidateAssessments.id, job.id),
      eq(trialCandidateAssessments.patientId, job.patientId),
      eq(trialCandidateAssessments.snapshotId, payload.expectedSnapshotId),
      eq(trialCandidateAssessments.contractVersion, contract),
      eq(trialCandidateAssessments.lifecycle, "current"),
      eq(trialCandidateAssessments.createdAt, job.createdAt),
    ),
  });
  if (!marker || marker.supersedesAssessmentId === job.id) return undefined;
  if (version === 1) {
    if (
      marker.packageId ||
      marker.packageDigest ||
      (marker.storageFormat && marker.storageFormat !== "inline-json/1")
    )
      return undefined;
    const verified = await getTrialCandidateAssessment(db, {
      assessmentId: job.id,
      patientId: job.patientId,
      enabled: true,
    });
    if (!verified) return undefined;
  } else {
    if (
      marker.storageFormat !== "r2-package-gzip/1" ||
      marker.packageId !== job.id ||
      !marker.packageDigest ||
      marker.payloadDigest !== marker.packageDigest
    )
      return undefined;
    const manifest = await db.query.trialCandidateAssessmentPackages.findFirst({
      columns: { id: true },
      where: and(
        eq(trialCandidateAssessmentPackages.id, marker.packageId),
        eq(trialCandidateAssessmentPackages.patientId, job.patientId),
        eq(
          trialCandidateAssessmentPackages.snapshotId,
          payload.expectedSnapshotId,
        ),
        eq(trialCandidateAssessmentPackages.contractVersion, contract),
        eq(
          trialCandidateAssessmentPackages.packageArtifactDigest,
          marker.packageDigest,
        ),
      ),
    });
    if (!manifest) return undefined;
  }
  return { status: "completed" as const, resultRef: job.id };
}
