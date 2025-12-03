import { GoogleGenAI } from "@google/genai";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import type { RouteContext } from "@workers/shared/router";
import { and, desc, eq } from "drizzle-orm";
import {
  guidelineAnalysisRuns,
  patientContextSnapshots,
} from "~/lib/database/schema";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";
import { getLanguageName } from "~/lib/i18n/language-names";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";

import nccnGuidelines from "../../config/nccn.json";

export type GuidelineWorkerEnv = Env;

export type GuidelineRouteContext = RouteContext<GuidelineWorkerEnv>;

export type SnapshotRecord = typeof patientContextSnapshots.$inferSelect;

export type GuidelineAnalysisRow = typeof guidelineAnalysisRuns.$inferSelect;

// ============================================================================
// Comprehensive 360-Degree Patient Strategy Report Types
// ============================================================================

export type TNMStaging = {
  tumor: {
    description: string;
    visualImplication: string;
  };
  nodes: {
    description: string;
    prognosticImplication: string;
  };
  metastasis: {
    description: string;
  };
  clinicalStage: string;
  stageExplanation: string;
};

export type MolecularMarker = {
  biomarker: string;
  result: string;
  significance: string;
  markerType: "prognostic" | "predictive" | "both";
};

export type DataGap = {
  missingTest: string;
  rationale: string;
  urgency: "immediate" | "high" | "moderate";
};

export type ComprehensiveDiagnosisSection = {
  oneLineSummary: string;
  tnmStaging: TNMStaging | null;
  molecularProfile: MolecularMarker[];
  criticalDataGaps: DataGap[];
};

export type TreatmentPath = {
  pathName: string;
  protocol: string[];
  mechanism: string;
  evidenceLevel: string;
  nccnCategory: string;
  contraindicationWarnings: string[];
};

export type TimelinePhase = {
  phase: string;
  description: string;
  estimatedDuration: string;
  sequence: number;
};

export type ClinicalTrialMatch = {
  mutation: string;
  phase: string;
  keywords: string[];
};

export type TreatmentStrategySection = {
  decisionTree: TreatmentPath[];
  visualTimeline: TimelinePhase[];
  clinicalTrialKeywords: ClinicalTrialMatch[];
};

export type SideEffectProfile = {
  drug: string;
  acute: string[];
  cumulative: string[];
  longTerm: string[];
};

export type PrehabAction = {
  action: string;
  rationale: string;
  timing: string;
};

export type ToxicitySection = {
  sideEffectMatrix: SideEffectProfile[];
  prehabilitationPlan: PrehabAction[];
};

export type SupplementInteraction = {
  supplement: string;
  interaction: string;
  recommendation: string;
};

export type HolisticSection = {
  nutritionalStrategy: {
    dietaryApproach: string;
    specificRecommendations: string[];
    supplementInteractions: SupplementInteraction[];
  };
  psychosocial: {
    heritableRiskAnalysis: string;
    familialPattern:
      | "likely_familial"
      | "possibly_familial"
      | "likely_sporadic";
    caregiverGuidance: string;
  };
};

export type DoctorQuestion = {
  question: string;
  context: string;
  priority: "critical" | "important" | "helpful";
};

export type GuidelineAnalysisPayload = {
  // Part 1: Precision Diagnosis (The "Truth" Layer)
  diagnosis: ComprehensiveDiagnosisSection;

  // Part 2: Evidence-Based Treatment Strategy
  treatmentStrategy: TreatmentStrategySection;

  // Part 3: Comprehensive Toxicity & Safety Management
  toxicityManagement: ToxicitySection;

  // Part 4: Holistic & Lifestyle Integration
  holisticCare: HolisticSection;

  // Part 5: The "Doctor Discussion Guide"
  questionsForDoctor: DoctorQuestion[];

  // Overall metadata
  overallAssessment:
    | "compliant"
    | "partially_compliant"
    | "needs_optimization"
    | "critical_gaps";
  complianceScore: number;
  executiveSummary: string;
};

export const MODEL_NAME = "gemini-3-pro-preview";
export const MAX_GUIDELINE_CONTENT_CHARS = 20_000;

export function createGeminiClient(context: GuidelineRouteContext) {
  const apiKey = (context.env as Env & { GEMINI_API_KEY?: string })
    .GEMINI_API_KEY;
  if (!apiKey) {
    throw new HttpError(500, "GEMINI_API_KEY is not configured", {
      code: "gemini_key_missing",
    });
  }
  return new GoogleGenAI({ apiKey });
}

