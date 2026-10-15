import { readFileSync } from "node:fs";
import { join } from "node:path";
import { performGuidelineAnalysis } from "@workers/guideline/shared";
import type { GuidelineAnalysisPayload } from "@workers/guideline/types";
import {
  resolveCaregiverGuideContent,
  resolveGuidelineContent,
} from "@workers/shared/guideline-content";
import { createGuidelineQueueMessage } from "@workers/shared/queues";
import { describe, expect, it, vi } from "vitest";

vi.mock("~/lib/guidelines/nccn-data.server", () => ({
  resolveGuidelinePromptContext: vi.fn(() => {
    return "Disease-specific NCCN patient guideline excerpt.";
  }),
}));

function validGuidelinePayload(options?: { enhanced?: boolean }) {
  return {
    diagnosis: {
      oneLineSummary: "Caregiver-ready summary.",
      tnmStaging: null,
      molecularProfile: [],
      criticalDataGaps: [],
    },
    treatmentStrategy: {
      decisionTree: [],
      visualTimeline: [],
      clinicalTrialKeywords: [],
    },
    toxicityManagement: {
      sideEffectMatrix: [],
      prehabilitationPlan: [],
    },
    holisticCare: {
      nutritionalStrategy: {
        dietaryApproach: "Follow the oncology team's instructions.",
        specificRecommendations: [],
        supplementInteractions: [],
      },
      psychosocial: {
        heritableRiskAnalysis: "No inherited risk assessment available.",
        familialPattern: "not_assessed",
        caregiverGuidance: "Track symptoms and know when to call for help.",
      },
    },
    questionsForDoctor: [
      {
        question: "Which symptoms should trigger an urgent call?",
        context: "The caregiver needs clear escalation thresholds.",
        priority: "critical",
      },
    ],
    overallAssessment: "partially_compliant",
    complianceScore: 72,
    executiveSummary: "Caregiver-ready summary.",
    ...(options?.enhanced
      ? {
          evidenceAssessment: {
            findings: [
              {
                statement: "The supplied records support review.",
                priority: "standard",
                certainty: "moderate",
                evidenceRefs: ["patient:1", "guideline:1"],
                guidelineSections: ["Supplied guideline excerpt"],
                scoreRationale: "Both supplied sources support the finding.",
                sourceExcerpts: [
                  {
                    sourceRef: "patient:1",
                    quote: "Patient-specific oncology record.",
                  },
                  {
                    sourceRef: "guideline:1",
                    quote: "Disease-specific guideline evidence.",
                  },
                ],
                reportPaths: [
                  "$.executiveSummary",
                  "$.diagnosis.oneLineSummary",
                  "$.holisticCare.nutritionalStrategy.dietaryApproach",
                  "$.holisticCare.psychosocial.heritableRiskAnalysis",
                  "$.holisticCare.psychosocial.familialPattern",
                  "$.holisticCare.psychosocial.caregiverGuidance",
                  "$.questionsForDoctor[0]",
                ],
              },
            ],
            scoreRationale: {
              explanation: "The score uses only supplied evidence.",
              evidenceRefs: ["patient:1", "guideline:1"],
              guidelineSections: ["Supplied guideline excerpt"],
            },
          },
        }
      : {}),
  };
}

