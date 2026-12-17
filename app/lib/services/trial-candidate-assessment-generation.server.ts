import {
  type Env,
  getR2Binding,
  getRuntimeEnv,
} from "@workers/shared/bindings";
import { desc, eq, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  trialCandidateShadowRuns,
  trialRegistrySourceAdmissions,
} from "~/lib/database/schema";
import {
  applyDiscoveryFitPolicy,
  applyDiscoveryFitPolicyV2,
  clusterRegistryVersions,
  createTrialCandidateAssessmentStore,
  generateCandidateCorpus,
  legacyReferralBlock,
  type RegistrySourceAdmission,
  resolveTrialCandidateAssessmentStagingVersion,
  runTrialCandidateAssessment,
  type TrialAssessmentJobInput,
  type TrialCandidateAssessment,
  validateSourceAdmission,
} from "~/lib/trial-candidate-assessment";
import { assessmentContractForVersion } from "~/lib/trial-candidate-assessment/runtime";
import { trialRecruitment } from "~/lib/trial-recruitment";
import {
  type ClinicalTrialsGovDiscoveryPlan,
  retrieveClinicalTrialsGovLanes,
} from "./clinical-trials-gov-candidate-source.server";
import { clampTrialAssessmentLimit } from "./trial-matching/constants";

export interface AssessmentSourceInput {
  admissionId: string;
  source: "ClinicalTrials.gov";
  discoveryPlan: ClinicalTrialsGovDiscoveryPlan;
}

export interface TrialCandidateAssessmentGenerationInput
  extends Omit<TrialAssessmentJobInput, "sources" | "registryVersions"> {
  sources: AssessmentSourceInput[];
  releasedAssessmentId: string;
  assessmentLimit?: number;
}

export interface TrialCandidateAssessmentGenerationResult {
  assessment: TrialCandidateAssessment;
  influenceAllowed: false;
  releasedAssessmentId: string;
  telemetry: {
    candidateCount: number;
    unknownFindingCount: number;
    sourceFailureCount: number;
    abstentionCount: number;
    partialSourceCount: number;
    durationMs: number;
    contractVersion: string;
    status: "healthy" | "warning" | "shutdown";
    schemaDrift: boolean;
  };
}

export interface GenerationOptions {
  fetcher?: typeof fetch;
  artifacts?: R2Bucket;
  runtime?: {
    environment: string | undefined;
    v2Flag: string | undefined;
    v3Flag?: string | undefined;
    v4Flag?: string | undefined;
    v5Flag?: string | undefined;
  };
  sourceDriftGuard?: () => Promise<void>;
  notify?: (input: {
    severity: "warning" | "critical";
    kind: string;
    message: string;
    context: Record<string, string | number | boolean>;
  }) => Promise<void>;
}

function admittedSource(
  row: typeof trialRegistrySourceAdmissions.$inferSelect,
): RegistrySourceAdmission {
  if (!/^sha256:[a-f0-9]{64}$/i.test(row.evidenceDigest)) {
    throw new Error("registry-admission-evidence-digest-invalid");
  }
  return {
    source: row.source,
    permittedUse: row.permittedUse,
    approvedBy: row.approvedBy,
    approvedAt: row.approvedAt.toISOString(),
    legalEvidenceId: row.legalEvidenceId,
    refreshExpectationHours: row.refreshExpectationHours,
    accountableOwner: row.accountableOwner,
    enabled: row.enabled,
  };
}

