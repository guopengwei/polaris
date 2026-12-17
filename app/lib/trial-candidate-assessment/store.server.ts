import { and, asc, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  trialCandidateAssessmentCandidateIndex,
  trialCandidateAssessmentDiscoveryDecisions,
  trialCandidateAssessmentPackages,
  trialCandidateAssessments,
} from "~/lib/database/schema";
import {
  digestCanonicalJson,
  digestCanonicalText,
  gunzipCanonicalJson,
  gzipCanonicalJson,
  stableJson,
} from "./canonical-json";
import {
  type DiscoveryDecision,
  type RegistryVersion,
  TRIAL_CANDIDATE_ASSESSMENT_V2_CONTRACT,
  TRIAL_CANDIDATE_ASSESSMENT_V3_CONTRACT,
  TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT,
  TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT,
  type TrialCandidate,
  type TrialCandidateAssessment,
} from "./contracts";
import {
  getTrialCandidateAssessment,
  releasedAssessmentFilter,
  saveReassessmentVersion,
  saveTrialCandidateAssessment,
} from "./persistence.server";
import {
  type BrowseCandidateInput,
  browseCandidates,
  type CandidateFilters,
} from "./presentation";

const V2_STORAGE_FORMAT = "r2-package-gzip/1" as const;
const PACKAGE_ARTIFACT_VERSION = "trial-assessment-package-artifact/1";
const CANDIDATE_ARTIFACT_VERSION = "trial-assessment-candidate-artifact/1";

export type TrialCandidateAssessmentStoreErrorCode =
  | "trial-assessment-store-invalid-package"
  | "trial-assessment-store-manifest-failed"
  | "trial-assessment-store-artifact-failed"
  | "trial-assessment-store-candidate-index-failed"
  | "trial-assessment-store-decision-index-failed"
  | "trial-assessment-store-verification-failed"
  | "trial-assessment-store-publication-failed"
  | "trial-assessment-store-invalid-cursor"
  | "trial-assessment-store-integrity-failure";

export class TrialCandidateAssessmentStoreError extends Error {
  readonly code: TrialCandidateAssessmentStoreErrorCode;

  constructor(code: TrialCandidateAssessmentStoreErrorCode) {
    super(code);
    this.name = "TrialCandidateAssessmentStoreError";
    this.code = code;
  }
}

export interface TrialCandidateAssessmentPackage {
  mode?: "active" | "shadow";
  assessment: TrialCandidateAssessment;
  discoveredRegistryVersions: RegistryVersion[];
  discoveryDecisions: DiscoveryDecision[];
}

export interface TrialCandidateAssessmentStoreScope {
  assessmentId: string;
  patientId: string;
  enabled: boolean;
}

export interface TrialCandidateView {
  candidate: TrialCandidate;
  registryVersion: RegistryVersion;
}

export interface TrialCandidateViewPage {
  items: TrialCandidateView[];
  total: number;
  activeFilters: CandidateFilters;
  nextCursor: string | null;
}

export interface TrialCandidateAssessmentOverview {
  assessment: TrialCandidateAssessment;
  candidatePage: TrialCandidateViewPage;
}

interface FullArtifact {
  artifactVersion: typeof PACKAGE_ARTIFACT_VERSION;
  assessment: TrialCandidateAssessment;
  discoveredRegistryVersions: RegistryVersion[];
  discoveryDecisions: DiscoveryDecision[];
}

interface CandidateArtifact {
  artifactVersion: typeof CANDIDATE_ARTIFACT_VERSION;
  assessmentId: string;
  patientId: string;
  candidate: TrialCandidate;
  registryVersion: RegistryVersion;
}

type CandidateIndexInsert =
  typeof trialCandidateAssessmentCandidateIndex.$inferInsert;
type DecisionIndexInsert =
  typeof trialCandidateAssessmentDiscoveryDecisions.$inferInsert;

function fail(code: TrialCandidateAssessmentStoreErrorCode): never {
  throw new TrialCandidateAssessmentStoreError(code);
}

async function bounded<T>(
  code: TrialCandidateAssessmentStoreErrorCode,
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof TrialCandidateAssessmentStoreError) throw error;
    return fail(code);
  }
}

function parseStringArray(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      Array.isArray(parsed) &&
      parsed.every((item) => typeof item === "string")
    ) {
      return parsed;
    }
  } catch {
    // Converted to the bounded integrity error below.
  }
  return fail("trial-assessment-store-integrity-failure");
}