export function resolveGuidelineContent(guidelineId: string): string | null {
  const entry = (nccnGuidelines as Record<string, unknown>)[guidelineId];
  if (!entry) {
    return null;
  }
  if (typeof entry === "string") {
    return entry.slice(0, MAX_GUIDELINE_CONTENT_CHARS);
  }
  try {
    const serialised = JSON.stringify(entry);
    return serialised.slice(0, MAX_GUIDELINE_CONTENT_CHARS);
  } catch {
    return null;
  }
}

export async function loadLatestSnapshot(
  context: GuidelineRouteContext,
  patientId: string,
): Promise<SnapshotRecord | null> {
  const db = getWorkerDb(context.env);
  // Use ensureLatestSnapshot to get/create the most up-to-date snapshot
  return ensureLatestSnapshot(db, patientId);
}

export async function loadSnapshotByHash(
  context: GuidelineRouteContext,
  patientId: string,
  contextHash: string,
): Promise<SnapshotRecord | null> {
  const db = getWorkerDb(context.env);
  // First try to find existing snapshot with this hash
  const records = await db
    .select()
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, patientId),
        eq(patientContextSnapshots.inputHash, contextHash),
      ),
    )
    .limit(1);

  if (records[0]) {
    return records[0];
  }

  return null;
}

export async function loadAnalysisRun(
  context: GuidelineRouteContext,
  patientId: string,
  guidelineId: string,
  contextHash?: string,
): Promise<GuidelineAnalysisRow | null> {
  const db = getWorkerDb(context.env);
  const whereClause = contextHash
    ? and(
        eq(guidelineAnalysisRuns.patientId, patientId),
        eq(guidelineAnalysisRuns.guidelineId, guidelineId),
        eq(guidelineAnalysisRuns.contextHash, contextHash),
      )
    : and(
        eq(guidelineAnalysisRuns.patientId, patientId),
        eq(guidelineAnalysisRuns.guidelineId, guidelineId),
      );
  const records = await db
    .select()
    .from(guidelineAnalysisRuns)
    .where(whereClause)
    .orderBy(desc(guidelineAnalysisRuns.generatedAt))
    .limit(1);
  return records[0] ?? null;
}

