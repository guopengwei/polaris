import { describe, expect, it } from "vitest";

import { buildTrialCandidateAssessmentPdf } from "~/lib/services/trial-candidate-assessment-pdf.server";

import {
  browseCandidatePresentations,
  buildAssessmentExport,
  buildAssessmentQualificationReport,
  buildDiscussionPacket,
  buildPresentation,
  type RegistryVersion,
  resolveTrialCandidateAssessmentStagingVersion,
  runTrialCandidateAssessment,
  type TrialAssessmentJobInput,
} from "~/lib/trial-candidate-assessment";
import {
  buildPresentationCsv,
  buildPresentationShareText,
} from "~/lib/trial-results/client-export";

const createdAt = "2026-08-23T12:00:00.000Z";

function registry(input: {
  id: string;
  title: string;
  diseaseState?: "exact" | "broader";
  criterionKind?: "inclusion" | "exclusion";
  criterionValue?: string;
  latitude: number;
  sourceUpdatedAt?: string;
}): RegistryVersion {
  return {
    id: input.id,
    source: "ClinicalTrials.gov",
    sourceRecordId: `NCT${input.id.replace(/\D/gu, "").padStart(8, "0")}`,
    title: input.title,
    payloadDigest: `sha256:${input.id.padEnd(64, "a").slice(0, 64)}`,
    retrievedAt: createdAt,
    sourceUpdatedAt: input.sourceUpdatedAt ?? "2026-08-21T12:00:00.000Z",
    freshness: "current",
    recruitmentStatus: "RECRUITING",
    studyType: "INTERVENTIONAL",
    primaryPurpose: "TREATMENT",
    rawDiseaseTerms: ["Non-small cell lung cancer"],
    diseaseAnnotations: [
      {
        code: "C2926",
        label: "Non-small cell lung cancer",
        terminologyVersion: "ncit/2026-08",
        method: "curated",
        state: input.diseaseState ?? "exact",
        evidence: `${input.id}#conditions`,
      },
    ],
    phases: ["PHASE2"],
    interventions: [
      {
        sourceName: `Drug ${input.id}`,
        type: "DRUG",
        modalities: ["targeted therapy"],
        mechanisms: ["EGFR inhibitor"],
        targets: ["EGFR"],
        combination: false,
        provenance: `${input.id}#interventions`,
      },
    ],
    sites: [
      {
        id: `${input.id}:site`,
        name: `Cancer Center ${input.id}`,
        status: "RECRUITING",
        city: "Seattle",
        country: "United States",
        latitude: input.latitude,
        longitude: -122.33,
        precision: "city",
        remoteParticipation: "unknown",
        contacts: [],
      },
    ],
    criteria: [
      {
        id: `${input.id}:criterion`,
        kind: input.criterionKind ?? "inclusion",
        text: input.criterionValue ?? "EGFR L858R mutation",
        sourceText: `- ${input.criterionValue ?? "EGFR L858R mutation"}`,
        logic: "all",
        deterministicRule: {
          factKind: "biomarker",
          operator: "contains",
          value: input.criterionValue ?? "EGFR L858R",
          comparisonVersion: "conflict-policy/1",
          approvedForVerifiedConflict: true,
          valueType: "coded-string",
          requiredPrecision: "exact",
          maximumEvidenceAgeDays: 365,
          allowedProvenancePrefixes: ["molecular/"],
        },
      },
    ],
  };
}

