import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, desc, eq, gt } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { trialAssessmentReleaseAuthorizations } from "~/lib/database/schema";

import {
  parseAssessmentReleaseState,
  type ReleaseApproval,
  resolveAssessmentBoundaryAccess,
  resolveAssessmentGenerationBoundaryAccess,
  resolveRawAssessmentBoundaryAccess,
} from "~/lib/trial-candidate-assessment";

function parseStringArray(value: string): string[] | null {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) &&
      parsed.every((item) => typeof item === "string")
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function parseApprovals(value: string): ReleaseApproval[] | null {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return null;
    const allowedKinds = new Set([
      "clinical",
      "governance",
      "legal",
      "operations",
    ]);
    return parsed.every(
      (item) =>
        item &&
        typeof item === "object" &&
        allowedKinds.has(String(Reflect.get(item, "kind"))) &&
        typeof Reflect.get(item, "actorId") === "string" &&
        typeof Reflect.get(item, "approvedAt") === "string" &&
        typeof Reflect.get(item, "expiresAt") === "string" &&
        typeof Reflect.get(item, "evidenceVersion") === "string",
    )
      ? (parsed as ReleaseApproval[])
      : null;
  } catch {
    return null;
  }
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => `${JSON.stringify(key)}:${stableJson(child)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export async function buildReleaseAuthorizationEvidenceDigest(
  value: unknown,
): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(stableJson(value)),
  );
  return `sha256:${Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")}`;
}

export async function validatePersistedReleaseAuthorization(
  authorization:
    | typeof trialAssessmentReleaseAuthorizations.$inferSelect
    | undefined,
  expected: {
    targetState: "limited" | "active";
    benchmarkVersion?: string;
    conformanceVersion?: string;
    policyBundleVersion?: string;
    now: Date;
  },
): Promise<{ allowed: boolean; reasons: string[] } | undefined> {
  if (!authorization) return undefined;
  const reasons = parseStringArray(authorization.reasonsJson);
  const approvals = parseApprovals(authorization.approvedByJson);
  if (!reasons || !approvals) return undefined;
  const evidenceVersion = [
    authorization.benchmarkVersion,
    authorization.conformanceVersion,
    authorization.contractVersion,
    authorization.policyBundleVersion,
  ].join("|");
  const requiredKinds = new Set<ReleaseApproval["kind"]>([
    "clinical",
    "governance",
    "legal",
    "operations",
  ]);
  const now = expected.now.getTime();
  for (const approval of approvals) {
    if (
      approval.actorId.trim() &&
      approval.evidenceVersion === evidenceVersion &&
      Date.parse(approval.approvedAt) <= now &&
      Date.parse(approval.expiresAt) > now
    ) {
      requiredKinds.delete(approval.kind);
    }
  }
  const digest = await buildReleaseAuthorizationEvidenceDigest({
    targetState: authorization.targetState,
    allowed: authorization.allowed,
    reasons,
    benchmarkVersion: authorization.benchmarkVersion,
    conformanceVersion: authorization.conformanceVersion,
    contractVersion: authorization.contractVersion,
    policyBundleVersion: authorization.policyBundleVersion,
    sourceHealth: authorization.sourceHealth,
    approvals,
    approvedAt: authorization.approvedAt.toISOString(),
    expiresAt: authorization.expiresAt.toISOString(),
    rollbackReady: authorization.rollbackReady,
    monitoringReady: authorization.monitoringReady,
  });
  const valid =
    authorization.targetState === expected.targetState &&
    authorization.allowed &&
    reasons.length === 0 &&
    authorization.contractVersion === "trial-candidate-assessment/1" &&
    authorization.benchmarkVersion === expected.benchmarkVersion &&
    authorization.conformanceVersion === expected.conformanceVersion &&
    authorization.policyBundleVersion === expected.policyBundleVersion &&
    authorization.sourceHealth === "healthy" &&
    authorization.monitoringReady &&
    authorization.rollbackReady &&
    authorization.approvedAt.getTime() <= now &&
    authorization.expiresAt.getTime() > now &&
    requiredKinds.size === 0 &&
    authorization.evidenceDigest === digest;
  return valid ? { allowed: true, reasons: [] } : undefined;
}