export async function performGuidelineAnalysis(
  client: GoogleGenAI,
  patientSummary: string,
  guidelineId: string,
  guidelineContent: string,
  logger: ReturnType<GuidelineRouteContext["logger"]["child"]>,
  language?: string,
): Promise<GuidelineAnalysisPayload> {
  const languageInstruction =
    language && language !== "en"
      ? `\n# LANGUAGE REQUIREMENT\nProvide ALL text content in ${getLanguageName(language)}. Keep medical terminology (biomarker names, drug names, diagnoses, clinical terms, NCCN categories) in English for clinical accuracy and safety.\n`
      : "";

  const prompt = `${languageInstruction}# ROLE DEFINITION
You are a **Senior Precision Medicine Consultant** and **Patient Educator**. You have access to the world's leading oncology databases (NCCN, ASCO, ESMO) and are an expert in interpreting complex medical, pathological, and genomic data.

# INPUT DATA
Patient Medical Records:
${patientSummary}

Reference Guideline: ${guidelineId}
${guidelineContent}

# OBJECTIVE
Create a "360-Degree Patient Strategy Report." This report must bridge the gap between raw medical data and actionable life-saving strategy.
**Crucial Goal**: Your output must be understandable to a patient without medical training while retaining clinical precision. Explain complex terms, avoid unnecessary jargon, and focus on *implications* rather than just data.

# CRITICAL REASONING PROCESS
Before generating the output, perform the following logic checks:
1. **Data Integrity Check:** Are the dates chronological? Is the pathology report preliminary or final?
2. **Comorbidity Cross-Check:** Does the patient have history (e.g., cardiac issues, neuropathy, diabetes) that contraindicates specific NCCN-recommended drugs (e.g., Anthracyclines, Taxanes, Steroids)?
3. **Guideline Versioning:** Ensure the analysis aligns with the specific version of the NCCN guideline provided.
4. **Gap Identification:** Explicitly identify what data is missing to make a decision (e.g., "PD-L1 status unknown").

# OUTPUT FORMAT & STRUCTURE

**IMPORTANT**: All text fields (executiveSummary, description, explanation, significance, rationale, etc.) should use **markdown formatting** where appropriate. Use **bold** for emphasis, lists for multiple items, and clear paragraph breaks. Do NOT use triple backticks or code blocks - just inline markdown.

Return a comprehensive JSON object with the following structure:

{
  "diagnosis": {
    "oneLineSummary": "Patient-friendly summary using markdown formatting of exactly what the patient has (avoid dense jargon)",
    "tnmStaging": {
      "tumor": {
        "description": "Size, depth, and invasion details",
        "visualImplication": "Explain what this means physically (e.g., 'The tumor is about the size of a lime...')"
      },
      "nodes": {
        "description": "Number and location of affected lymph nodes",
        "prognosticImplication": "Explain what this means for the outlook in simple terms"
      },
      "metastasis": {
        "description": "Location and burden of metastases, or 'No metastasis detected'"
      },
      "clinicalStage": "e.g., Stage IIIA",
      "stageExplanation": "Simple explanation of what this stage means for treatment planning"
    },
    "molecularProfile": [
      {
        "biomarker": "e.g., HER2",
        "result": "e.g., Positive",
        "significance": "Clinical meaning explained simply (e.g., 'This means the tumor grows faster but responds to specific drugs')",
        "markerType": "prognostic|predictive|both"
      }
    ],
    "criticalDataGaps": [
      {
        "missingTest": "Test name",
        "rationale": "Why this test is needed per NCCN guidelines",
        "urgency": "immediate|high|moderate"
      }
    ]
  },

  "treatmentStrategy": {
    "decisionTree": [
      {
        "pathName": "Path A",
        "protocol": ["Drug names or procedures"],
        "mechanism": "How this approach works (in simple terms, e.g., 'Stops cancer cells from dividing')",
        "evidenceLevel": "Is this NCCN Category 1, 2A, or 2B?",
        "nccnCategory": "1|2A|2B|3",
        "contraindicationWarnings": ["Patient-specific warnings based on comorbidities"]
      }
    ],
    "visualTimeline": [
      {
        "phase": "e.g., Neoadjuvant Chemotherapy",
        "description": "What happens in this phase and what to expect",
        "estimatedDuration": "e.g., 3-4 months",
        "sequence": 1
      }
    ],
    "clinicalTrialKeywords": [
      {
        "mutation": "e.g., KRAS G12C",
        "phase": "Phase I/II/III",
        "keywords": ["Keywords for trial search"]
      }
    ]
  },

  "toxicityManagement": {
    "sideEffectMatrix": [
      {
        "drug": "Drug name",
        "acute": ["Immediate side effects to watch for"],
        "cumulative": ["Side effects that might build up over time"],
        "longTerm": ["Late-onset or permanent effects"]
      }
    ],
    "prehabilitationPlan": [
      {
        "action": "What to do before treatment starts",
        "rationale": "Why this minimizes risk",
        "timing": "When to do this"
      }
    ]
  },

  "holisticCare": {
    "nutritionalStrategy": {
      "dietaryApproach": "Tailored dietary strategy based on tumor location and treatment",
      "specificRecommendations": ["Actionable nutrition advice"],
      "supplementInteractions": [
        {
          "supplement": "Supplement name",
          "interaction": "How it interacts with proposed treatment",
          "recommendation": "avoid|use_with_caution|acceptable"
        }
      ]
    },
    "psychosocial": {
      "heritableRiskAnalysis": "Detailed analysis of whether this looks familial or sporadic",
      "familialPattern": "likely_familial|possibly_familial|likely_sporadic",
      "caregiverGuidance": "One specific, practical piece of advice for the person taking care of the patient"
    }
  },

  "questionsForDoctor": [
    {
      "question": "Specific, high-level technical question",
      "context": "Why this question matters for this patient (explained simply)",
      "priority": "critical|important|helpful"
    }
  ],

  "overallAssessment": "compliant|partially_compliant|needs_optimization|critical_gaps",
  "complianceScore": 0-100,
  "executiveSummary": "3-5 sentence summary using markdown formatting of the patient's situation and the key strategic recommendations. Write this directly to the patient in an encouraging but realistic tone."
}

# STRICT OUTPUT REQUIREMENTS
- The response must be a single valid JSON object encoded in UTF-8 with no leading/trailing prose, markdown fences, or comments.
- Every array described above must be present. Use an empty array \`[]\` only when the information is truly unavailable and explicitly mention the absence in the nearest narrative field so the care team understands the gap.
- Do not include placeholder strings such as "N/A", "TBD", or "Unknown". If data is missing, explain why (e.g., "PD-L1 status not reported in records") and provide an action to obtain it inside the relevant rationale fields.
- Provide **at least 5** entries in \`questionsForDoctor\`, prioritising critical care-impacting questions first.
- Provide **at least 3** entries in \`clinicalTrialKeywords\` and ensure each entry contains a minimum of 3 distinct keywords tailored to the patient's tumor biology.
- Ensure every string value is trimmed (no leading/trailing whitespace) and uses sentence case where appropriate.
- Enforce the allowed enumerations exactly as specified (e.g., \`markerType\` ∈ {"prognostic","predictive","both"}, \`urgency\` ∈ {"immediate","high","moderate"}). Do not invent new enum values.
- \`protocol\` arrays must contain 1-6 concrete steps (drug names, doses, or procedures). Do not return empty arrays for protocols.

# TONE & STYLE
- **Language:** Professional yet Accessible (6th-8th grade reading level for explanations, precision for medical terms)
- **Empathy Level:** High. Acknowledge the difficulty of the diagnosis but focus on *agency* and *plan*.
- **Specificity:** Map all recommendations to the specific drugs and protocols mentioned for THIS patient.

# CRITICAL REQUIREMENTS
1. If TNM staging is not available in the patient summary, set "tnmStaging" to null
2. Provide at least 3-5 questions for the doctor discussion guide
3. Every biomarker should be clearly marked as prognostic, predictive, or both
4. If multiple treatment paths exist per NCCN guidelines, present them as Path A, Path B, etc.
5. All contraindication warnings must be based on the patient's specific medical history
6. Provide at least two distinct treatment paths (\`decisionTree\`) whenever the guideline lists multiple standard options; if only one path exists, explicitly explain why alternatives are contraindicated or unavailable.
7. Before responding, verify that the JSON is parsable and adheres to the schema above. If any validation step fails, correct it before finalizing the output.
8. Reconfirm that every question/action/gap references patient-specific evidence rather than generic guidance.

Return ONLY the JSON object, no additional text.`;

  const response = await client.models.generateContent({
    model: MODEL_NAME,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      temperature: 0.2,
      maxOutputTokens: 128000,
      responseMimeType: "application/json",
    },
  });

  const raw = getResponseText(response);
  const parsed = parseGeminiJson<GuidelineAnalysisPayload>(raw);

  if (!parsed || !parsed.diagnosis || !parsed.executiveSummary) {
    logger.warn("Guideline analysis returned empty/invalid JSON", {
      reason: "parse_failure",
      summaryLength: patientSummary.length,
      rawResponse: raw ?? null,
      promptFeedback: response.promptFeedback ?? null,
    });

    // Return minimal fallback structure
    return {
      diagnosis: {
        oneLineSummary:
          "Unable to generate diagnosis summary with available data.",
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
          dietaryApproach: "",
          specificRecommendations: [],
          supplementInteractions: [],
        },
        psychosocial: {
          heritableRiskAnalysis: "",
          familialPattern: "likely_sporadic",
          caregiverGuidance: "",
        },
      },
      questionsForDoctor: [],
      overallAssessment: "critical_gaps",
      complianceScore: 0,
      executiveSummary:
        "Unable to provide a comprehensive guideline analysis with the available information. Please ensure patient records include diagnosis, staging, and treatment history.",
    };
  }

  // Validate and normalize the parsed response
  return {
    diagnosis: {
      oneLineSummary: parsed.diagnosis.oneLineSummary ?? "",
      tnmStaging: parsed.diagnosis.tnmStaging ?? null,
      molecularProfile: parsed.diagnosis.molecularProfile ?? [],
      criticalDataGaps: parsed.diagnosis.criticalDataGaps ?? [],
    },
    treatmentStrategy: {
      decisionTree: parsed.treatmentStrategy?.decisionTree ?? [],
      visualTimeline: parsed.treatmentStrategy?.visualTimeline ?? [],
      clinicalTrialKeywords:
        parsed.treatmentStrategy?.clinicalTrialKeywords ?? [],
    },
    toxicityManagement: {
      sideEffectMatrix: parsed.toxicityManagement?.sideEffectMatrix ?? [],
      prehabilitationPlan: parsed.toxicityManagement?.prehabilitationPlan ?? [],
    },
    holisticCare: {
      nutritionalStrategy: {
        dietaryApproach:
          parsed.holisticCare?.nutritionalStrategy?.dietaryApproach ?? "",
        specificRecommendations:
          parsed.holisticCare?.nutritionalStrategy?.specificRecommendations ??
          [],
        supplementInteractions:
          parsed.holisticCare?.nutritionalStrategy?.supplementInteractions ??
          [],
      },
      psychosocial: {
        heritableRiskAnalysis:
          parsed.holisticCare?.psychosocial?.heritableRiskAnalysis ?? "",
        familialPattern:
          parsed.holisticCare?.psychosocial?.familialPattern ??
          "likely_sporadic",
        caregiverGuidance:
          parsed.holisticCare?.psychosocial?.caregiverGuidance ?? "",
      },
    },
    questionsForDoctor: parsed.questionsForDoctor ?? [],
    overallAssessment: parsed.overallAssessment ?? "needs_optimization",
    complianceScore: Number.isFinite(parsed.complianceScore)
      ? parsed.complianceScore
      : 0,
    executiveSummary: parsed.executiveSummary ?? "",
  };
}

