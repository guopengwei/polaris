import type { TrialAssessmentJobInput } from "~/lib/trial-candidate-assessment/contracts";
import type { BoardPackage } from "~/lib/v2/report-sources.server";

export function trialFixture(
  sources: BoardPackage["pathology"][],
  snapshot: string,
  patientId = "mei",
) {
  const [first, second] = sources;
  if (!first || !second) throw new Error("Two test sources required");
  const createdAt = "2026-12-17T10:00:00.000Z";
  const registry = {
    id: "test-registry-1",
    criteria: [
      { id: "blue", text: "Example blue cohort", kind: "inclusion" as const },
      {
        id: "amber",
        text: "Example amber condition",
        kind: "exclusion" as const,
      },
      {
        id: "missing",
        text: "Unassessed criterion",
        kind: "exclusion" as const,
      },
    ],
  };
  const input: TrialAssessmentJobInput = {
    assessmentId: "rehearsal-v5",
    createdAt,
    contractVersion: "trial-candidate-assessment/5",
    policyVersions: {
      conflict: "conflict/1",
      ranking: "ranking/4",
      portfolio: "portfolio/2",
      terminology: "fixture/1",
      discovery: "discovery-fit/3",
      patientEvidence: "patient-evidence-manifest/3",
      studyScope: "oncology-study-scope/1",
      eligibilityParser: "eligibility-parser/2",
      clinicalRelevance: "clinical-relevance/2",
      screeningOutlook: "screening-outlook/2",
      siteProximity: "site-proximity/1",
    },
    snapshot: {
      id: snapshot,
      patientId,
      createdAt,
      preferences: {
        travelOrigin: { latitude: 0, longitude: 0, precision: "city" },
        maxTravelKm: 100,
        remote: "acceptable",
        recordedAt: createdAt,
        source: "patient",
      },
      evidence: sources.map((s, i) => ({
        id: s.decision,
        kind: i ? "biomarker" : "disease",
        value: s.quote,
        verification: "verified",
        observedAt: s.reportDate + "T00:00:00.000Z",
        precision: "exact",
        provenance: "attested/" + s.attestation,
        contradiction: "none",
        permittedUse: "trial-screening",
        sourceId: s.assignment,
        sourceDigest: "sha256:" + s.digest,
      })),
    },
    sources: [
      {
        source: "Synthetic registry",
        status: "complete",
        queries: [],
        pagesFetched: 1,
        recordsSeen: 1,
        retainedRecords: 1,
        retries: 0,
        limits: [],
        failures: [],
        startedAt: createdAt,
        completedAt: createdAt,
      },
    ],
    registryVersions: [
      {
        id: registry.id,
        source: "Synthetic registry",
        sourceRecordId: "rehearsal-1",
        payloadDigest:
          "sha256:a598c67d39c82268f2b706e125fadae70ce00cdaf40642190689bfec5ab91281",
        retrievedAt: createdAt,
        sourceUpdatedAt: createdAt,
        freshness: "current",
        recruitmentStatus: "RECRUITING",
        rawDiseaseTerms: ["Fixture blue"],
        diseaseAnnotations: [],
        phases: [],
        interventions: [],
        sites: [
          {
            id: "fictional-center",
            name: "Example Center",
            status: "RECRUITING",
            latitude: 0.1,
            longitude: 0.1,
            precision: "city",
            remoteParticipation: "unknown",
            contacts: [],
          },
        ],
        criteria: registry.criteria.map((c, i) => ({
          ...c,
          logic: "all",
          ...(i === 2
            ? {}
            : {
                deterministicRule: {
                  factKind: i ? "biomarker" : "disease",
                  operator: "equals",
                  value: i ? "Fixture amber" : "Fixture blue",
                  comparisonVersion: "fixture-match/1",
                  approvedForVerifiedConflict: true,
                  valueType: "coded-string",
                  requiredPrecision: "exact",
                  maximumEvidenceAgeDays: 90,
                  allowedProvenancePrefixes: ["attested/"],
                },
              }),
        })),
      },
    ],
  };
  const rows = registry.criteria.map((c, i) => ({
    registry: registry.id,
    criterionId: c.id,
    text: c.text,
    kind: c.kind,
    state: i === 2 ? "unknown" : "met",
    outlook: i === 2 ? "unknown" : i ? "conflict" : "fit",
    citations: i === 2 ? [] : [i ? second.decision : first.decision],
  }));
  return {
    input,
    registry,
    rows,
    frame: {
      finishReason: "STOP",
      truncated: false,
      text: JSON.stringify(rows),
    },
  };
}