function parseDiscoveryDecision(
  row: typeof trialCandidateAssessmentDiscoveryDecisions.$inferSelect,
): DiscoveryDecision {
  try {
    const factors: unknown = JSON.parse(row.factorsJson);
    const reasons = parseStringArray(row.reasonsJson);
    const laneProvenance = parseStringArray(row.laneProvenanceJson);
    if (!Array.isArray(factors)) {
      return fail("trial-assessment-store-integrity-failure");
    }
    return {
      registryVersionId: row.registryVersionId,
      sourceRecordId: row.sourceRecordId,
      policyVersion:
        row.policyVersion === "discovery-fit/3"
          ? "discovery-fit/3"
          : row.scopePolicyVersion
            ? "discovery-fit/2"
            : "discovery-fit/1",
      score: row.score,
      factors: factors as DiscoveryDecision["factors"],
      outcome: row.outcome,
      reasons,
      laneProvenance,
      payloadDigest: row.payloadDigest,
      basketOverride: row.basketOverride,
      ...(row.studyScope ? { studyScope: row.studyScope } : {}),
      ...(row.scopeReasonsJson
        ? { scopeReasons: parseStringArray(row.scopeReasonsJson) }
        : {}),
      ...(row.scopePolicyVersion === "oncology-study-scope/1"
        ? { scopePolicyVersion: "oncology-study-scope/1" as const }
        : {}),
      ...(row.registryEvidenceRefsJson
        ? {
            registryEvidenceRefs: parseStringArray(
              row.registryEvidenceRefsJson,
            ),
          }
        : {}),
    };
  } catch {
    return fail("trial-assessment-store-integrity-failure");
  }
}

function candidateViews(
  assessment: TrialCandidateAssessment,
  candidates: TrialCandidate[],
): TrialCandidateView[] {
  const versions = new Map(
    assessment.registryVersions.map((version) => [version.id, version]),
  );
  return candidates.map((candidate) => {
    const registryVersion = versions.get(candidate.registryVersionId);
    if (!registryVersion) {
      return fail("trial-assessment-store-integrity-failure");
    }
    return { candidate, registryVersion };
  });
}

function preferenceFit(candidate: TrialCandidate): string {
  const value = candidate.orderingFactors.find(
    (item) => item.factor === "preference-alignment",
  )?.value;
  if (value == null) return "unknown";
  if (value >= 2) return "aligned";
  if (value === 1) return "partial";
  return "not-aligned";
}

function encodedValues(values: Array<string | undefined>): string {
  return stableJson(
    Array.from(
      new Set(values.filter((value): value is string => Boolean(value))),
    ).sort((left, right) => left.localeCompare(right)),
  );
}

function candidateIndexDigestValue(row: CandidateIndexInsert) {
  const {
    id: _id,
    packageId: _packageId,
    patientId: _patientId,
    eligibilityAssessmentState,
    eligibilityAssessedCriteria,
    eligibilityTotalCriteria,
    automaticSupportedCount,
    automaticPossibleExclusionCount,
    automaticUnknownCount,
    title,
    sourceRecordId,
    screeningOutlook,
    ...value
  } = row;
  return {
    ...value,
    ...(title ? { title } : {}),
    ...(sourceRecordId ? { sourceRecordId } : {}),
    ...(screeningOutlook ? { screeningOutlook } : {}),
    ...(eligibilityAssessmentState
      ? {
          eligibilityAssessmentState,
          eligibilityAssessedCriteria,
          eligibilityTotalCriteria,
          automaticSupportedCount,
          automaticPossibleExclusionCount,
          automaticUnknownCount,
        }
      : {}),
  };
}

function decisionIndexDigestValue(row: DecisionIndexInsert) {
  const {
    id: _id,
    packageId: _packageId,
    patientId: _patientId,
    studyScope,
    scopeReasonsJson,
    scopePolicyVersion,
    registryEvidenceRefsJson,
    policyVersion,
    ...value
  } = row;
  return {
    ...value,
    ...(policyVersion ? { policyVersion } : {}),
    ...(studyScope ? { studyScope } : {}),
    ...(scopeReasonsJson ? { scopeReasonsJson } : {}),
    ...(scopePolicyVersion ? { scopePolicyVersion } : {}),
    ...(registryEvidenceRefsJson ? { registryEvidenceRefsJson } : {}),
  };
}

function assessmentOverview(assessment: TrialCandidateAssessment) {
  return {
    id: assessment.id,
    supersedesAssessmentId: assessment.supersedesAssessmentId,
    patientId: assessment.patientId,
    snapshotId: assessment.snapshotId,
    createdAt: assessment.createdAt,
    contractVersion: assessment.contractVersion,
    lifecycle: assessment.lifecycle,
    policyVersions: assessment.policyVersions,
    patientSnapshot: {
      id: assessment.patientSnapshot.id,
      patientId: assessment.patientSnapshot.patientId,
      createdAt: assessment.patientSnapshot.createdAt,
      evidence: [],
    },
    coverage: assessment.coverage,
    sourceWarnings: assessment.sourceWarnings,
    generatedBy: assessment.generatedBy,
    discoveryCoverage: assessment.discoveryCoverage,
  };
}

