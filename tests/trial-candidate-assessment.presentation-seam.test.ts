import { describe, expect, it } from "vitest";

import {
  browseCandidates,
  buildAssessmentExport,
  buildDiscussionPacket,
  buildPresentation,
  buildPresentationConformanceReport,
  comparePresentationInvariants,
  resolveAssessmentBoundaryAccess,
  type TrialCandidateAssessment,
} from "~/lib/trial-candidate-assessment";

const assessment: TrialCandidateAssessment = {
  id: "assessment-1",
  patientId: "patient-1",
  snapshotId: "snapshot-1",
  createdAt: "2026-08-13T12:00:00.000Z",
  contractVersion: "trial-candidate-assessment/1",
  lifecycle: "current",
  policyVersions: {
    conflict: "conflict/1",
    ranking: "ranking/1",
    portfolio: "portfolio/1",
    terminology: "ncit/2026-08",
  },
  patientSnapshot: {
    id: "snapshot-1",
    patientId: "patient-1",
    createdAt: "2026-08-13T10:00:00.000Z",
    evidence: [],
  },
  registryVersions: [],
  registryVersionIds: ["rv-1"],
  coverage: [
    {
      source: "ClinicalTrials.gov",
      status: "partial",
      queries: ["redacted:sha256:query"],
      pagesFetched: 1,
      recordsSeen: 1,
      retainedRecords: 1,
      retries: 1,
      limits: ["source pagination stopped after an upstream failure"],
      failures: ["upstream unavailable"],
      startedAt: "2026-08-13T10:01:00.000Z",
      completedAt: "2026-08-13T10:02:00.000Z",
    },
  ],
  candidates: [
    {
      id: "candidate-1",
      clusterId: "cluster-1",
      registryVersionId: "rv-1",
      source: "ClinicalTrials.gov",
      sourceRecordId: "NCT00000001",
      title: "An evidence-first study",
      reviewTier: "possible-with-questions",
      tierReasons: ["Important criteria remain unknown"],
      orderingFactors: [
        {
          factor: "local-site-actionability",
          direction: "higher-first",
          value: 0,
          missingValueTreatment: "neutral",
          explanation: "No current local site evidence was available",
        },
      ],
      criterionFindings: [
        {
          criterionId: "criterion-1",
          criterionText: "ECOG performance status 0 or 1",
          criterionKind: "inclusion",
          state: "unknown",
          patientEvidenceRefs: [],
          registryEvidenceRef: "rv-1#criterion-1",
          missingEvidence: ["Current ECOG performance status"],
          method: "deterministic",
          methodVersion: "conflict/1",
        },
      ],
      verifiedConflicts: [],
      interventions: [],
      phases: ["PHASE2"],
      sites: [],
      freshness: "stale",
      featured: true,
      accountingState: "featured",
      accountingReason: "Only retained candidate",
    },
  ],
  portfolio: [],
  sourceWarnings: ["ClinicalTrials.gov coverage was partial"],
  generatedBy: "deterministic",
};
const fixtureCandidate = assessment.candidates[0];
if (!fixtureCandidate) throw new Error("candidate fixture missing");
assessment.portfolio = [fixtureCandidate];

describe("assessment-to-presentation seam", () => {
  it("preserves canonical clinical content across audiences and limits only actions", () => {
    const patient = buildPresentation(assessment, {
      audience: "patient",
      patientId: "patient-1",
      canViewSensitiveEvidence: false,
      canAppendDisposition: false,
    });
    const support = buildPresentation(assessment, {
      audience: "support",
      patientId: "patient-1",
      canViewSensitiveEvidence: true,
      canAppendDisposition: false,
    });

    expect(comparePresentationInvariants(patient, support)).toEqual([]);
    expect(patient.actions).not.toContain("append-review-disposition");
    expect(patient.safetyNotice).toContain("does not confirm eligibility");
    expect(patient.coverageSummary).toContain("partial");
    expect(patient.candidates[0]?.unknowns).toEqual([
      "Current ECOG performance status",
    ]);
    expect(patient.sensitiveEvidence).toBeUndefined();
    expect(support.sensitiveEvidence).toEqual({
      patientEvidence: [],
      registryVersions: [],
    });
  });

  it("filters before stable pagination and reports totals", () => {
    const candidates = Array.from({ length: 35 }, (_, index) => ({
      ...fixtureCandidate,
      id: `candidate-${index.toString().padStart(2, "0")}`,
      sourceRecordId: `NCT${index.toString().padStart(8, "0")}`,
      phases: [index % 2 === 0 ? "PHASE2" : "PHASE1"],
    }));

    const page = browseCandidates(candidates, {
      filters: { phases: ["PHASE2"] },
      pageSize: 10,
      cursor: null,
    });

    expect(page.total).toBe(18);
    expect(page.items).toHaveLength(10);
    expect(
      page.items.every((candidate) => candidate.phases.includes("PHASE2")),
    ).toBe(true);
    expect(page.nextCursor).not.toBeNull();
  });

  it("keeps safety, provenance, unknowns, and coverage in discussion exports", () => {
    const packet = buildDiscussionPacket(assessment, "patient-1");

    expect(packet).toContain("does not confirm eligibility");
    expect(packet).toContain("Current ECOG performance status");
    expect(packet).toContain("ClinicalTrials.gov: partial");
    expect(packet).toContain("trial-candidate-assessment/1");
  });

  it("keeps the replacement boundary unavailable to ordinary production users", () => {
    expect(
      resolveAssessmentBoundaryAccess({
        environment: "production",
        releaseState: "disabled",
        actorRole: "patient",
        patientInLimitedCohort: false,
        releaseEvidenceVerified: false,
      }),
    ).toBe(false);
    expect(
      resolveAssessmentBoundaryAccess({
        environment: "development",
        releaseState: "disabled",
        actorRole: "admin",
        patientInLimitedCohort: false,
        releaseEvidenceVerified: false,
      }),
    ).toBe(true);
    expect(
      resolveAssessmentBoundaryAccess({
        environment: "production",
        releaseState: "active",
        actorRole: "patient",
        patientInLimitedCohort: false,
        releaseEvidenceVerified: true,
      }),
    ).toBe(true);
  });

  it("generates scoped CSV and JSON exports from the same canonical assessment", () => {
    const csv = buildAssessmentExport(assessment, {
      patientId: "patient-1",
      format: "csv",
    });
    const json = buildAssessmentExport(assessment, {
      patientId: "patient-1",
      format: "json",
    });

    expect(csv.filename).toBe("trial-candidate-assessment-assessment-1.csv");
    expect(csv.content).toContain("screening-only-notice");
    expect(csv.content).toContain("possible-with-questions");
    expect(csv.headers["Cache-Control"]).toBe("private, no-store");
    expect(JSON.parse(json.content).assessment.id).toBe("assessment-1");
    expect(() =>
      buildAssessmentExport(assessment, {
        patientId: "another-patient",
        format: "json",
      }),
    ).toThrow("assessment-patient-scope-denied");
  });

  it("reports cross-surface conformance with actionable invariant checks", () => {
    const report = buildPresentationConformanceReport(assessment);

    expect(report.passed).toBe(true);
    expect(report.surfaces).toEqual([
      "patient",
      "managed-patient",
      "support",
      "clinician",
      "print",
      "export",
    ]);
    expect(report.findings).toEqual([]);
    expect(report.contractVersion).toBe("trial-candidate-assessment/1");
  });
});