describe("guideline audience separation", () => {
  it("renders caregiver guideline analysis content on the proxy route", () => {
    const source = readFileSync(
      join(
        process.cwd(),
        "app/routes/dashboard/managed-patients.$proxyPatientId/guidelines.tsx",
      ),
      "utf8",
    );

    expect(source).not.toContain('from "~/routes/dashboard/guidelines"');
    expect(source).not.toContain("export default GuidelinesPage");
    expect(source).toContain("CaregiverGuidelinesContent");
    expect(source).toContain('audience: "caregiver"');
    expect(source).toContain('feature: "guidelines.analysis.support"');
  });

  it("keeps guideline queue messages audience-aware", () => {
    const patientMessage = createGuidelineQueueMessage({
      jobId: "job-patient-123",
      type: "analysis",
      patientId: "patient-123",
      guidelineId: "Pancreatic Cancer",
      contextHash: "context-123",
      traceId: "trace-patient-123",
    });
    const caregiverMessage = createGuidelineQueueMessage({
      jobId: "job-caregiver-123",
      type: "analysis",
      patientId: "patient-123",
      guidelineId: "Pancreatic Cancer",
      contextHash: "context-123",
      audience: "caregiver",
      traceId: "trace-caregiver-123",
    });

    expect(patientMessage.audience).toBe("patient");
    expect(caregiverMessage.audience).toBe("caregiver");
  });

  it("keeps disease guideline and caregiver guide as separate prompt sources", () => {
    const guidelineContent = resolveGuidelineContent("Pancreatic Cancer");
    const caregiverGuideContent = resolveCaregiverGuideContent();

    expect(guidelineContent).toBe(
      "Disease-specific NCCN patient guideline excerpt.",
    );
    expect(guidelineContent).not.toContain("Your core job as a caregiver");
    expect(caregiverGuideContent).toContain("Your core job as a caregiver");
    expect(caregiverGuideContent).toContain("One-page caregiver checklist");
  });

  it("builds caregiver prompts from caregiver role and supportive care context", async () => {
    let capturedPrompt = "";
    const generateContent = vi.fn(async (request: { contents: unknown[] }) => {
      const content = request.contents[0] as {
        parts: Array<{ text: string }>;
      };
      capturedPrompt = content.parts[0]?.text ?? "";
      return { text: JSON.stringify(validGuidelinePayload()) };
    });
    const client = {
      models: {
        generateContent,
      },
    };

    await performGuidelineAnalysis(
      client as never,
      "Patient has metastatic pancreatic cancer and fatigue.",
      "Pancreatic Cancer",
      "Disease-specific NCCN patient guideline excerpt.",
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      {
        audience: "caregiver",
        caregiverGuideContent:
          "Caregiver guide excerpt: Your core job as a caregiver is to notice changes early.",
      } as never,
    );

    expect(capturedPrompt).toContain("Caregiver guide excerpt");
    expect(capturedPrompt).toContain("Disease-specific NCCN patient guideline");
    expect(capturedPrompt).toContain("# CAREGIVER SUPPORTIVE CARE GUIDE");
    expect(capturedPrompt).toContain("notice changes early");
    expect(capturedPrompt).not.toContain(
      "Senior Oncology Caregiver Support Coordinator",
    );
    expect(capturedPrompt).not.toContain("at least 5");
    expect(capturedPrompt).toContain("insufficient_evidence");
    expect(capturedPrompt).not.toContain("360-Degree Patient Strategy Report");
  });

  it("builds patient prompts around clinician guideline sections, not patient-guide sections", async () => {
    let capturedPrompt = "";
    const generateContent = vi.fn(async (request: { contents: unknown[] }) => {
      const content = request.contents[0] as {
        parts: Array<{ text: string }>;
      };
      capturedPrompt = content.parts[0]?.text ?? "";
      return { text: JSON.stringify(validGuidelinePayload()) };
    });
    const client = {
      models: {
        generateContent,
      },
    };

    await performGuidelineAnalysis(
      client as never,
      "Patient has pancreatic adenocarcinoma and jaundice.",
      "Pancreatic Adenocarcinoma",
      [
        "# NCCN Guideline Reference: Pancreatic Adenocarcinoma",
        "## Disease Scope",
        "## Initial Evaluation and Diagnosis",
        "## Biomarkers, Germline Testing, and Molecular Profiling",
        "## Primary Treatment Pathways",
      ].join("\n\n"),
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      { audience: "patient" } as never,
    );

    expect(capturedPrompt).toContain("# CLINICIAN NCCN GUIDELINE SECTIONS");
    expect(capturedPrompt).toContain("Disease Scope");
    expect(capturedPrompt).toContain("Biomarkers");
    expect(capturedPrompt).not.toContain(
      "Senior Precision Medicine Consultant",
    );
    expect(capturedPrompt).not.toContain(
      "access to the world's leading oncology databases",
    );
    expect(capturedPrompt).not.toContain("drug names, doses, or procedures");
    expect(capturedPrompt).not.toContain("at least 3");
    expect(capturedPrompt).toContain("complianceScore` to null");
    expect(capturedPrompt).not.toContain("# PATIENT-FACING GUIDELINE SECTIONS");
    expect(capturedPrompt).not.toContain("NCCN patient guide");
  });

  it("rejects missing model sections instead of returning a completed fallback", async () => {
    const generateContent = vi.fn(async () => ({ text: "{}" }));

    await expect(
      performGuidelineAnalysis(
        { models: { generateContent } } as never,
        "Partial patient record.",
        "current-care-plan",
        "Partial reference.",
        { warn: vi.fn(), info: vi.fn() } as never,
        "en",
      ),
    ).rejects.toThrow("malformed or incomplete output");
    expect(generateContent).toHaveBeenCalledTimes(2);
    const repairRequest = (
      generateContent.mock.calls as unknown[][]
    )[1]?.[0] as {
      contents?: Array<{ parts?: Array<{ text?: string }> }>;
      config?: { responseJsonSchema?: unknown };
    };
    expect(repairRequest.config?.responseJsonSchema).toBeTruthy();
    expect(repairRequest.contents?.[0]?.parts?.[0]?.text).toContain(
      "# SCHEMA REPAIR",
    );
  });

  it("supplies a nested response schema matching the governed v2 report contract", async () => {
    let responseJsonSchema: Record<string, unknown> | undefined;
    const generateContent = vi.fn(
      async (request: { config?: { responseJsonSchema?: unknown } }) => {
        responseJsonSchema = request.config?.responseJsonSchema as
          | Record<string, unknown>
          | undefined;
        return {
          text: JSON.stringify(validGuidelinePayload({ enhanced: true })),
        };
      },
    );

    await performGuidelineAnalysis(
      { models: { generateContent } } as never,
      "Patient-specific oncology record.",
      "Prostate Cancer",
      "Disease-specific guideline evidence.",
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      { audience: "caregiver", promptVersion: 2 },
    );

    expect(responseJsonSchema?.required).toContain("evidenceAssessment");
    const properties = responseJsonSchema?.properties as Record<
      string,
      Record<string, unknown>
    >;
    expect(properties.diagnosis?.required).toEqual([
      "oneLineSummary",
      "tnmStaging",
      "molecularProfile",
      "criticalDataGaps",
    ]);
    expect(properties.treatmentStrategy?.required).toEqual([
      "decisionTree",
      "visualTimeline",
      "clinicalTrialKeywords",
    ]);
    expect(properties.evidenceAssessment?.required).toEqual([
      "findings",
      "scoreRationale",
    ]);
    const evidenceProperties = properties.evidenceAssessment?.properties as
      | Record<string, Record<string, unknown>>
      | undefined;
    const findingSchema = evidenceProperties?.findings?.items as
      | { required?: string[]; properties?: Record<string, unknown> }
      | undefined;
    expect(findingSchema?.required).not.toContain("reportPaths");
    expect(findingSchema?.properties).toHaveProperty("reportPaths");
    const diagnosisProperties = properties.diagnosis?.properties as
      | Record<string, unknown>
      | undefined;
    expect(diagnosisProperties?.oneLineSummary).toMatchObject({
      minLength: 1,
    });
  });

  it("uses the single repair attempt for truncated structured output", async () => {
    const valid = validGuidelinePayload({ enhanced: true });
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({
        text: '{"diagnosis":',
        candidates: [{ finishReason: "MAX_TOKENS" }],
      })
      .mockResolvedValueOnce({
        text: JSON.stringify(valid),
        candidates: [{ finishReason: "STOP" }],
      });

    await performGuidelineAnalysis(
      { models: { generateContent } } as never,
      "Patient-specific oncology record.",
      "Prostate Cancer",
      "Disease-specific guideline evidence.",
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      { audience: "caregiver", promptVersion: 2 },
    );

    expect(generateContent).toHaveBeenCalledTimes(2);
    const repairRequest = generateContent.mock.calls[1]?.[0] as {
      contents?: Array<{ parts?: Array<{ text?: string }> }>;
    };
    expect(repairRequest.contents?.[0]?.parts?.[0]?.text).toContain(
      "output_truncated",
    );
  });

  it("reports nested response paths to the repair attempt", async () => {
    const valid = validGuidelinePayload({ enhanced: true });
    const invalid = {
      ...valid,
      diagnosis: { ...valid.diagnosis, oneLineSummary: " " },
    };
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({ text: JSON.stringify(invalid) })
      .mockResolvedValueOnce({ text: JSON.stringify(valid) });

    await performGuidelineAnalysis(
      { models: { generateContent } } as never,
      "Patient-specific oncology record.",
      "Prostate Cancer",
      "Disease-specific guideline evidence.",
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      { audience: "caregiver", promptVersion: 2 },
    );

    const repairRequest = generateContent.mock.calls[1]?.[0] as {
      contents?: Array<{ parts?: Array<{ text?: string }> }>;
    };
    expect(repairRequest.contents?.[0]?.parts?.[0]?.text).toContain(
      "$.diagnosis.oneLineSummary",
    );
  });

  it("requires both patient and guideline evidence for assessed findings", async () => {
    const valid = validGuidelinePayload({ enhanced: true });
    const invalid = structuredClone(valid) as GuidelineAnalysisPayload;
    const firstFinding = invalid.evidenceAssessment?.findings[0];
    if (!firstFinding) throw new Error("Enhanced fixture is missing a finding");
    firstFinding.evidenceRefs = ["patient:1"];
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({ text: JSON.stringify(invalid) })
      .mockResolvedValueOnce({ text: JSON.stringify(valid) });

    await performGuidelineAnalysis(
      { models: { generateContent } } as never,
      "Patient-specific oncology record.",
      "Prostate Cancer",
      "Disease-specific guideline evidence.",
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      { audience: "caregiver", promptVersion: 2 },
    );

    const repairRequest = generateContent.mock.calls[1]?.[0] as {
      contents?: Array<{ parts?: Array<{ text?: string }> }>;
    };
    expect(repairRequest.contents?.[0]?.parts?.[0]?.text).toContain(
      "both_evidence_references_required",
    );
  });

  it("retains clinical array rows when every row has an evidence link", async () => {
    const valid = validGuidelinePayload({ enhanced: true });
    const response = structuredClone(valid) as GuidelineAnalysisPayload;
    response.diagnosis.molecularProfile.push({
      biomarker: "BRCA2",
      result: "Pathogenic variant",
      significance: "May affect treatment discussions.",
      markerType: "predictive",
    });
    const firstFinding = response.evidenceAssessment?.findings[0];
    if (!firstFinding) throw new Error("Enhanced fixture is missing a finding");
    firstFinding.reportPaths = [
      ...(firstFinding.reportPaths ?? []),
      "$.diagnosis.molecularProfile[0]",
    ];
    const generateContent = vi.fn(async () => ({
      text: JSON.stringify(response),
    }));

    const result = await performGuidelineAnalysis(
      { models: { generateContent } } as never,
      "Patient-specific oncology record.",
      "Prostate Cancer",
      "Disease-specific guideline evidence.",
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      { audience: "caregiver", promptVersion: 2 },
    );

    expect(result.diagnosis.molecularProfile).toHaveLength(1);
    expect(generateContent).toHaveBeenCalledTimes(1);
    const request = (generateContent.mock.calls as unknown[][])[0]?.[0] as {
      config?: Record<string, unknown>;
    };
    expect(request.config).not.toHaveProperty("tools");
  });

  it("drops unlinked clinical array rows instead of failing the report", async () => {
    const response = validGuidelinePayload({
      enhanced: true,
    }) as GuidelineAnalysisPayload;
    response.diagnosis.molecularProfile.push({
      biomarker: "Unsupported marker",
      result: "Unverified",
      significance: "Generic filler without a linked finding.",
      markerType: "predictive",
    });
    const firstFinding = response.evidenceAssessment?.findings[0];
    if (!firstFinding) throw new Error("Enhanced fixture is missing a finding");
    firstFinding.reportPaths = firstFinding.reportPaths?.filter(
      (path) => !path.startsWith("$.questionsForDoctor"),
    );
    const generateContent = vi.fn(async () => ({
      text: JSON.stringify(response),
    }));

    const result = await performGuidelineAnalysis(
      { models: { generateContent } } as never,
      "Patient-specific oncology record.",
      "Prostate Cancer",
      "Disease-specific guideline evidence.",
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      { audience: "caregiver", promptVersion: 2 },
    );

    expect(result.diagnosis.molecularProfile).toEqual([]);
    expect(result.questionsForDoctor).toEqual([]);
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("retains and remaps a linked row after removing an unlinked sibling", async () => {
    const response = validGuidelinePayload({
      enhanced: true,
    }) as GuidelineAnalysisPayload;
    response.diagnosis.molecularProfile.push(
      {
        biomarker: "Unsupported marker",
        result: "Unverified",
        significance: "Generic filler without a linked finding.",
        markerType: "predictive",
      },
      {
        biomarker: "BRCA2",
        result: "Pathogenic variant",
        significance: "May affect treatment discussions.",
        markerType: "predictive",
      },
    );
    const firstFinding = response.evidenceAssessment?.findings[0];
    if (!firstFinding) throw new Error("Enhanced fixture is missing a finding");
    firstFinding.reportPaths = [
      ...(firstFinding.reportPaths ?? []),
      "$.diagnosis.molecularProfile[1]",
    ];
    const generateContent = vi.fn(async () => ({
      text: JSON.stringify(response),
    }));

    const result = await performGuidelineAnalysis(
      { models: { generateContent } } as never,
      "Patient-specific oncology record.",
      "Prostate Cancer",
      "Disease-specific guideline evidence.",
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      { audience: "caregiver", promptVersion: 2 },
    );

    expect(result.diagnosis.molecularProfile).toEqual([
      expect.objectContaining({ biomarker: "BRCA2" }),
    ]);
    expect(result.evidenceAssessment?.findings[0]?.reportPaths).toContain(
      "$.diagnosis.molecularProfile[0]",
    );
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("drops unknown report paths without rejecting a grounded report", async () => {
    const response = validGuidelinePayload({
      enhanced: true,
    }) as GuidelineAnalysisPayload;
    const firstFinding = response.evidenceAssessment?.findings[0];
    if (!firstFinding) throw new Error("Enhanced fixture is missing a finding");
    firstFinding.reportPaths = [
      ...(firstFinding.reportPaths ?? []),
      "$.diagnosis.unsupportedClaim",
    ];
    const generateContent = vi.fn(async () => ({
      text: JSON.stringify(response),
    }));

    const result = await performGuidelineAnalysis(
      { models: { generateContent } } as never,
      "Patient-specific oncology record.",
      "Prostate Cancer",
      "Disease-specific guideline evidence.",
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      { audience: "caregiver", promptVersion: 2 },
    );

    expect(result.evidenceAssessment?.findings[0]?.reportPaths).not.toContain(
      "$.diagnosis.unsupportedClaim",
    );
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("reports conditional compliance-score failures at the field path", async () => {
    const valid = validGuidelinePayload({ enhanced: true });
    const invalid = { ...valid, complianceScore: null };
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({ text: JSON.stringify(invalid) })
      .mockResolvedValueOnce({ text: JSON.stringify(valid) });

    await performGuidelineAnalysis(
      { models: { generateContent } } as never,
      "Patient-specific oncology record.",
      "Prostate Cancer",
      "Disease-specific guideline evidence.",
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      { audience: "caregiver", promptVersion: 2 },
    );

    const repairRequest = generateContent.mock.calls[1]?.[0] as {
      contents?: Array<{ parts?: Array<{ text?: string }> }>;
    };
    expect(repairRequest.contents?.[0]?.parts?.[0]?.text).toContain(
      "$.complianceScore",
    );
    expect(repairRequest.contents?.[0]?.parts?.[0]?.text).toContain(
      "finite_score_required",
    );
  });

  it("accepts a finite decimal compliance score", async () => {
    const valid = {
      ...validGuidelinePayload({ enhanced: true }),
      complianceScore: 72.5,
    };
    const generateContent = vi.fn(async () => ({
      text: JSON.stringify(valid),
    }));

    const result = await performGuidelineAnalysis(
      { models: { generateContent } } as never,
      "Patient-specific oncology record.",
      "Prostate Cancer",
      "Disease-specific guideline evidence.",
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      { audience: "caregiver", promptVersion: 2 },
    );

    expect(result.complianceScore).toBe(72.5);
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("feeds evidence issue paths into the single v2 repair attempt", async () => {
    const valid = validGuidelinePayload({ enhanced: true });
    const invalid = {
      ...valid,
      evidenceAssessment: {
        findings: [],
        scoreRationale: {
          explanation: "A rationale was returned without source links.",
          evidenceRefs: [],
          guidelineSections: [],
        },
      },
    };
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({ text: JSON.stringify(invalid) })
      .mockResolvedValueOnce({ text: JSON.stringify(valid) });

    await performGuidelineAnalysis(
      { models: { generateContent } } as never,
      "Patient-specific oncology record.",
      "Prostate Cancer",
      "Disease-specific guideline evidence.",
      { warn: vi.fn(), info: vi.fn() } as never,
      "en",
      { audience: "caregiver", promptVersion: 2 },
    );

    expect(generateContent).toHaveBeenCalledTimes(2);
    const repairRequest = generateContent.mock.calls[1]?.[0] as {
      contents?: Array<{ parts?: Array<{ text?: string }> }>;
    };
    expect(repairRequest.contents?.[0]?.parts?.[0]?.text).toContain(
      "$.evidenceAssessment.scoreRationale.evidenceRefs",
    );
  });
});