function assessmentInput(): TrialAssessmentJobInput {
  return {
    assessmentId: "assessment-v5",
    createdAt,
    contractVersion: "trial-candidate-assessment/5",
    policyVersions: {
      conflict: "conflict/1",
      ranking: "ranking/4",
      portfolio: "portfolio/2",
      terminology: "ncit/2026-08",
      discovery: "discovery-fit/3",
      patientEvidence: "patient-evidence-manifest/3",
      studyScope: "oncology-study-scope/1",
      eligibilityParser: "eligibility-parser/2",
      clinicalRelevance: "clinical-relevance/2",
      screeningOutlook: "screening-outlook/2",
      siteProximity: "site-proximity/1",
    },
    snapshot: {
      id: "snapshot-v5",
      patientId: "patient-v5",
      createdAt,
      evidence: [
        {
          id: "disease-nsclc",
          kind: "disease",
          value: "Non-small cell lung cancer",
          verification: "verified",
          observedAt: "2026-08-20T00:00:00.000Z",
          precision: "exact",
          provenance: "pathology/report-1",
          contradiction: "none",
          permittedUse: "trial-screening",
        },
        {
          id: "variant-egfr",
          kind: "biomarker",
          value: "EGFR L858R positive",
          verification: "verified",
          observedAt: "2026-08-20T00:00:00.000Z",
          precision: "exact",
          provenance: "molecular/report-2",
          contradiction: "none",
          permittedUse: "trial-screening",
        },
      ],
      preferences: {
        travelOrigin: {
          latitude: 47.61,
          longitude: -122.33,
          precision: "city",
        },
        maxTravelKm: 100,
        remote: "acceptable",
        recordedAt: createdAt,
        source: "patient",
      },
    },
    sources: [
      {
        source: "ClinicalTrials.gov",
        status: "complete",
        queries: ["sha256:fixture"],
        pagesFetched: 1,
        recordsSeen: 4,
        retainedRecords: 4,
        retries: 0,
        limits: [],
        failures: [],
        startedAt: createdAt,
        completedAt: createdAt,
      },
    ],
    registryVersions: [
      registry({ id: "rv-1", title: "Strong but farther", latitude: 48.06 }),
      registry({
        id: "rv-2",
        title: "Closer with confirmation needed",
        criterionValue: "ECOG 0 or 1",
        latitude: 47.62,
      }),
      registry({
        id: "rv-3",
        title: "Known exclusion conflict",
        criterionKind: "exclusion",
        latitude: 47.615,
      }),
      registry({
        id: "rv-4",
        title: "Broad cancer wording only",
        diseaseState: "broader",
        criterionValue: "ECOG 0 or 1",
        latitude: 47.611,
      }),
    ],
  };
}