function validatePackagedAssessment(
  packageValue: TrialCandidateAssessmentPackage,
): void {
  const { assessment, discoveredRegistryVersions, discoveryDecisions } =
    packageValue;
  if (
    ![
      TRIAL_CANDIDATE_ASSESSMENT_V2_CONTRACT,
      TRIAL_CANDIDATE_ASSESSMENT_V3_CONTRACT,
      TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT,
      TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT,
    ].includes(
      assessment.contractVersion as
        | typeof TRIAL_CANDIDATE_ASSESSMENT_V2_CONTRACT
        | typeof TRIAL_CANDIDATE_ASSESSMENT_V3_CONTRACT
        | typeof TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT
        | typeof TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT,
    ) ||
    !["discovery-fit/1", "discovery-fit/2", "discovery-fit/3"].includes(
      assessment.policyVersions.discovery ?? "",
    ) ||
    assessment.patientSnapshot.patientId !== assessment.patientId ||
    !assessment.discoveryCoverage ||
    discoveredRegistryVersions.length !==
      assessment.discoveryCoverage.discovered ||
    discoveryDecisions.length !== assessment.discoveryCoverage.discovered
  ) {
    fail("trial-assessment-store-invalid-package");
  }
  const discoveredById = new Map(
    discoveredRegistryVersions.map((version) => [version.id, version]),
  );
  const retainedIds = new Set(
    discoveryDecisions.flatMap((decision) =>
      decision.outcome === "retained" ||
      decision.outcome === "override-retained"
        ? [decision.registryVersionId]
        : [],
    ),
  );
  if (
    discoveredById.size !== discoveredRegistryVersions.length ||
    assessment.candidates.length !== assessment.registryVersions.length ||
    assessment.registryVersions.some(
      (version) =>
        !retainedIds.has(version.id) ||
        discoveredById.get(version.id)?.payloadDigest !== version.payloadDigest,
    ) ||
    discoveryDecisions.some(
      (decision) =>
        decision.policyVersion !== assessment.policyVersions.discovery ||
        discoveredById.get(decision.registryVersionId)?.payloadDigest !==
          decision.payloadDigest,
    )
  ) {
    fail("trial-assessment-store-invalid-package");
  }
}

function hasBody(value: R2ObjectBody | R2Object | null): value is R2ObjectBody {
  return Boolean(
    value &&
      typeof (value as { arrayBuffer?: unknown }).arrayBuffer === "function",
  );
}

async function readArtifact(
  artifacts: Pick<R2Bucket, "get">,
  key: string,
  expectedDigest: string,
): Promise<unknown> {
  const object = await artifacts.get(key);
  if (!hasBody(object)) fail("trial-assessment-store-integrity-failure");
  const decoded = await gunzipCanonicalJson(await object.arrayBuffer());
  if ((await digestCanonicalText(decoded.text)) !== expectedDigest) {
    fail("trial-assessment-store-integrity-failure");
  }
  return decoded.value;
}

async function uploadOrVerifyArtifact(
  artifacts: Pick<R2Bucket, "get" | "put">,
  key: string,
  value: unknown,
  digest: string,
): Promise<void> {
  const existing = await artifacts.get(key);
  if (existing) {
    await readArtifact(artifacts, key, digest);
    return;
  }
  await artifacts.put(key, await gzipCanonicalJson(value), {
    httpMetadata: {
      contentType: "application/json",
      contentEncoding: "gzip",
      cacheControl: "private, no-store",
    },
    customMetadata: {
      digest,
      artifactVersion:
        value &&
        typeof value === "object" &&
        typeof Reflect.get(value, "artifactVersion") === "string"
          ? String(Reflect.get(value, "artifactVersion"))
          : "unknown",
    },
  });
  await readArtifact(artifacts, key, digest);
}

function assertArtifactPackage(
  value: unknown,
  scope: TrialCandidateAssessmentStoreScope,
): FullArtifact {
  if (!value || typeof value !== "object") {
    return fail("trial-assessment-store-integrity-failure");
  }
  const artifact = value as Partial<FullArtifact>;
  if (
    artifact.artifactVersion !== PACKAGE_ARTIFACT_VERSION ||
    artifact.assessment?.id !== scope.assessmentId ||
    artifact.assessment.patientId !== scope.patientId ||
    !Array.isArray(artifact.discoveredRegistryVersions) ||
    !Array.isArray(artifact.discoveryDecisions)
  ) {
    return fail("trial-assessment-store-integrity-failure");
  }
  return artifact as FullArtifact;
}

function assertCandidateArtifact(
  value: unknown,
  scope: TrialCandidateAssessmentStoreScope,
  row: typeof trialCandidateAssessmentCandidateIndex.$inferSelect,
): CandidateArtifact {
  if (!value || typeof value !== "object") {
    return fail("trial-assessment-store-integrity-failure");
  }
  const artifact = value as Partial<CandidateArtifact>;
  if (
    artifact.artifactVersion !== CANDIDATE_ARTIFACT_VERSION ||
    artifact.assessmentId !== scope.assessmentId ||
    artifact.patientId !== scope.patientId ||
    artifact.candidate?.id !== row.candidateId ||
    artifact.candidate.registryVersionId !== row.registryVersionId ||
    artifact.registryVersion?.id !== row.registryVersionId
  ) {
    return fail("trial-assessment-store-integrity-failure");
  }
  return artifact as CandidateArtifact;
}