export async function upsertAnalysisRun(
  context: GuidelineRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    snapshot: SnapshotRecord;
    payload: GuidelineAnalysisPayload;
    latencyMs: number;
  },
  logger: ReturnType<GuidelineRouteContext["logger"]["child"]>,
): Promise<GuidelineAnalysisRow> {
  const db = getWorkerDb(context.env);
  const now = new Date();
  const record = {
    id: crypto.randomUUID(),
    patientId: input.patientId,
    guidelineId: input.guidelineId,
    snapshotId: input.snapshot.id,
    contextHash: input.snapshot.inputHash,
    summary: input.payload.executiveSummary ?? null,
    sections: JSON.stringify({
      overallAssessment: input.payload.overallAssessment,
      complianceScore: input.payload.complianceScore,
    }),
    analysis: JSON.stringify(input.payload),
    model: MODEL_NAME,
    status: "completed" as const,
    currentStage: "completed" as const,
    latencyMs: input.latencyMs,
    metadata: JSON.stringify({
      documentCount: input.snapshot.documentCount,
    }),
    generatedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  await db
    .insert(guidelineAnalysisRuns)
    .values(record)
    .onConflictDoUpdate({
      target: [
        guidelineAnalysisRuns.patientId,
        guidelineAnalysisRuns.guidelineId,
        guidelineAnalysisRuns.contextHash,
      ],
      set: {
        summary: record.summary,
        sections: record.sections,
        analysis: record.analysis,
        model: record.model,
        status: record.status,
        currentStage: record.currentStage,
        latencyMs: record.latencyMs,
        metadata: record.metadata,
        generatedAt: record.generatedAt,
        updatedAt: record.updatedAt,
        snapshotId: record.snapshotId,
      },
    });

  logger.info("Guideline analysis stored", { latencyMs: input.latencyMs });

  const stored = await loadAnalysisRun(
    context,
    input.patientId,
    input.guidelineId,
    input.snapshot.inputHash,
  );
  if (!stored) {
    throw new Error("Failed to load guideline analysis after upsert");
  }
  return stored;
}

export async function runFreshAnalysis(
  context: GuidelineRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    snapshot: SnapshotRecord;
    guidelineContent: string;
    language?: string;
  },
): Promise<GuidelineAnalysisRow> {
  const db = getWorkerDb(context.env);

  const pendingId = crypto.randomUUID();
  const now = new Date();
  await db
    .insert(guidelineAnalysisRuns)
    .values({
      id: pendingId,
      patientId: input.patientId,
      guidelineId: input.guidelineId,
      snapshotId: input.snapshot.id,
      contextHash: input.snapshot.inputHash,
      summary: null,
      sections: null,
      analysis: "{}",
      model: MODEL_NAME,
      status: "pending" as const,
      currentStage: "initializing" as const,
      latencyMs: 0,
      metadata: null,
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();

  await db
    .update(guidelineAnalysisRuns)
    .set({
      currentStage: "loading_context" as const,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(guidelineAnalysisRuns.patientId, input.patientId),
        eq(guidelineAnalysisRuns.guidelineId, input.guidelineId),
        eq(guidelineAnalysisRuns.contextHash, input.snapshot.inputHash),
      ),
    );

  await db
    .update(guidelineAnalysisRuns)
    .set({
      currentStage: "analyzing_compliance" as const,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(guidelineAnalysisRuns.patientId, input.patientId),
        eq(guidelineAnalysisRuns.guidelineId, input.guidelineId),
        eq(guidelineAnalysisRuns.contextHash, input.snapshot.inputHash),
      ),
    );

  const client = createGeminiClient(context);
  const startedAt = Date.now();
  const payload = await performGuidelineAnalysis(
    client,
    input.snapshot.summary,
    input.guidelineId,
    input.guidelineContent,
    context.logger,
    input.language,
  );
  const latencyMs = Date.now() - startedAt;
  return upsertAnalysisRun(
    context,
    {
      patientId: input.patientId,
      guidelineId: input.guidelineId,
      snapshot: input.snapshot,
      payload,
      latencyMs,
    },
    context.logger,
  );
}

function _normaliseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) =>
      typeof entry === "string" ? entry.trim() : entry?.toString().trim(),
    )
    .filter((entry): entry is string => Boolean(entry && entry.length > 0));
}