async function createAndSaveTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  input: TrialCandidateAssessmentGenerationInput,
  mode: "active" | "shadow",
  options: GenerationOptions = {},
) {
  const startedAt = Date.now();
  if (mode === "shadow" && !input.releasedAssessmentId) {
    throw new Error("shadow-released-assessment-required");
  }
  if (input.sources.length === 0) throw new Error("registry-source-required");
  const runtimeEnv = options.runtime
    ? undefined
    : (getRuntimeEnv() as Env & Record<string, string | undefined>);
  const environment = options.runtime?.environment ?? runtimeEnv?.ENVIRONMENT;
  const stagingVersion = resolveTrialCandidateAssessmentStagingVersion({
    environment,
    v2Flag:
      options.runtime?.v2Flag ??
      runtimeEnv?.TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING,
    v3Flag:
      options.runtime?.v3Flag ??
      runtimeEnv?.TRIAL_CANDIDATE_ASSESSMENT_V3_STAGING,
    v4Flag:
      options.runtime?.v4Flag ??
      runtimeEnv?.TRIAL_CANDIDATE_ASSESSMENT_V4_STAGING,
    v5Flag:
      options.runtime?.v5Flag ??
      runtimeEnv?.TRIAL_CANDIDATE_ASSESSMENT_V5_STAGING,
  });
  if (environment === "staging" && stagingVersion === 1) {
    throw new Error("trial-candidate-assessment-staging-generation-suspended");
  }
  const generated = [];
  for (const sourceInput of input.sources) {
    const admissionRow = await db.query.trialRegistrySourceAdmissions.findFirst(
      { where: eq(trialRegistrySourceAdmissions.id, sourceInput.admissionId) },
    );
    if (!admissionRow || admissionRow.source !== sourceInput.source) {
      throw new Error("registry-source-admission-mismatch");
    }
    validateSourceAdmission(admittedSource(admissionRow));
    const retrievalStartedAt = new Date().toISOString();
    const lanes = await retrieveClinicalTrialsGovLanes({
      plan: sourceInput.discoveryPlan,
      retrievedAt: retrievalStartedAt,
      fetcher: options.fetcher,
    });
    generated.push(
      generateCandidateCorpus({
        source: sourceInput.source,
        startedAt: retrievalStartedAt,
        completedAt: new Date().toISOString(),
        lanes,
      }),
    );
  }
  if (mode === "active") {
    // Retain the last released assessment during upstream failures.
    // A declared page limit is represented by the coverage manifest.
    const coverage = generated.map((result) => result.coverage);
    if (
      coverage.every(
        (source) => source.status === "failed" || source.pagesFetched === 0,
      )
    ) {
      throw new Error("trial-registry-unavailable");
    }
    if (coverage.some((source) => source.failures.length > 0)) {
      throw new Error("trial-registry-partial");
    }
  }
  const versionsById = new Map<
    string,
    (typeof generated)[number]["registryVersions"][number]
  >();
  for (const version of generated.flatMap(
    (result) => result.registryVersions,
  )) {
    const existing = versionsById.get(version.id);
    if (existing && existing.payloadDigest !== version.payloadDigest) {
      throw new Error("registry-version-id-digest-conflict");
    }
    versionsById.set(version.id, version);
  }
  const clusteredVersions = clusterRegistryVersions(
    Array.from(versionsById.values()),
  ).flatMap((cluster) =>
    cluster.records.map((version) => ({ ...version, clusterId: cluster.id })),
  );
  const laneProvenanceByRegistryVersion: Record<string, string[]> = {};
  for (const result of generated) {
    for (const [versionId, laneIds] of Object.entries(
      result.laneProvenanceByRegistryVersion,
    )) {
      laneProvenanceByRegistryVersion[versionId] = Array.from(
        new Set([
          ...(laneProvenanceByRegistryVersion[versionId] ?? []),
          ...laneIds,
        ]),
      ).sort();
    }
  }
  const discovery =
    stagingVersion >= 3
      ? applyDiscoveryFitPolicyV2({
          snapshot: input.snapshot,
          registryVersions: clusteredVersions,
          laneProvenanceByRegistryVersion,
        })
      : stagingVersion === 2
        ? applyDiscoveryFitPolicy({
            snapshot: input.snapshot,
            registryVersions: clusteredVersions,
            laneProvenanceByRegistryVersion,
          })
        : null;
  const contractVersion =
    stagingVersion === 1
      ? input.contractVersion
      : assessmentContractForVersion(stagingVersion);
  const policyVersions =
    stagingVersion >= 3
      ? {
          ...input.policyVersions,
          patientEvidence:
            stagingVersion >= 4
              ? ("patient-evidence-manifest/3" as const)
              : ("patient-evidence-manifest/2" as const),
          studyScope: "oncology-study-scope/1" as const,
          discovery:
            stagingVersion === 5
              ? ("discovery-fit/3" as const)
              : ("discovery-fit/2" as const),
          eligibilityParser: "eligibility-parser/2" as const,
          ...(stagingVersion === 5
            ? {
                clinicalRelevance: "clinical-relevance/2" as const,
                screeningOutlook: "screening-outlook/2" as const,
                siteProximity: "site-proximity/1" as const,
                ranking: "ranking/4",
                portfolio: "portfolio/2",
              }
            : stagingVersion === 4
              ? {
                  eligibilityAssessment: "eligibility-assessment/1" as const,
                  ranking: "ranking/3",
                }
              : { ranking: "ranking/2" }),
        }
      : stagingVersion === 2
        ? { ...input.policyVersions, discovery: "discovery-fit/1" as const }
        : input.policyVersions;
  // Bound eligibility assessment after discovery policy, not registry fetch.
  // Preserve full discovery accounting including candidates deferred by budget.
  // Unbounded V1 audit runs still retain all rows. For a bounded request,
  // never spend review capacity on a study the portfolio cannot select.
  const boundedV1 = !discovery && input.assessmentLimit !== undefined;
  const pool = boundedV1
    ? clusteredVersions.filter((version) => !legacyReferralBlock(version))
    : (discovery?.registryVersions ?? clusteredVersions);
  const scores = discovery
    ? new Map(discovery.decisions.map((d) => [d.registryVersionId, d.score]))
    : new Map(
        pool.map((version) => [
          version.id,
          version.sites.filter(
            (site) => trialRecruitment(site.status) === "open",
          ).length,
        ]),
      );
  const budget =
    input.assessmentLimit === undefined
      ? pool.length
      : clampTrialAssessmentLimit(input.assessmentLimit);
  const selected =
    pool.length <= budget
      ? pool
      : [...pool]
          .sort(
            (a, b) =>
              (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) ||
              a.id.localeCompare(b.id),
          )
          .slice(0, budget);
  const selectedIds = new Set(selected.map((v) => v.id));
  const effectiveInput: TrialAssessmentJobInput = {
    ...input,
    contractVersion,
    policyVersions,
    sources: generated.map(({ coverage }) =>
      pool.length > budget
        ? {
            ...coverage,

            limits: [
              ...coverage.limits,
              `Assessment limit: ${budget}; ${pool.length - budget} deferred`,
            ],
          }
        : coverage,
    ),
    registryVersions: selected,
    ...(stagingVersion >= 3 && discovery
      ? {
          discoveryFitScoresByRegistryVersion: Object.fromEntries(
            discovery.decisions.map((decision) => [
              decision.registryVersionId,
              decision.score,
            ]),
          ),
        }
      : {}),
  };
  const assessed = runTrialCandidateAssessment(effectiveInput);
  const retainedV5Ids = new Set(
    assessed.candidates.map((candidate) => candidate.registryVersionId),
  );
  const discoveryDecisions = discovery?.decisions.map((decision) =>
    !selectedIds.has(decision.registryVersionId) &&
    (decision.outcome === "retained" ||
      decision.outcome === "override-retained")
      ? {
          ...decision,
          policyVersion:
            stagingVersion === 5
              ? ("discovery-fit/3" as const)
              : decision.policyVersion,
          outcome: "deferred" as const,
          reasons: [...decision.reasons, "assessment-limit"],
        }
      : stagingVersion === 5
        ? {
            ...decision,
            policyVersion: "discovery-fit/3" as const,
            ...(!retainedV5Ids.has(decision.registryVersionId) &&
            (decision.outcome === "retained" ||
              decision.outcome === "override-retained")
              ? {
                  outcome: "scope-excluded" as const,
                  reasons: [
                    ...decision.reasons,
                    "clinical-relevance-gate-not-met",
                  ],
                }
              : {}),
          }
        : decision,
  );
  const discoveryCoverage = discovery
    ? (stagingVersion === 5 || input.assessmentLimit !== undefined) &&
      discoveryDecisions
      ? {
          discovered: discovery.coverage.discovered,
          scopeExcluded: discoveryDecisions.filter(
            (decision) => decision.outcome === "scope-excluded",
          ).length,
          assessed: discoveryDecisions.filter(
            (decision) =>
              decision.outcome === "retained" ||
              decision.outcome === "override-retained",
          ).length,
          deferred: discoveryDecisions.filter(
            (decision) => decision.outcome === "deferred",
          ).length,
          overrideRetained: discoveryDecisions.filter(
            (decision) => decision.outcome === "override-retained",
          ).length,
        }
      : discovery.coverage
    : boundedV1
      ? {
          discovered: clusteredVersions.length,
          scopeExcluded: clusteredVersions.length - pool.length,
          assessed: selected.length,
          deferred: pool.length - selected.length,
          overrideRetained: 0,
        }
      : undefined;
  const generatedAssessment = discoveryCoverage
    ? { ...assessed, discoveryCoverage }
    : assessed;
  const assessment =
    mode === "active" && input.releasedAssessmentId
      ? {
          ...generatedAssessment,
          supersedesAssessmentId: input.releasedAssessmentId,
        }
      : generatedAssessment;
  const candidateCount = assessment.candidates.length;
  const unknownFindingCount = assessment.candidates.reduce(
    (total, candidate) =>
      total +
      candidate.criterionFindings.filter(
        (finding) => finding.state === "unknown",
      ).length,
    0,
  );
  const sourceFailureCount = assessment.coverage.reduce(
    (total, manifest) => total + manifest.failures.length,
    0,
  );
  const abstentionCount = assessment.candidates.filter((candidate) =>
    candidate.criterionFindings.every((finding) => finding.state === "unknown"),
  ).length;
  const partialSourceCount = assessment.coverage.filter(
    (source) => source.status !== "complete",
  ).length;
  const durationMs = Math.max(0, Date.now() - startedAt);
  const evaluationGap = assessment.candidates.length === 0;
  const schemaDrift = assessment.contractVersion !== contractVersion;
  const status =
    schemaDrift || sourceFailureCount > 0
      ? ("shutdown" as const)
      : partialSourceCount > 0 || evaluationGap
        ? ("warning" as const)
        : ("healthy" as const);
  await options.sourceDriftGuard?.();
  await createTrialCandidateAssessmentStore({
    db,
    artifacts: options.artifacts ?? getR2Binding(),
  }).publish({
    mode,
    assessment,
    discoveredRegistryVersions: discovery
      ? clusteredVersions
      : assessment.registryVersions,
    discoveryDecisions: discoveryDecisions ?? [],
  });
  if (mode === "shadow") {
    await db
      .insert(trialCandidateShadowRuns)
      .values({
        id: `${assessment.id}:shadow`,
        assessmentId: assessment.id,
        releasedAssessmentId: input.releasedAssessmentId,
        contractVersion: assessment.contractVersion,
        candidateCount,
        unknownFindingCount,
        abstentionCount,
        sourceFailureCount,
        partialSourceCount,
        durationMs,
        schemaDrift,
        evaluationGap,
        incidentCount: status === "shutdown" ? 1 : 0,
        attemptedConsumptionCount: 0,
        status,
        createdAt: new Date(input.createdAt),
      })
      .onConflictDoNothing();
  }
  if (status !== "healthy") {
    await options.notify?.({
      severity: status === "shutdown" ? "critical" : "warning",
      kind: schemaDrift
        ? `trial-${mode}-schema-drift`
        : status === "shutdown"
          ? `trial-${mode}-source-degradation`
          : `trial-${mode}-evaluation-gap`,
      message: `Trial Candidate Assessment ${mode} run requires review`,
      context: {
        assessmentId: assessment.id,
        candidateCount,
        sourceFailureCount,
        partialSourceCount,
        evaluationGap,
        schemaDrift,
      },
    });
  }
  return {
    assessment,
    influenceAllowed: mode === "active",
    releasedAssessmentId:
      mode === "active" ? assessment.id : input.releasedAssessmentId,
    telemetry: {
      candidateCount,
      unknownFindingCount,
      sourceFailureCount,
      contractVersion: assessment.contractVersion,
      abstentionCount,
      partialSourceCount,
      durationMs,
      status,
      schemaDrift,
    },
  };
}