function indexMatchesFilters(
  row: typeof trialCandidateAssessmentCandidateIndex.$inferSelect,
  filters: CandidateFilters,
): boolean {
  const includes = (encoded: string, requested: string[] | undefined) => {
    if (!requested?.length) return true;
    const values = parseStringArray(encoded);
    return values.some((value) => requested.includes(value));
  };
  return (
    (!filters.query?.trim() ||
      Boolean(
        row.title
          ?.toLocaleLowerCase("en-US")
          .includes(filters.query.trim().toLocaleLowerCase("en-US")),
      ) ||
      row.candidateId
        .toLocaleLowerCase("en-US")
        .includes(filters.query.trim().toLocaleLowerCase("en-US")) ||
      Boolean(
        row.sourceRecordId
          ?.toLocaleLowerCase("en-US")
          .includes(filters.query.trim().toLocaleLowerCase("en-US")),
      )) &&
    (!filters.tiers?.length ||
      filters.tiers.some((tier) => tier === row.reviewTier)) &&
    (!filters.screeningOutlooks?.length ||
      (row.screeningOutlook !== null &&
        filters.screeningOutlooks.includes(row.screeningOutlook))) &&
    includes(row.criterionStates, filters.criterionStates) &&
    includes(row.phases, filters.phases) &&
    (!filters.sources?.length || filters.sources.includes(row.source)) &&
    (!filters.freshness?.length || filters.freshness.includes(row.freshness)) &&
    (!filters.states?.length ||
      filters.states.some((state) => state === row.accountingState)) &&
    includes(row.countries, filters.countries) &&
    includes(row.siteIds, filters.siteIds) &&
    (filters.maximumDistanceKm === undefined ||
      (row.minimumDistanceKm !== null &&
        row.minimumDistanceKm <= filters.maximumDistanceKm)) &&
    includes(row.interventionNames, filters.interventionNames) &&
    includes(row.modalities, filters.modalities) &&
    includes(row.mechanisms, filters.mechanisms) &&
    includes(row.recruitmentStatuses, filters.recruitmentStatuses) &&
    (!filters.preferenceFit?.length ||
      filters.preferenceFit.some((value) => value === row.preferenceFit)) &&
    (!filters.lifecycles?.length ||
      filters.lifecycles.some((value) => value === row.lifecycle))
  );
}

async function mapWithConcurrency<T, U>(
  values: T[],
  concurrency: number,
  mapper: (value: T) => Promise<U>,
): Promise<U[]> {
  const results = new Array<U>(values.length);
  let nextIndex = 0;
  async function worker(): Promise<void> {
    while (nextIndex < values.length) {
      const index = nextIndex;
      nextIndex += 1;
      const value = values[index];
      if (value !== undefined) results[index] = await mapper(value);
    }
  }
  await Promise.all(
    Array.from(
      { length: Math.min(Math.max(1, concurrency), values.length) },
      () => worker(),
    ),
  );
  return results;
}

async function resolveLifecycle(
  db: DrizzleD1Database<typeof schema>,
  assessment: TrialCandidateAssessment,
): Promise<TrialCandidateAssessment> {
  const successor = await db.query.trialCandidateAssessments.findFirst({
    columns: { id: true },
    where: and(
      releasedAssessmentFilter(),
      eq(trialCandidateAssessments.supersedesAssessmentId, assessment.id),
      eq(trialCandidateAssessments.patientId, assessment.patientId),
    ),
  });
  return successor && assessment.lifecycle !== "legacy"
    ? { ...assessment, lifecycle: "superseded" }
    : assessment;
}