describe("trial-candidate-assessment/5 three-answer seam", () => {
  it("fails closed unless the exact staging version flag is selected", () => {
    expect(
      resolveTrialCandidateAssessmentStagingVersion({
        environment: "staging",
        v2Flag: "false",
        v3Flag: "false",
        v4Flag: "false",
        v5Flag: "true",
      }),
    ).toBe(5);
    expect(() =>
      resolveTrialCandidateAssessmentStagingVersion({
        environment: "staging",
        v2Flag: "false",
        v3Flag: "false",
        v4Flag: "true",
        v5Flag: "true",
      }),
    ).toThrow("trial-candidate-assessment-staging-flags-conflict");
  });

  it("publishes three evidence-linked answers and ranks clinical meaning before distance", () => {
    const assessment = runTrialCandidateAssessment(assessmentInput());

    expect(assessment.candidates.map((candidate) => candidate.title)).toEqual([
      "Strong but farther",
      "Closer with confirmation needed",
      "Known exclusion conflict",
    ]);
    expect(assessment.candidates[0]).toMatchObject({
      canonicalRank: 1,
      clinicalRelevance: {
        strength: "exact-phenotype",
        patientEvidenceRefs: expect.arrayContaining(["disease-nsclc"]),
      },
      screeningOutlook: { state: "strong-apparent-fit" },
      recruitingSiteProximity: {
        status: "definitive",
        siteId: "rv-1:site",
        originPrecision: "city",
        freshness: "current",
      },
    });
    expect(assessment.candidates[0]).not.toHaveProperty("relevanceScore");
    expect(assessment.candidates[1]?.screeningOutlook).toMatchObject({
      state: "possible-fit-confirmation-needed",
      confirmationNeeds: [expect.stringContaining("ECOG")],
    });
    expect(assessment.candidates[2]).toMatchObject({
      screeningOutlook: { state: "known-conflict" },
      portfolioStatus: "excluded-known-conflict",
    });
    expect(assessment.portfolio.map((candidate) => candidate.title)).toEqual([
      "Strong but farther",
      "Closer with confirmation needed",
    ]);
    expect(JSON.stringify(assessment)).not.toContain("rankingScore");
  });

  it("creates a Verified Conflict for a verified unmet exact inclusion", () => {
    const source = assessmentInput();
    const version = registry({
      id: "rv-unmet",
      title: "Never-smoker protocol",
      latitude: 47.62,
    });
    const criterion = version.criteria[0];
    if (!criterion?.deterministicRule) throw new Error("criterion required");
    criterion.text = "Never-smoker status required";
    criterion.deterministicRule = {
      ...criterion.deterministicRule,
      factKind: "smoking-status",
      operator: "equals",
      value: "never smoker",
      allowedProvenancePrefixes: ["clinician/"],
    };
    source.registryVersions = [version];
    source.snapshot.evidence.push({
      id: "smoking-current",
      kind: "smoking-status",
      value: "current smoker",
      verification: "verified",
      observedAt: "2026-08-20T00:00:00.000Z",
      precision: "exact",
      provenance: "clinician/history",
      contradiction: "none",
      permittedUse: "trial-screening",
    });

    const candidate = runTrialCandidateAssessment(source).candidates[0];
    expect(candidate?.criterionFindings[0]?.state).toBe("not_met");
    expect(candidate?.verifiedConflicts).toHaveLength(1);
    expect(candidate?.screeningOutlook?.state).toBe("known-conflict");
  });

  it("does not establish relevance from stale or imprecise evidence", () => {
    const stale = assessmentInput();
    const staleDisease = stale.snapshot.evidence[0];
    if (!staleDisease) throw new Error("disease fixture required");
    staleDisease.observedAt = "2010-01-01T00:00:00.000Z";
    expect(runTrialCandidateAssessment(stale).candidates).toEqual([]);

    const imprecise = assessmentInput();
    const impreciseDisease = imprecise.snapshot.evidence[0];
    if (!impreciseDisease) throw new Error("disease fixture required");
    impreciseDisease.precision = "approximate";
    expect(runTrialCandidateAssessment(imprecise).candidates).toEqual([]);
  });

  it("keeps a clinician-reviewed selected label in discovery without inventing exact precision", () => {
    const source = assessmentInput();
    const disease = source.snapshot.evidence[0];
    if (!disease) throw new Error("disease fixture required");
    source.registryVersions = [source.registryVersions[0] as RegistryVersion];
    disease.id = "selected-disease:snapshot";
    disease.precision = "unknown";
    disease.evidenceAuthority = "clinician-verified";
    disease.review = {
      eventId: "event",
      decision: "verify",
      reason: "reviewed",
      reviewedAt: source.createdAt,
      reviewedBy: "clinician",
    };
    expect(runTrialCandidateAssessment(source).candidates).toHaveLength(1);
    disease.contradiction = "superseded";
    expect(runTrialCandidateAssessment(source).candidates).toHaveLength(0);
  });

  it("retains a Resolved Primary Disease only as a Possible fit", () => {
    const source = assessmentInput();
    const disease = source.snapshot.evidence[0];
    if (!disease) throw new Error("disease fixture required");
    disease.verification = "unverified";
    disease.precision = "unknown";
    Object.assign(disease, {
      evidenceAuthority: "resolved-primary-disease",
    });
    source.registryVersions = [source.registryVersions[0] as RegistryVersion];

    const candidate = runTrialCandidateAssessment(source).candidates[0];

    expect(candidate).toMatchObject({
      clinicalRelevance: {
        summary: expect.stringContaining("Resolved Primary Disease"),
        factors: expect.arrayContaining([
          expect.objectContaining({
            kind: "disease",
            evidenceAuthority: "resolved-primary-disease",
          }),
        ]),
      },
      screeningOutlook: {
        state: "possible-fit-confirmation-needed",
        confirmationNeeds: expect.arrayContaining([
          expect.stringContaining("Confirm the resolved primary disease"),
        ]),
      },
      verifiedConflicts: [],
    });
  });

  it("retains a Resolved Molecular Finding only as a Possible basket fit", () => {
    const source = assessmentInput();
    const mutation = source.snapshot.evidence[1];
    if (!mutation) throw new Error("molecular fixture required");
    source.snapshot.evidence = [
      Object.assign(mutation, {
        verification: "unverified" as const,
        evidenceAuthority: "resolved-molecular-finding",
      }),
    ];
    const version = registry({
      id: "rv-basket-resolved",
      title: "EGFR L858R advanced solid tumor basket",
      diseaseState: "broader",
      latitude: 47.62,
    });
    version.rawDiseaseTerms = ["Advanced solid tumor"];
    source.registryVersions = [version];

    const candidate = runTrialCandidateAssessment(source).candidates[0];

    expect(candidate).toMatchObject({
      clinicalRelevance: {
        strength: "verified-molecular-basket",
        summary: expect.stringContaining("Resolved Molecular Finding"),
        factors: expect.arrayContaining([
          expect.objectContaining({
            evidenceAuthority: "resolved-molecular-finding",
            kind: "biomarker",
          }),
        ]),
      },
      screeningOutlook: {
        state: "possible-fit-confirmation-needed",
        confirmationNeeds: expect.arrayContaining([
          expect.stringContaining("Confirm the resolved molecular finding"),
        ]),
      },
      verifiedConflicts: [],
    });
  });

  it("retains every governed relevance factor with patient and registry evidence", () => {
    const source = assessmentInput();
    const version = source.registryVersions[0];
    if (!version) throw new Error("registry fixture required");
    version.detailedDescription =
      "Treatment for Stage IV disease after prior osimertinib.";
    source.registryVersions = [version];
    source.snapshot.evidence.push(
      {
        id: "stage-iv",
        kind: "stage",
        value: "Stage IV",
        verification: "verified",
        observedAt: "2026-08-20T00:00:00.000Z",
        precision: "exact",
        provenance: "clinician/staging",
        contradiction: "none",
        permittedUse: "trial-screening",
      },
      {
        id: "prior-osimertinib",
        kind: "treatment",
        value: "osimertinib",
        verification: "verified",
        observedAt: "2026-08-20T00:00:00.000Z",
        precision: "exact",
        provenance: "clinician/treatment",
        contradiction: "none",
        permittedUse: "trial-screening",
      },
    );

    const factors =
      runTrialCandidateAssessment(source).candidates[0]?.clinicalRelevance
        ?.factors;
    expect(factors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "stage",
          relationship: "exact",
          patientEvidenceRefs: ["stage-iv"],
          registryEvidenceRefs: [`${version.id}#description`],
        }),
        expect.objectContaining({
          kind: "treatment-history",
          relationship: "exact",
          patientEvidenceRefs: ["prior-osimertinib"],
          registryEvidenceRefs: [`${version.id}#description`],
        }),
      ]),
    );
  });

  it("uses stable site ties and abstains when registry status is stale", () => {
    const currentInput = assessmentInput();
    const current = currentInput.registryVersions[0];
    if (!current) throw new Error("registry fixture required");
    const baseSite = current.sites[0];
    if (!baseSite) throw new Error("site fixture required");
    current.sites = [
      {
        ...baseSite,
        id: "site-b",
        name: "Site B",
      },
      {
        ...baseSite,
        id: "site-a",
        name: "Site A",
        remoteParticipation: "yes",
        remoteEvidence: `${current.id}#remote`,
      },
    ];
    currentInput.registryVersions = [current];
    const tied = runTrialCandidateAssessment(currentInput).candidates[0];
    expect(tied?.recruitingSiteProximity).toMatchObject({
      status: "definitive",
      siteId: "site-a",
      remoteParticipation: "yes",
    });

    const staleInput = assessmentInput();
    const stale = staleInput.registryVersions[0];
    if (!stale) throw new Error("registry fixture required");
    stale.sourceUpdatedAt = "2026-07-01T00:00:00.000Z";
    staleInput.registryVersions = [stale];
    expect(
      runTrialCandidateAssessment(staleInput).candidates[0]
        ?.recruitingSiteProximity,
    ).toMatchObject({
      status: "abstained",
      freshness: "stale",
      limitation: expect.stringContaining("not fresh enough"),
    });
  });

  it("keeps the same three answers in patient presentation, browsing, and export", async () => {
    const assessment = runTrialCandidateAssessment(assessmentInput());
    const presentation = buildPresentation(assessment, {
      audience: "patient",
      patientId: assessment.patientId,
      canViewSensitiveEvidence: false,
      canAppendDisposition: false,
    });
    const page = browseCandidatePresentations(assessment, {
      filters: { screeningOutlooks: ["possible-fit-confirmation-needed"] },
      pageSize: 1,
      cursor: null,
    });
    const packet = buildDiscussionPacket(assessment, assessment.patientId);
    const csv = buildAssessmentExport(assessment, {
      patientId: assessment.patientId,
      format: "csv",
    }).content;
    const json = JSON.parse(
      buildAssessmentExport(assessment, {
        patientId: assessment.patientId,
        format: "json",
      }).content,
    );
    const clientCsv = buildPresentationCsv(presentation);
    const shareText = buildPresentationShareText(presentation);
    const pdf = await buildTrialCandidateAssessmentPdf(assessment, []);

    expect(presentation.candidatePage.items[0]).toMatchObject({
      canonicalRank: 1,
      clinicalRelevance: { strength: "exact-phenotype" },
      screeningOutlook: { state: "strong-apparent-fit" },
      recruitingSiteProximity: { status: "definitive" },
    });
    expect(presentation.candidatePage.items[0]?.summaryOnly).not.toBe(true);
    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.screeningOutlook?.state).toBe(
      "possible-fit-confirmation-needed",
    );
    expect(packet).toContain("Why it may fit");
    expect(packet).toContain("Screening outlook: Strong apparent fit");
    expect(packet).toContain("Registry-listed recruiting site");
    expect(packet).not.toContain("Relevance Score");
    expect(csv).toContain("why-it-may-fit");
    expect(csv).toContain("screening-outlook");
    expect(csv).toContain("distance-km-straight-line");
    expect(json.assessment.candidates[0]).toMatchObject({
      canonicalRank: 1,
      screeningOutlook: { state: "strong-apparent-fit" },
      recruitingSiteProximity: { status: "definitive" },
    });
    expect(clientCsv).toContain("nearest-registry-listed-recruiting-site");
    expect(shareText).toContain("Why it may fit");
    expect(pdf.byteLength).toBeGreaterThan(500);
  });

  it("reports clinical, ranking, portfolio, site, and subgroup measures separately", async () => {
    const report = await buildAssessmentQualificationReport({
      intendedUse:
        "Oncology Trial Candidate identification for clinician-assisted screening",
      benchmarkVersion: "locked-oncology-cases/1",
      adjudicatorLabelVersion: "oncology-panel/1",
      cases: [
        {
          id: "case-nsclc",
          subgroup: "adult-nsclc",
          input: assessmentInput(),
          expectedRetainedRegistryVersionIds: ["rv-1", "rv-2", "rv-3"],
          expectedScreeningOutlooks: {
            "rv-1": "strong-apparent-fit",
            "rv-2": "possible-fit-confirmation-needed",
            "rv-3": "known-conflict",
          },
          expectedCanonicalOrder: ["rv-1", "rv-2", "rv-3"],
          expectedPortfolioIds: ["rv-1", "rv-2"],
          expectedSiteDistancesKm: { "rv-1": 50 },
          expectedSourceFreshness: { "rv-1": "current" },
          clinicianUsefulnessScore: 0.8,
        },
      ],
    });

    expect(report.thresholds).toBeNull();
    expect(report.metrics).toMatchObject({
      discoveryRecall: 1,
      falseExclusionRate: 0,
      falseReassuranceCount: 0,
      screeningOutlookAgreement: 1,
      exactRankAgreement: 1,
      portfolioAgreement: 1,
      siteDistanceCorrectness: 1,
      sourceFreshnessCorrectness: 1,
      siteAbstentionCount: 0,
      clinicianUsefulness: 0.8,
    });
    expect(report.subgroups[0]).toMatchObject({
      subgroup: "adult-nsclc",
      caseCount: 1,
      metrics: { screeningOutlookAgreement: 1 },
      uncertainty: { confidenceInterval: null },
    });
    expect(report.reportDigest).toMatch(/^sha256:[a-f0-9]{64}$/u);
  });
});