export function resolveCurrentAssessmentGenerationAccess(actorRole: string) {
  const env = getRuntimeEnv() as Env & Record<string, string | undefined>;
  return resolveAssessmentGenerationBoundaryAccess({
    environment: env.ENVIRONMENT ?? "production",
    releaseState: parseAssessmentReleaseState(
      env.TRIAL_CANDIDATE_ASSESSMENT_RELEASE_STATE,
    ),
    actorRole,
    ownerActivationApproved:
      env.TRIAL_CANDIDATE_ASSESSMENT_OWNER_ACTIVATION_APPROVED === "true",
  });
}

export function isCurrentAssessmentOwnerActivationApproved(): boolean {
  const env = getRuntimeEnv() as Env & Record<string, string | undefined>;
  return (
    parseAssessmentReleaseState(
      env.TRIAL_CANDIDATE_ASSESSMENT_RELEASE_STATE,
    ) === "active" &&
    env.TRIAL_CANDIDATE_ASSESSMENT_RELEASE_EVIDENCE_VERIFIED === "true" &&
    env.TRIAL_CANDIDATE_ASSESSMENT_OWNER_ACTIVATION_APPROVED === "true"
  );
}

export async function resolveCurrentAssessmentBoundaryAccess(input: {
  actorRole: string;
  patientInLimitedCohort?: boolean;
  raw?: boolean;
}): Promise<boolean> {
  const env = getRuntimeEnv() as Env & Record<string, string | undefined>;
  const releaseState = parseAssessmentReleaseState(
    env.TRIAL_CANDIDATE_ASSESSMENT_RELEASE_STATE,
  );
  const authorization =
    releaseState === "limited" || releaseState === "active"
      ? await db.query.trialAssessmentReleaseAuthorizations.findFirst({
          where: and(
            eq(trialAssessmentReleaseAuthorizations.targetState, releaseState),
            eq(trialAssessmentReleaseAuthorizations.allowed, true),
            eq(trialAssessmentReleaseAuthorizations.rollbackReady, true),
            eq(trialAssessmentReleaseAuthorizations.monitoringReady, true),
            gt(trialAssessmentReleaseAuthorizations.expiresAt, new Date()),
          ),
          orderBy: [desc(trialAssessmentReleaseAuthorizations.approvedAt)],
        })
      : null;
  const validatedAuthorization =
    releaseState === "limited" || releaseState === "active"
      ? await validatePersistedReleaseAuthorization(
          authorization ?? undefined,
          {
            targetState: releaseState,
            benchmarkVersion: env.TRIAL_CANDIDATE_ASSESSMENT_BENCHMARK_VERSION,
            conformanceVersion:
              env.TRIAL_CANDIDATE_ASSESSMENT_CONFORMANCE_VERSION,
            policyBundleVersion:
              env.TRIAL_CANDIDATE_ASSESSMENT_POLICY_BUNDLE_VERSION,
            now: new Date(),
          },
        )
      : undefined;
  const access = {
    environment: env.ENVIRONMENT ?? "production",
    releaseState,
    actorRole: input.actorRole,
    patientInLimitedCohort: input.patientInLimitedCohort ?? false,
    releaseEvidenceVerified:
      env.TRIAL_CANDIDATE_ASSESSMENT_RELEASE_EVIDENCE_VERIFIED === "true",
    ownerActivationApproved: isCurrentAssessmentOwnerActivationApproved(),
    releaseAuthorization: validatedAuthorization,
  };
  return input.raw
    ? resolveRawAssessmentBoundaryAccess(access)
    : resolveAssessmentBoundaryAccess(access);
}