export function createTrialCandidateAssessmentStore(input: {
  db: DrizzleD1Database<typeof schema>;
  artifacts: Pick<R2Bucket, "get" | "put" | "delete" | "head">;
}) {
  async function publishV2(
    packageValue: TrialCandidateAssessmentPackage,
  ): Promise<void> {
    validatePackagedAssessment(packageValue);
    const { assessment, discoveredRegistryVersions, discoveryDecisions } =
      packageValue;
    if (assessment.supersedesAssessmentId) {
      const previous = await input.db.query.trialCandidateAssessments.findFirst(
        {
          where: and(
            releasedAssessmentFilter(),
            eq(trialCandidateAssessments.id, assessment.supersedesAssessmentId),
            eq(trialCandidateAssessments.patientId, assessment.patientId),
          ),
        },
      );
      if (
        !previous ||
        previous.contractVersion.includes("legacy") ||
        assessment.id === assessment.supersedesAssessmentId
      ) {
        fail("trial-assessment-store-invalid-package");
      }
    }

    const cleanAssessment = { ...assessment };
    delete cleanAssessment.discoveredRegistryVersions;
    delete cleanAssessment.discoveryDecisions;
    const fullArtifact: FullArtifact = {
      artifactVersion: PACKAGE_ARTIFACT_VERSION,
      assessment: cleanAssessment,
      discoveredRegistryVersions,
      discoveryDecisions,
    };
    const packageDigest = await digestCanonicalJson(fullArtifact);
    const pathDigest = (await digestCanonicalText(assessment.id)).slice(7);
    const packageArtifactKey = `trial-assessment-artifacts/${pathDigest}/package/${packageDigest.slice(7)}.json.gz`;
    const overview = assessmentOverview(cleanAssessment);
    const overviewJson = stableJson(overview);
    const overviewDigest = await digestCanonicalText(overviewJson);
    const versions = new Map(
      cleanAssessment.registryVersions.map((version) => [version.id, version]),
    );
    const candidateArtifacts: Array<{
      artifact: CandidateArtifact;
      digest: string;
      key: string;
      row: CandidateIndexInsert;
    }> = [];
    for (const [index, candidate] of cleanAssessment.candidates.entries()) {
      const registryVersion = versions.get(candidate.registryVersionId);
      if (!registryVersion) fail("trial-assessment-store-invalid-package");
      const artifact: CandidateArtifact = {
        artifactVersion: CANDIDATE_ARTIFACT_VERSION,
        assessmentId: assessment.id,
        patientId: assessment.patientId,
        candidate,
        registryVersion,
      };
      const digest = await digestCanonicalJson(artifact);
      const key = `trial-assessment-artifacts/${pathDigest}/candidate/${digest.slice(7)}.json.gz`;
      const distances = candidate.sites.flatMap((site) =>
        site.distanceKm == null ? [] : [site.distanceKm],
      );
      candidateArtifacts.push({
        artifact,
        digest,
        key,
        row: {
          id: `${assessment.id}:candidate:${String(index).padStart(6, "0")}`,
          packageId: assessment.id,
          patientId: assessment.patientId,
          candidateId: candidate.id,
          registryVersionId: candidate.registryVersionId,
          title: candidate.title,
          sourceRecordId: candidate.sourceRecordId,
          rank: index,
          featured: candidate.featured,
          reviewTier: candidate.reviewTier,
          screeningOutlook: candidate.screeningOutlook?.state,
          source: candidate.source,
          freshness: candidate.freshness,
          accountingState: candidate.accountingState,
          lifecycle: assessment.lifecycle,
          criterionStates: encodedValues(
            candidate.criterionFindings.map((finding) => finding.state),
          ),
          phases: encodedValues(candidate.phases),
          countries: encodedValues(candidate.sites.map((site) => site.country)),
          siteIds: encodedValues(candidate.sites.map((site) => site.id)),
          minimumDistanceKm:
            distances.length > 0 ? Math.min(...distances) : null,
          interventionNames: encodedValues(
            candidate.interventions.map(
              (intervention) => intervention.sourceName,
            ),
          ),
          modalities: encodedValues(
            candidate.interventions.flatMap(
              (intervention) => intervention.modalities,
            ),
          ),
          mechanisms: encodedValues(
            candidate.interventions.flatMap(
              (intervention) => intervention.mechanisms,
            ),
          ),
          recruitmentStatuses: encodedValues(
            candidate.sites.map((site) => site.status),
          ),
          preferenceFit: preferenceFit(candidate),
          ...(candidate.eligibilityAssessment
            ? {
                eligibilityAssessmentState:
                  candidate.eligibilityAssessment.status,
                eligibilityAssessedCriteria:
                  candidate.eligibilityAssessment.assessedCriteria,
                eligibilityTotalCriteria:
                  candidate.eligibilityAssessment.totalCriteria,
                automaticSupportedCount:
                  candidate.eligibilityAssessment.automaticSupportedCount,
                automaticPossibleExclusionCount:
                  candidate.eligibilityAssessment
                    .automaticPossibleExclusionCount,
                automaticUnknownCount:
                  candidate.eligibilityAssessment.automaticUnknownCount,
              }
            : {}),
          artifactKey: key,
          artifactDigest: digest,
        },
      });
    }
    const decisionRows: DecisionIndexInsert[] = discoveryDecisions.map(
      (decision, index) => ({
        id: `${assessment.id}:decision:${String(index).padStart(6, "0")}`,
        packageId: assessment.id,
        patientId: assessment.patientId,
        registryVersionId: decision.registryVersionId,
        sourceRecordId: decision.sourceRecordId,
        policyVersion: decision.policyVersion,
        score: decision.score,
        factorsJson: stableJson(decision.factors),
        outcome: decision.outcome,
        reasonsJson: stableJson(decision.reasons),
        laneProvenanceJson: stableJson(decision.laneProvenance),
        payloadDigest: decision.payloadDigest,
        basketOverride: decision.basketOverride,
        studyScope: decision.studyScope,
        scopeReasonsJson: decision.scopeReasons
          ? stableJson(decision.scopeReasons)
          : null,
        scopePolicyVersion: decision.scopePolicyVersion,
        registryEvidenceRefsJson: decision.registryEvidenceRefs
          ? stableJson(decision.registryEvidenceRefs)
          : null,
      }),
    );
    const candidateIndexDigest = await digestCanonicalJson(
      candidateArtifacts.map(({ row }) => candidateIndexDigestValue(row)),
    );
    const decisionIndexDigest = await digestCanonicalJson(
      decisionRows.map(decisionIndexDigestValue),
    );
    const manifest = {
      id: assessment.id,
      patientId: assessment.patientId,
      snapshotId: assessment.snapshotId,
      contractVersion: assessment.contractVersion,
      lifecycle: assessment.lifecycle,
      packageArtifactKey,
      packageArtifactDigest: packageDigest,
      overviewJson,
      overviewDigest,
      expectedCandidateCount: assessment.candidates.length,
      expectedDecisionCount: discoveryDecisions.length,
      candidateIndexDigest,
      decisionIndexDigest,
      createdAt: new Date(assessment.createdAt),
    } satisfies typeof trialCandidateAssessmentPackages.$inferInsert;

    await bounded("trial-assessment-store-manifest-failed", async () => {
      await input.db
        .insert(trialCandidateAssessmentPackages)
        .values(manifest)
        .onConflictDoNothing();
      const persisted =
        await input.db.query.trialCandidateAssessmentPackages.findFirst({
          where: eq(trialCandidateAssessmentPackages.id, assessment.id),
        });
      if (
        !persisted ||
        persisted.patientId !== manifest.patientId ||
        persisted.snapshotId !== manifest.snapshotId ||
        persisted.contractVersion !== manifest.contractVersion ||
        persisted.packageArtifactKey !== manifest.packageArtifactKey ||
        persisted.packageArtifactDigest !== manifest.packageArtifactDigest ||
        persisted.overviewDigest !== manifest.overviewDigest ||
        persisted.expectedCandidateCount !== manifest.expectedCandidateCount ||
        persisted.expectedDecisionCount !== manifest.expectedDecisionCount ||
        persisted.candidateIndexDigest !== manifest.candidateIndexDigest ||
        persisted.decisionIndexDigest !== manifest.decisionIndexDigest
      ) {
        fail("trial-assessment-store-manifest-failed");
      }
    });

    await bounded("trial-assessment-store-artifact-failed", async () => {
      await uploadOrVerifyArtifact(
        input.artifacts,
        packageArtifactKey,
        fullArtifact,
        packageDigest,
      );
      for (const candidate of candidateArtifacts) {
        await uploadOrVerifyArtifact(
          input.artifacts,
          candidate.key,
          candidate.artifact,
          candidate.digest,
        );
      }
    });

    await bounded("trial-assessment-store-candidate-index-failed", async () => {
      for (const { row } of candidateArtifacts) {
        await input.db
          .insert(trialCandidateAssessmentCandidateIndex)
          .values(row)
          .onConflictDoNothing();
      }
    });
    await bounded("trial-assessment-store-decision-index-failed", async () => {
      for (const row of decisionRows) {
        await input.db
          .insert(trialCandidateAssessmentDiscoveryDecisions)
          .values(row)
          .onConflictDoNothing();
      }
    });

    await bounded("trial-assessment-store-verification-failed", async () => {
      const [persistedCandidates, persistedDecisions] = await Promise.all([
        input.db
          .select()
          .from(trialCandidateAssessmentCandidateIndex)
          .where(
            eq(trialCandidateAssessmentCandidateIndex.packageId, assessment.id),
          )
          .orderBy(asc(trialCandidateAssessmentCandidateIndex.rank)),
        input.db
          .select()
          .from(trialCandidateAssessmentDiscoveryDecisions)
          .where(
            eq(
              trialCandidateAssessmentDiscoveryDecisions.packageId,
              assessment.id,
            ),
          )
          .orderBy(asc(trialCandidateAssessmentDiscoveryDecisions.id)),
      ]);
      if (
        persistedCandidates.length !== manifest.expectedCandidateCount ||
        persistedDecisions.length !== manifest.expectedDecisionCount ||
        (await digestCanonicalJson(
          persistedCandidates.map(candidateIndexDigestValue),
        )) !== candidateIndexDigest ||
        (await digestCanonicalJson(
          persistedDecisions.map(decisionIndexDigestValue),
        )) !== decisionIndexDigest
      ) {
        fail("trial-assessment-store-verification-failed");
      }
    });

    await bounded("trial-assessment-store-publication-failed", async () => {
      await input.db
        .insert(trialCandidateAssessments)
        .values({
          id: assessment.id,
          supersedesAssessmentId: assessment.supersedesAssessmentId,
          patientId: assessment.patientId,
          snapshotId: assessment.snapshotId,
          contractVersion: assessment.contractVersion,
          lifecycle:
            packageValue.mode === "shadow" ? "shadow" : assessment.lifecycle,
          payload: "",
          payloadDigest: packageDigest,
          packageId: assessment.id,
          storageFormat: V2_STORAGE_FORMAT,
          packageDigest,
          createdAt: new Date(assessment.createdAt),
        })
        .onConflictDoNothing();
      const marker = await input.db.query.trialCandidateAssessments.findFirst({
        where: eq(trialCandidateAssessments.id, assessment.id),
      });
      if (
        !marker ||
        (marker.lifecycle === "shadow") !== (packageValue.mode === "shadow") ||
        marker.patientId !== assessment.patientId ||
        marker.packageId !== assessment.id ||
        marker.storageFormat !== V2_STORAGE_FORMAT ||
        marker.packageDigest !== packageDigest
      ) {
        fail("trial-assessment-store-publication-failed");
      }
    });
  }

  async function loadFull(
    scope: TrialCandidateAssessmentStoreScope,
  ): Promise<TrialCandidateAssessment | null> {
    if (!scope.enabled) return null;
    const marker = await input.db.query.trialCandidateAssessments.findFirst({
      where: and(
        eq(trialCandidateAssessments.id, scope.assessmentId),
        eq(trialCandidateAssessments.patientId, scope.patientId),
      ),
    });
    if (!marker) return null;
    if (marker.storageFormat !== V2_STORAGE_FORMAT) {
      return getTrialCandidateAssessment(input.db, scope);
    }
    return bounded("trial-assessment-store-integrity-failure", async () => {
      const manifest =
        await input.db.query.trialCandidateAssessmentPackages.findFirst({
          where: and(
            eq(trialCandidateAssessmentPackages.id, marker.packageId ?? ""),
            eq(trialCandidateAssessmentPackages.patientId, scope.patientId),
          ),
        });
      if (
        !manifest ||
        marker.packageDigest !== manifest.packageArtifactDigest ||
        (await digestCanonicalText(manifest.overviewJson)) !==
          manifest.overviewDigest
      ) {
        fail("trial-assessment-store-integrity-failure");
      }
      const artifact = assertArtifactPackage(
        await readArtifact(
          input.artifacts,
          manifest.packageArtifactKey,
          manifest.packageArtifactDigest,
        ),
        scope,
      );
      if (
        artifact.assessment.snapshotId !== marker.snapshotId ||
        artifact.assessment.snapshotId !== manifest.snapshotId ||
        artifact.assessment.contractVersion !== marker.contractVersion ||
        artifact.assessment.contractVersion !== manifest.contractVersion
      ) {
        fail("trial-assessment-store-integrity-failure");
      }
      validatePackagedAssessment({
        assessment: artifact.assessment,
        discoveredRegistryVersions: artifact.discoveredRegistryVersions,
        discoveryDecisions: artifact.discoveryDecisions,
      });
      return resolveLifecycle(input.db, {
        ...artifact.assessment,
        discoveredRegistryVersions: artifact.discoveredRegistryVersions,
        discoveryDecisions: artifact.discoveryDecisions,
      });
    });
  }

  async function loadIndexed(
    scope: TrialCandidateAssessmentStoreScope,
    browse: BrowseCandidateInput,
    includePortfolio: boolean,
  ): Promise<TrialCandidateAssessmentOverview | null> {
    if (!scope.enabled) return null;
    const marker = await input.db.query.trialCandidateAssessments.findFirst({
      where: and(
        eq(trialCandidateAssessments.id, scope.assessmentId),
        eq(trialCandidateAssessments.patientId, scope.patientId),
      ),
    });
    if (!marker) return null;
    if (marker.storageFormat !== V2_STORAGE_FORMAT) {
      const assessment = await getTrialCandidateAssessment(input.db, scope);
      if (!assessment) return null;
      const page = browseCandidates(assessment.candidates, browse);
      return {
        assessment,
        candidatePage: {
          ...page,
          items: candidateViews(assessment, page.items),
        },
      };
    }
    return bounded("trial-assessment-store-integrity-failure", async () => {
      const manifest =
        await input.db.query.trialCandidateAssessmentPackages.findFirst({
          where: and(
            eq(trialCandidateAssessmentPackages.id, marker.packageId ?? ""),
            eq(trialCandidateAssessmentPackages.patientId, scope.patientId),
          ),
        });
      if (
        !manifest ||
        marker.packageDigest !== manifest.packageArtifactDigest ||
        (await digestCanonicalText(manifest.overviewJson)) !==
          manifest.overviewDigest
      ) {
        return fail("trial-assessment-store-integrity-failure");
      }
      const [candidateRows, decisionRows] = await Promise.all([
        input.db
          .select()
          .from(trialCandidateAssessmentCandidateIndex)
          .where(
            and(
              eq(trialCandidateAssessmentCandidateIndex.packageId, manifest.id),
              eq(
                trialCandidateAssessmentCandidateIndex.patientId,
                scope.patientId,
              ),
            ),
          )
          .orderBy(asc(trialCandidateAssessmentCandidateIndex.rank)),
        input.db
          .select()
          .from(trialCandidateAssessmentDiscoveryDecisions)
          .where(
            and(
              eq(
                trialCandidateAssessmentDiscoveryDecisions.packageId,
                manifest.id,
              ),
              eq(
                trialCandidateAssessmentDiscoveryDecisions.patientId,
                scope.patientId,
              ),
            ),
          )
          .orderBy(asc(trialCandidateAssessmentDiscoveryDecisions.id)),
      ]);
      if (
        candidateRows.length !== manifest.expectedCandidateCount ||
        decisionRows.length !== manifest.expectedDecisionCount ||
        (await digestCanonicalJson(
          candidateRows.map(candidateIndexDigestValue),
        )) !== manifest.candidateIndexDigest ||
        (await digestCanonicalJson(
          decisionRows.map(decisionIndexDigestValue),
        )) !== manifest.decisionIndexDigest
      ) {
        return fail("trial-assessment-store-integrity-failure");
      }
      const filteredRows = candidateRows.filter((row) =>
        indexMatchesFilters(row, browse.filters),
      );
      const pageSize = Math.max(1, Math.min(100, Math.floor(browse.pageSize)));
      const cursorIndex = browse.cursor
        ? filteredRows.findIndex((row) => row.candidateId === browse.cursor)
        : -1;
      if (browse.cursor && cursorIndex < 0) {
        fail("trial-assessment-store-invalid-cursor");
      }
      const start = browse.cursor ? cursorIndex + 1 : 0;
      const pageRows = filteredRows.slice(start, start + pageSize);
      const portfolioRows = includePortfolio
        ? candidateRows.filter((row) => row.featured)
        : [];
      const selectedRows = Array.from(
        new Map(
          [...pageRows, ...portfolioRows].map((row) => [row.candidateId, row]),
        ).values(),
      );
      const artifacts = await mapWithConcurrency(selectedRows, 6, async (row) =>
        assertCandidateArtifact(
          await readArtifact(
            input.artifacts,
            row.artifactKey,
            row.artifactDigest,
          ),
          scope,
          row,
        ),
      );
      const artifactByCandidate = new Map(
        artifacts.map((artifact) => [artifact.candidate.id, artifact]),
      );
      const viewsFor = (
        rows: Array<typeof trialCandidateAssessmentCandidateIndex.$inferSelect>,
      ): TrialCandidateView[] =>
        rows.map((row) => {
          const artifact = artifactByCandidate.get(row.candidateId);
          if (!artifact) {
            return fail("trial-assessment-store-integrity-failure");
          }
          return {
            candidate: artifact.candidate,
            registryVersion: artifact.registryVersion,
          };
        });
      const pageViews = viewsFor(pageRows);
      const portfolioViews = viewsFor(portfolioRows);
      let overview: Partial<TrialCandidateAssessment>;
      try {
        const parsed: unknown = JSON.parse(manifest.overviewJson);
        if (
          !parsed ||
          typeof parsed !== "object" ||
          Reflect.get(parsed, "id") !== scope.assessmentId ||
          Reflect.get(parsed, "patientId") !== scope.patientId ||
          Reflect.get(parsed, "snapshotId") !== marker.snapshotId ||
          Reflect.get(parsed, "snapshotId") !== manifest.snapshotId ||
          Reflect.get(parsed, "contractVersion") !== marker.contractVersion ||
          Reflect.get(parsed, "contractVersion") !== manifest.contractVersion
        ) {
          return fail("trial-assessment-store-integrity-failure");
        }
        overview = parsed as Partial<TrialCandidateAssessment>;
      } catch {
        return fail("trial-assessment-store-integrity-failure");
      }
      if (
        !overview.patientSnapshot ||
        !overview.policyVersions ||
        !overview.coverage ||
        !overview.sourceWarnings ||
        !overview.generatedBy ||
        !overview.lifecycle ||
        !overview.contractVersion ||
        !overview.createdAt ||
        !overview.snapshotId ||
        !overview.id ||
        !overview.patientId
      ) {
        return fail("trial-assessment-store-integrity-failure");
      }
      const registryVersions = Array.from(
        new Map(
          artifacts.map((artifact) => [
            artifact.registryVersion.id,
            artifact.registryVersion,
          ]),
        ).values(),
      );
      const assessment = await resolveLifecycle(input.db, {
        id: overview.id,
        supersedesAssessmentId: overview.supersedesAssessmentId,
        patientId: overview.patientId,
        snapshotId: overview.snapshotId,
        createdAt: overview.createdAt,
        contractVersion: overview.contractVersion,
        lifecycle: overview.lifecycle,
        policyVersions: overview.policyVersions,
        patientSnapshot: overview.patientSnapshot,
        registryVersions,
        registryVersionIds: candidateRows.map((row) => row.registryVersionId),
        coverage: overview.coverage,
        candidates: pageViews.map((view) => view.candidate),
        portfolio: portfolioViews.map((view) => view.candidate),
        sourceWarnings: overview.sourceWarnings,
        generatedBy: overview.generatedBy,
        discoveryCoverage: overview.discoveryCoverage,
        discoveryDecisions: decisionRows.map(parseDiscoveryDecision),
      });
      return {
        assessment,
        candidatePage: {
          items: pageViews,
          total: filteredRows.length,
          activeFilters: browse.filters,
          nextCursor:
            start + pageRows.length < filteredRows.length
              ? (pageRows.at(-1)?.candidateId ?? null)
              : null,
        },
      };
    });
  }

  return {
    async publish(
      packageValue: TrialCandidateAssessmentPackage,
    ): Promise<void> {
      if (
        packageValue.mode === "shadow" &&
        packageValue.assessment.supersedesAssessmentId
      )
        fail("trial-assessment-store-invalid-package");
      if (
        packageValue.assessment.contractVersion ===
          TRIAL_CANDIDATE_ASSESSMENT_V2_CONTRACT ||
        packageValue.assessment.contractVersion ===
          TRIAL_CANDIDATE_ASSESSMENT_V3_CONTRACT ||
        packageValue.assessment.contractVersion ===
          TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT ||
        packageValue.assessment.contractVersion ===
          TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT
      ) {
        await publishV2(packageValue);
        return;
      }
      const { assessment } = packageValue;
      if (assessment.supersedesAssessmentId) {
        await saveReassessmentVersion(input.db, {
          previousAssessmentId: assessment.supersedesAssessmentId,
          assessment,
        });
        return;
      }
      await saveTrialCandidateAssessment(
        input.db,
        assessment,
        packageValue.mode,
      );
    },

    loadFull,

    async loadOverview(
      scope: TrialCandidateAssessmentStoreScope,
      browse: BrowseCandidateInput,
    ): Promise<TrialCandidateAssessmentOverview | null> {
      return loadIndexed(scope, browse, true);
    },

    async browse(
      scope: TrialCandidateAssessmentStoreScope,
      browse: BrowseCandidateInput,
    ): Promise<TrialCandidateViewPage | null> {
      const overview = await loadIndexed(scope, browse, false);
      return overview?.candidatePage ?? null;
    },
  };
}
