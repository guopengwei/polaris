import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { buildTrialCandidateAssessmentPdf } from "~/lib/services/trial-candidate-assessment-pdf.server";
import {
  browseCandidatePresentations,
  browseCandidates,
  buildAssessmentExport,
  buildDiscussionPacket,
  buildPresentation,
  buildPresentationConformanceReport,
  comparePresentationInvariants,
  resolveAssessmentBoundaryAccess,
  resolveAssessmentPresentationPermissions,
  resolveRawAssessmentBoundaryAccess,
  scopeAssessmentCandidates,
  scopeReviewDispositions,
  type TrialCandidateAssessment,
} from "~/lib/trial-candidate-assessment";
import {
  buildPresentationCsv,
  buildPresentationShareText,
} from "~/lib/trial-results/client-export";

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
      relevanceScore: 87,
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

async function extractPdfText(pdf: Uint8Array): Promise<string> {
  const document = await getDocument({ data: pdf }).promise;
  try {
    const pages = await Promise.all(
      Array.from({ length: document.numPages }, async (_, index) => {
        const page = await document.getPage(index + 1);
        const content = await page.getTextContent();
        return content.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ");
      }),
    );
    return pages.join(" ");
  } finally {
    await document.destroy();
  }
}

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
      canViewSensitiveEvidence: false,
      canAppendDisposition: false,
    });
    const clinician = buildPresentation(assessment, {
      audience: "clinician",
      patientId: "patient-1",
      canViewSensitiveEvidence: true,
      canAppendDisposition: true,
    });
    const managedOncologyClinician = buildPresentation(assessment, {
      audience: "managed-patient",
      patientId: "patient-1",
      canViewSensitiveEvidence: true,
      canAppendDisposition: false,
    });

    expect(comparePresentationInvariants(patient, support)).toEqual([]);
    expect(patient.actions).not.toContain("append-review-disposition");
    expect(patient.actions).toContain("shortlist-candidate");
    expect(patient.safetyNotice).toContain("does not confirm eligibility");
    expect(patient.coverageSummary).toContain("partial");
    expect(patient.candidatePage.items[0]?.unknowns).toEqual([]);
    expect(clinician.candidatePage.items[0]?.unknowns).toEqual([
      "Current ECOG performance status",
    ]);
    expect(
      managedOncologyClinician.candidatePage.items[0]?.criterionFindings,
    ).toHaveLength(1);
    expect(patient.sensitiveEvidence).toBeUndefined();
    expect(support.sensitiveEvidence).toBeUndefined();
    expect(clinician.sensitiveEvidence).toEqual({
      patientEvidence: [],
      registryVersions: [],
    });
  });

  it("shows discovery scores only in clinician and administrator audit data", () => {
    const v2 = {
      ...assessment,
      contractVersion: "trial-candidate-assessment/2",
      policyVersions: {
        ...assessment.policyVersions,
        discovery: "discovery-fit/1" as const,
      },
      discoveryCoverage: {
        discovered: 3,
        scopeExcluded: 1,
        assessed: 2,
        deferred: 1,
        overrideRetained: 0,
      },
      discoveryDecisions: [
        {
          registryVersionId: "rv-deferred",
          sourceRecordId: "NCT00000002",
          policyVersion: "discovery-fit/1" as const,
          score: 44,
          factors: [],
          outcome: "deferred" as const,
          reasons: ["discovery-fit-cutoff-not-met"],
          laneProvenance: ["broad-disease-1"],
          payloadDigest: `sha256:${"a".repeat(64)}`,
          basketOverride: false,
        },
      ],
    };
    const patient = buildPresentation(v2, {
      audience: "patient",
      patientId: "patient-1",
      canViewSensitiveEvidence: false,
      canAppendDisposition: false,
      canViewDiscoveryAudit: false,
    });
    const clinician = buildPresentation(v2, {
      audience: "clinician",
      patientId: "patient-1",
      canViewSensitiveEvidence: true,
      canAppendDisposition: true,
      canViewDiscoveryAudit: true,
    });

    expect(patient.discoveryCoverage).toEqual(v2.discoveryCoverage);
    expect(patient.discoveryAudit).toBeUndefined();
    expect(JSON.stringify(patient)).not.toContain('"score":44');
    expect(clinician.discoveryAudit).toEqual(v2.discoveryDecisions);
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

    const canonicalOrder = [candidates[4], candidates[2], candidates[0]].filter(
      (candidate): candidate is (typeof candidates)[number] =>
        Boolean(candidate),
    );
    expect(
      browseCandidates(canonicalOrder, {
        filters: {},
        pageSize: 3,
        cursor: null,
      }).items.map((candidate) => candidate.id),
    ).toEqual(["candidate-04", "candidate-02", "candidate-00"]);
  });

  it("supports the complete structured server filter vocabulary", () => {
    const candidate = {
      ...fixtureCandidate,
      orderingFactors: [
        ...fixtureCandidate.orderingFactors,
        {
          factor: "preference-alignment",
          direction: "higher-first" as const,
          value: 2,
          missingValueTreatment: "neutral" as const,
          explanation: "Phase and modality preferences align",
        },
      ],
      interventions: [
        {
          sourceName: "Osimertinib",
          type: "drug",
          modalities: ["targeted-therapy"],
          mechanisms: ["EGFR inhibitor"],
          targets: ["EGFR"],
          combination: false,
          provenance: "legacy fixture",
        },
      ],
      sites: [
        {
          id: "site-1",
          name: "Seattle Center",
          status: "recruiting",
          country: "United States",
          precision: "city" as const,
          remoteParticipation: "unknown" as const,
          contacts: [],
          distanceKm: 25,
        },
      ],
    };
    const page = browseCandidates([candidate], {
      filters: {
        criterionStates: ["unknown"],
        countries: ["United States"],
        siteIds: ["site-1"],
        maximumDistanceKm: 50,
        interventionNames: ["Osimertinib"],
        modalities: ["targeted-therapy"],
        mechanisms: ["EGFR inhibitor"],
        recruitmentStatuses: ["recruiting"],
        preferenceFit: ["aligned"],
      },
      pageSize: 10,
      cursor: null,
    });

    expect(page.items).toEqual([candidate]);
    expect(
      browseCandidatePresentations(
        { ...assessment, candidates: [candidate] },
        {
          filters: { lifecycles: ["legacy"] },
          pageSize: 10,
          cursor: null,
        },
      ).total,
    ).toBe(0);
  });

  it("keeps safety, provenance, unknowns, and coverage in discussion exports", () => {
    const packet = buildDiscussionPacket(assessment, "patient-1");

    expect(packet).toContain("does not confirm eligibility");
    expect(packet).toContain("Current ECOG performance status");
    expect(packet).toContain("ClinicalTrials.gov: partial");
    expect(packet).not.toContain("trial-candidate-assessment/1");
    expect(packet).not.toContain("snapshot-1");
    expect(packet).toContain("## Rank 1:");
    expect(packet).toContain("Why this trial may be relevant:");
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
    ).toBe(false);
    expect(
      resolveAssessmentBoundaryAccess({
        environment: "production",
        releaseState: "active",
        actorRole: "patient",
        patientInLimitedCohort: false,
        releaseEvidenceVerified: true,
        releaseAuthorization: { allowed: true, reasons: [] },
      }),
    ).toBe(true);
    expect(
      resolveRawAssessmentBoundaryAccess({
        environment: "production",
        releaseState: "active",
        actorRole: "patient",
        patientInLimitedCohort: false,
        releaseEvidenceVerified: true,
        releaseAuthorization: { allowed: true, reasons: [] },
      }),
    ).toBe(false);
  });

  it("limits sensitive evidence and dispositions to the explicit clinician matrix", () => {
    expect(
      resolveAssessmentPresentationPermissions({
        role: "caregiver_support",
        patientId: "patient-1",
      }),
    ).toMatchObject({
      audience: "support",
      canViewSensitiveEvidence: false,
      canAppendDisposition: false,
    });
    expect(
      resolveAssessmentPresentationPermissions({
        role: "caregiver_oncologist",
        patientId: "patient-1",
      }),
    ).toMatchObject({
      audience: "clinician",
      canViewSensitiveEvidence: true,
      canAppendDisposition: true,
    });
  });

  it("generates scoped CSV and JSON exports from the same canonical assessment", () => {
    const dispositions = [
      {
        id: "review-1",
        idempotencyKey: "review-1",
        assessmentId: assessment.id,
        patientId: assessment.patientId,
        actorId: "clinician-1",
        actorRole: "clinician" as const,
        candidateId: assessment.candidates[0]?.id ?? null,
        eventType: "disposition" as const,
        disposition: "discuss",
        reason: "Review unknown criteria",
        correction: null,
        priorEventId: null,
        createdAt: "2026-08-13T13:00:00.000Z",
      },
    ];
    const csv = buildAssessmentExport(assessment, {
      patientId: "patient-1",
      format: "csv",
      dispositions,
    });
    const json = buildAssessmentExport(assessment, {
      patientId: "patient-1",
      format: "json",
      dispositions,
    });
    const print = buildAssessmentExport(assessment, {
      patientId: "patient-1",
      format: "print",
      dispositions,
    });
    const email = buildAssessmentExport(assessment, {
      patientId: "patient-1",
      format: "email",
      dispositions,
    });

    expect(csv.filename).toBe("trial-candidate-assessment-assessment-1.csv");
    expect(csv.content).toContain("screening-only-notice");
    expect(csv.content).toContain("possible-with-questions");
    expect(csv.headers["Cache-Control"]).toBe("private, no-store");
    expect(JSON.parse(json.content).assessment.lifecycle).toBe("current");
    expect(json.content).not.toContain("assessment-1");
    expect(json.content).not.toContain("snapshot-1");
    expect(json.content).not.toContain("rv-1#criterion-1");
    expect(csv.content).toContain("review-event-type");
    expect(csv.content).toContain("Review unknown criteria");
    expect(csv.content).toContain("relevance-score-heuristic");
    expect(csv.content).toContain("87");
    expect(csv.content).toContain("2026-08-13T10:00:00.000Z");
    expect(print.contentType).toContain("text/html");
    expect(print.content).toContain("screening and discussion");
    expect(email.content).toContain("Clinician review history");
    expect(email.content).toContain("Relevance Score: 87/100");
    expect(email.content).toContain("## Rank 1:");
    expect(email.content).toContain("Why this trial may be relevant:");
    expect(email.content).toContain(
      "https://clinicaltrials.gov/study/NCT00000001",
    );
    const formulaSafeCsv = buildAssessmentExport(
      {
        ...assessment,
        candidates: [
          {
            ...fixtureCandidate,
            title: '=HYPERLINK("https://unsafe.example")',
          },
        ],
      },
      { patientId: "patient-1", format: "csv" },
    );
    expect(formulaSafeCsv.content).toContain("'=HYPERLINK");
    expect(() =>
      buildAssessmentExport(assessment, {
        patientId: "another-patient",
        format: "json",
      }),
    ).toThrow("assessment-patient-scope-denied");
  });

  it("renders a scoped PDF discussion packet", async () => {
    const pdf = await buildTrialCandidateAssessmentPdf(assessment, []);

    expect(new TextDecoder().decode(pdf.slice(0, 4))).toBe("%PDF");
    const text = await extractPdfText(pdf);
    expect(text).toMatch(/Rank\s+1\s*:\s*An evidence-first study/);
    expect(text).toContain("Important criteria remain unknown");
    expect(text).toContain("NCT00000001");
    expect(text).toContain("does not confirm eligibility");
  });

  it("keeps score-unavailable, restricted, and shortlist fixtures aligned", async () => {
    const secondCandidate = {
      ...fixtureCandidate,
      id: "candidate-2",
      title: "A second study",
      sourceRecordId: "NCT00000002",
      relevanceScore: undefined,
      interventions: [
        {
          sourceName: "Public intervention name",
          type: "DRUG",
          modalities: ["targeted therapy"],
          mechanisms: ["inhibition"],
          targets: ["EGFR"],
          combination: false,
          provenance: "private-intervention-provenance-id",
        },
      ],
      sites: [
        {
          id: "private-site-id",
          name: "Public trial site",
          status: "RECRUITING",
          country: "United States",
          precision: "city" as const,
          remoteParticipation: "unknown" as const,
          contacts: [
            {
              id: "private-contact-id",
              role: "coordinator",
              name: "Public contact",
              email: "trials@example.org",
              source: "private-contact-source-id",
              retrievedAt: "2026-08-13T10:00:00.000Z",
            },
          ],
        },
      ],
    };
    const scoreUnavailable = {
      ...assessment,
      candidates: [
        {
          ...fixtureCandidate,
          relevanceScore: undefined,
          criterionFindings: fixtureCandidate.criterionFindings.map(
            (finding) => ({
              ...finding,
              patientEvidenceRefs: ["private-patient-evidence-id"],
            }),
          ),
        },
        secondCandidate,
      ],
    };
    const restricted = buildPresentation(scoreUnavailable, {
      audience: "patient",
      patientId: "patient-1",
      canViewSensitiveEvidence: false,
      canAppendDisposition: false,
    });
    const selected = new Set(["candidate-1"]);
    const shortlistText = buildPresentationShareText(restricted, selected);
    const shortlistCsv = buildPresentationCsv(restricted, selected);
    const shortlistedAssessment = scopeAssessmentCandidates(scoreUnavailable, [
      "candidate-2",
    ]);
    const scopedDispositions = scopeReviewDispositions(
      [
        {
          id: "review-unselected",
          idempotencyKey: "review-unselected",
          assessmentId: assessment.id,
          patientId: assessment.patientId,
          actorId: "clinician-1",
          actorRole: "clinician",
          candidateId: "candidate-1",
          eventType: "disposition",
          disposition: "do-not-discuss",
          reason: "unselected-candidate-private-review",
          correction: null,
          priorEventId: null,
          createdAt: "2026-08-13T13:00:00.000Z",
        },
        {
          id: "review-selected",
          idempotencyKey: "review-selected",
          assessmentId: assessment.id,
          patientId: assessment.patientId,
          actorId: "clinician-1",
          actorRole: "clinician",
          candidateId: "candidate-2",
          eventType: "evidence-correction",
          disposition: "discuss",
          reason: "Review selected candidate",
          correction: {
            evidenceId: "private-correction-evidence-id",
            proposedValue: "private-correction-value",
            proposedVerification: "patient-reported",
          },
          priorEventId: null,
          createdAt: "2026-08-13T14:00:00.000Z",
        },
      ],
      ["candidate-2"],
    );
    const discussion = buildDiscussionPacket(
      shortlistedAssessment,
      "patient-1",
      scopedDispositions,
    );
    const email = buildAssessmentExport(shortlistedAssessment, {
      patientId: "patient-1",
      format: "email",
      dispositions: scopedDispositions,
    }).content;
    const print = buildAssessmentExport(shortlistedAssessment, {
      patientId: "patient-1",
      format: "print",
      dispositions: scopedDispositions,
    }).content;
    const serverCsv = buildAssessmentExport(shortlistedAssessment, {
      patientId: "patient-1",
      format: "csv",
      dispositions: scopedDispositions,
    }).content;
    const json = buildAssessmentExport(shortlistedAssessment, {
      patientId: "patient-1",
      format: "json",
      dispositions: scopedDispositions,
    }).content;
    const pdfText = await extractPdfText(
      await buildTrialCandidateAssessmentPdf(
        shortlistedAssessment,
        scopedDispositions,
      ),
    );

    for (const output of [discussion, email, print, serverCsv, json, pdfText]) {
      expect(output).toContain("Review Priority");
      expect(output).toContain("does not confirm eligibility");
      expect(output).toContain("A second study");
      expect(output).not.toContain("An evidence-first study");
      expect(output).toMatch(/(?:Rank\s+2|"rank":\s*2|"2")/);
      expect(output).not.toContain("private-patient-evidence-id");
      expect(output).not.toContain("rv-1#criterion-1");
      expect(output).not.toContain("conflict/1");
      expect(output).not.toContain("unselected-candidate-private-review");
      expect(output).not.toContain("private-correction-value");
      expect(output).not.toContain("patient-reported");
      expect(output).not.toContain("private-correction-evidence-id");
      expect(output).not.toContain("private-intervention-provenance-id");
      expect(output).not.toContain("private-site-id");
      expect(output).not.toContain("private-contact-id");
      expect(output).not.toContain("private-contact-source-id");
    }
    for (const output of [serverCsv, json, pdfText]) {
      expect(output).toContain("Public intervention name");
      expect(output).toContain("Public trial site");
    }
    for (const output of [shortlistText, shortlistCsv]) {
      expect(output).toContain("An evidence-first study");
      expect(output).not.toContain("A second study");
      expect(output).toContain("Review Priority");
    }
    expect(restricted.sensitiveEvidence).toBeUndefined();
    expect(shortlistText).not.toContain("patient evidence");
    expect(() =>
      scopeAssessmentCandidates(scoreUnavailable, ["not-a-candidate"]),
    ).toThrow("invalid-candidate-shortlist");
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