describe("V5 PDF clinical details", () => {
  it("retains conflict reasons, exact criteria, contacts and explicit whole-artifact fallback", async () => {
    const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const assessment = runTrialCandidateAssessment(assessmentInput());
    const candidate = assessment.candidates[0];
    if (!candidate?.screeningOutlook) throw new Error("Missing candidate");
    candidate.screeningOutlook.reasons = ["VERIFIED_CONFLICT_MARKER"];
    candidate.verifiedConflicts = [
      {
        criterionId: "criterion-1",
        ruleVersion: "test",
        patientEvidenceRefs: ["record-1"],
        registryEvidenceRef: "registry-1",
        explanation: "VERIFIED_CONFLICT_MARKER",
      },
    ];
    candidate.criterionFindings.push({
      criterionId: "unknown-criterion",
      criterionKind: "inclusion",
      criterionText: "EXACT_CRITERION_MARKER",
      state: "unknown",
      patientEvidenceRefs: [],
      registryEvidenceRef: "registry-1",
      missingEvidence: ["UNKNOWN_EVIDENCE_MARKER"],
      method: "deterministic",
      methodVersion: "test",
    });
    const site = candidate.sites[0];
    if (!site) throw new Error("Missing site");
    site.contacts.push({
      name: "SITE_CONTACT_MARKER",
      email: "synthetic@example.test",
      role: "screening",
      source: "Synthetic registry",
      retrievedAt: createdAt,
    });
    const document = await getDocument({
      data: await buildTrialCandidateAssessmentPdf(assessment, [], "es"),
      useSystemFonts: true,
    }).promise;
    let text = "";
    for (let index = 1; index <= document.numPages; index += 1) {
      const content = await (await document.getPage(index)).getTextContent();
      text += content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
    }
    await document.destroy();
    text = text.replace(/\s+/gu, " ");
    for (const marker of [
      "VERIFIED_CONFLICT_MARKER",
      "EXACT_CRITERION_MARKER",
      "UNKNOWN_EVIDENCE_MARKER",
      "SITE_CONTACT_MARKER",
      "Effective artifact language: English",
      "Clinical translation review has not been released",
    ])
      expect(text).toContain(marker);
    const redacted = {
      ...assessment,
      candidates: assessment.candidates.map((item) => ({
        ...item,
        criterionFindings: [],
        verifiedConflicts: [],
        ...(item.screeningOutlook
          ? { screeningOutlook: { ...item.screeningOutlook, reasons: [] } }
          : {}),
      })),
    };
    const redactedDoc = await getDocument({
      data: await buildTrialCandidateAssessmentPdf(redacted, []),
      useSystemFonts: true,
    }).promise;
    let redactedText = "";
    for (let index = 1; index <= redactedDoc.numPages; index += 1) {
      const content = await (await redactedDoc.getPage(index)).getTextContent();
      redactedText += content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
    }
    await redactedDoc.destroy();
    for (const marker of [
      "VERIFIED_CONFLICT_MARKER",
      "EXACT_CRITERION_MARKER",
      "UNKNOWN_EVIDENCE_MARKER",
    ])
      expect(redactedText).not.toContain(marker);
  });
});