export async function createAndSaveShadowTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  input: TrialCandidateAssessmentGenerationInput,
  options: GenerationOptions = {},
): Promise<TrialCandidateAssessmentGenerationResult> {
  const result = await createAndSaveTrialCandidateAssessment(
    db,
    input,
    "shadow",
    options,
  );
  return { ...result, influenceAllowed: false };
}

export async function createAndSaveActiveTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  input: TrialCandidateAssessmentGenerationInput,
  options: GenerationOptions = {},
): Promise<
  Omit<TrialCandidateAssessmentGenerationResult, "influenceAllowed"> & {
    influenceAllowed: true;
  }
> {
  const generated = await createAndSaveTrialCandidateAssessment(
    db,
    input,
    "active",
    options,
  );
  return { ...generated, influenceAllowed: true };
}

export async function listShadowTrialCandidateOperations(
  db: DrizzleD1Database<typeof schema>,
  limit = 50,
) {
  return db.query.trialCandidateShadowRuns.findMany({
    orderBy: [desc(trialCandidateShadowRuns.createdAt)],
    limit: Math.max(1, Math.min(100, Math.floor(limit))),
  });
}

export async function recordShadowConsumptionAttempt(
  db: DrizzleD1Database<typeof schema>,
  assessmentId: string,
): Promise<boolean> {
  const shadow = await db.query.trialCandidateShadowRuns.findFirst({
    where: eq(trialCandidateShadowRuns.assessmentId, assessmentId),
  });
  if (!shadow) return false;
  await db
    .update(trialCandidateShadowRuns)
    .set({
      attemptedConsumptionCount: sql`${trialCandidateShadowRuns.attemptedConsumptionCount} + 1`,
      incidentCount: sql`${trialCandidateShadowRuns.incidentCount} + 1`,
      status: "shutdown",
    })
    .where(eq(trialCandidateShadowRuns.id, shadow.id));
  return true;
}
