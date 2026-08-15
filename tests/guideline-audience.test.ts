import { readFileSync } from "node:fs";
import { join } from "node:path";
import { performGuidelineAnalysis } from "@workers/guideline/shared";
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
        familialPattern: "likely_sporadic",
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
                guidelineSections: ["Disease scope"],
                scoreRationale: "Both supplied sources support the finding.",
              },
            ],
            scoreRationale: {
              explanation: "The score uses only supplied evidence.",
              evidenceRefs: ["patient:1", "guideline:1"],
              guidelineSections: ["Disease scope"],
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
