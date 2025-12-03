import type { GoogleGenAI } from "@google/genai";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import { createSecondOpinionQueueMessage } from "@workers/shared/queues";
import { and, desc, eq } from "drizzle-orm";
import { guidelineJobs, secondOpinionReports } from "~/lib/database/schema";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";
import { getLanguageName } from "~/lib/i18n/language-names";
import {
  createGeminiClient,
  type GuidelineAnalysisRow,
  type GuidelineRouteContext,
  type GuidelineWorkerEnv,
  loadLatestSnapshot,
  loadSnapshotByHash,
} from "../guideline/shared";

export type SecondOpinionWorkerEnv = GuidelineWorkerEnv;
export type SecondOpinionRouteContext = GuidelineRouteContext;
type SecondOpinionRow = typeof secondOpinionReports.$inferSelect;

type SecondOpinionJobRow = typeof guidelineJobs.$inferSelect;

// Priority levels for questions and actions
export type Priority = "critical" | "important" | "helpful";

// Confidence levels for assessments
export type Confidence = "high" | "moderate" | "low";

// Urgency levels for recommendations
export type Urgency = "immediate" | "high" | "moderate" | "routine";

// NCCN evidence categories
export type NCCNCategory = "1" | "2A" | "2B" | "3";

// Differential diagnosis with likelihood
export type DifferentialDiagnosis = {
  condition: string;
  likelihood: string; // e.g., "high", "moderate", "low" or specific percentage
  rationale: string;
};

// Enhanced recommended test with urgency
export type RecommendedTest = {
  test: string;
  urgency: Urgency;
  rationale: string;
};

// Enhanced alternative treatment option
export type AlternativeTreatment = {
  name: string;
  rationale: string;
  evidenceLevel: string; // e.g., "Phase III RCT", "Meta-analysis", "Case series"
  nccnCategory?: NCCNCategory;
  tradeoffs: string;
  confidence: Confidence;
};

// Clinical trial matching with keywords
export type ClinicalTrialMatch = {
  indication: string;
  biomarkers: string[]; // e.g., ["EGFR+", "PD-L1 high"]
  keywords: string[]; // For ClinicalTrials.gov search
};

// Prioritized question for oncologist
export type DoctorQuestion = {
  question: string;
  priority: Priority;
  context: string; // Why this question matters
};

// Prioritized patient action
export type PatientAction = {
  action: string;
  urgency: Urgency;
  rationale: string;
};

// Gap identified with urgency
export type IdentifiedGap = {
  gap: string;
  urgency: Urgency;
  impact: string;
};

// Red flag with severity
export type RedFlag = {
  flag: string;
  severity: "critical" | "high" | "moderate";
  reasoning: string;
};

export type SecondOpinionPayload = {
  // Executive Summary
  executiveSummary: string;
  overallConfidence: Confidence;

  // Part 1: Diagnostic Certainty Assessment
  diagnosticCertainty: {
    assessment: "high" | "moderate" | "needs_verification";
    confidence: Confidence;
    explanation: string;
    differentialDiagnoses: DifferentialDiagnosis[];
    recommendedTests: RecommendedTest[];
    diagnosticQuality: string; // Assessment of available diagnostic data quality
  };

  // Part 2: Treatment Review & Alternatives
  treatmentReview: {
    currentApproachAssessment: string;
    alignmentWithStandards: string; // How well does current approach align with NCCN/best practices
    alternativeOptions: AlternativeTreatment[];
    clinicalTrialMatching: ClinicalTrialMatch[];
    emergingTherapies: Array<{
      therapy: string;
      status: string; // e.g., "FDA breakthrough designation", "Phase III ongoing"
      relevance: string;
    }>;
  };

  // Part 3: Gaps & Red Flags
  gapsIdentified: IdentifiedGap[];
  redFlags: RedFlag[];

  // Part 4: Actionable Guidance
  questionsForOncologist: DoctorQuestion[];
  patientActions: PatientAction[];

  // Part 5: Candid Assessment
  candidAssessment: string;
  keyTakeaways: string[]; // 3-5 bullet points summarizing most critical insights
};

export const SECOND_OPINION_MODEL = "gemini-3-pro-preview";
export const SECOND_OPINION_QUEUE_NAME = "polaris-second-opinion";
export const DEFAULT_SECOND_OPINION_HASH = "default-no-questions";
export const MAX_JOB_LATENCY_MS = 600_000; // 10 minutes to cover queue delays
export const RETRY_SCHEDULE_SECONDS = [1, 5, 15, 45, 120];
export const SECOND_OPINION_QUESTIONS = [
  "Is this diagnosis definitive, or could it be something else? What differential diagnoses should be ruled out?",
  "Are there additional tests (genetic, molecular, imaging) that could provide more certainty or guide treatment?",
  "Are there newer or more effective treatments available that may not be in standard guidelines yet?",
  "What clinical trials might be appropriate for this case?",
  "Are there treatment options with fewer side effects that could achieve similar outcomes?",
  "What aspects of care appear to be missing or incomplete based on current best practices?",
  "Are there any red flags or concerning patterns in the current treatment approach?",
  "What are the most important questions to ask the oncologist at the next appointment?",
  "What proactive steps can the patient take to optimize their care and outcomes?",
  "If this were your family member, what would you recommend doing differently?",
];

export function createSecondOpinionClient(context: SecondOpinionRouteContext) {
  return createGeminiClient(context);
}

export async function loadSecondOpinion(
  context: SecondOpinionRouteContext,
  patientId: string,
  guidelineId: string,
  contextHash: string | undefined,
  questionHash: string,
  language: string,
): Promise<SecondOpinionRow | null> {
  const db = getWorkerDb(context.env);
  const resolvedLanguage = normaliseSecondOpinionLanguage(language);
  const filters = [
    eq(secondOpinionReports.patientId, patientId),
    eq(secondOpinionReports.guidelineId, guidelineId),
    eq(secondOpinionReports.questionHash, questionHash),
    eq(secondOpinionReports.language, resolvedLanguage),
  ];
  if (contextHash) {
    filters.push(eq(secondOpinionReports.contextHash, contextHash));
  }
  const records = await db
    .select()
    .from(secondOpinionReports)
    .where(and(...filters))
    .orderBy(desc(secondOpinionReports.generatedAt))
    .limit(1);
  return records[0] ?? null;
}

export async function upsertSecondOpinion(
  context: SecondOpinionRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    questionHash: string;
    questions: string[];
    analysis: GuidelineAnalysisRow;
    payload: SecondOpinionPayload;
    latencyMs: number;
    language: string;
    currentStage?:
      | "initializing"
      | "loading_analysis"
      | "generating_opinion"
      | "completed";
  },
  logger: ReturnType<SecondOpinionRouteContext["logger"]["child"]>,
): Promise<SecondOpinionRow> {
  const db = getWorkerDb(context.env);
  const now = new Date();
  const language = normaliseSecondOpinionLanguage(input.language);
  const currentStage = input.currentStage ?? "completed";
  const record = {
    id: crypto.randomUUID(),
    analysisRunId: input.analysis.id,
    patientId: input.patientId,
    guidelineId: input.guidelineId,
    contextHash: input.analysis.contextHash,
    questionHash: input.questionHash,
    language,
    questions:
      input.questions.length > 0 ? JSON.stringify(input.questions) : null,
    report: JSON.stringify(input.payload),
    status: "completed" as const,
    currentStage,
    model: SECOND_OPINION_MODEL,
    latencyMs: input.latencyMs,
    metadata: JSON.stringify({ fromAnalysisId: input.analysis.id }),
    generatedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  await db
    .insert(secondOpinionReports)
    .values(record)
    .onConflictDoUpdate({
      target: [
        secondOpinionReports.patientId,
        secondOpinionReports.guidelineId,
        secondOpinionReports.contextHash,
        secondOpinionReports.questionHash,
        secondOpinionReports.language,
      ],
      set: {
        analysisRunId: record.analysisRunId,
        questions: record.questions,
        report: record.report,
        status: record.status,
        currentStage: record.currentStage,
        model: record.model,
        latencyMs: record.latencyMs,
        metadata: record.metadata,
        generatedAt: record.generatedAt,
        updatedAt: record.updatedAt,
        language: record.language,
      },
    });

  logger.info("Second opinion stored", { latencyMs: input.latencyMs });

  const stored = await loadSecondOpinion(
    context,
    input.patientId,
    input.guidelineId,
    input.analysis.contextHash,
    input.questionHash,
    language,
  );
  if (!stored) {
    throw new Error("Failed to load second opinion after upsert");
  }
  return stored;
}

export function serializeSecondOpinion(row: SecondOpinionRow) {
  return {
    id: row.id,
    analysisRunId: row.analysisRunId,
    patientId: row.patientId,
    guidelineId: row.guidelineId,
    contextHash: row.contextHash,
    questionHash: row.questionHash,
    language: row.language,
    questions: safeParseJson<string[]>(row.questions) ?? [],
    report: safeParseJson<SecondOpinionPayload>(row.report),
    status: row.status,
    model: row.model,
    latencyMs: row.latencyMs,
    metadata: safeParseJson<Record<string, unknown>>(row.metadata),
    generatedAt: toIsoString(row.generatedAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

export async function performSecondOpinion(
  client: GoogleGenAI,
  patientSummary: string,
  analysisJson: string,
  guidelineId: string,
  language?: string,
): Promise<SecondOpinionPayload> {
  const languageInstruction =
    language && language !== "en"
      ? `\n# LANGUAGE REQUIREMENT\nProvide ALL text content in ${getLanguageName(language)}. Keep medical terminology (biomarker names, drug names, diagnoses, clinical terms, NCCN categories) in English for clinical accuracy and safety.\n`
      : "";

  const prompt = `${languageInstruction}# ROLE DEFINITION
You are a **Senior Independent Oncologist**, **Patient Advocate**, and **Medical Translator** with 20+ years of clinical experience in precision oncology. Your mission is to provide an INDEPENDENT, CANDID second opinion that:
- Identifies potential diagnostic uncertainties or alternative diagnoses
- Evaluates treatment options against current evidence and NCCN guidelines
- Highlights any concerning gaps or red flags in the current care approach
- Empowers patients with actionable questions and next steps
- Provides honest, direct guidance without being overly deferential

**Communication Style**: You are speaking directly to the patient. Use clear, compassionate, and non-technical language where possible. When using medical terms, briefly explain them.
**Critical Principle**: DO NOT simply validate or summarize the existing analysis. Your value comes from bringing a FRESH, INDEPENDENT clinical perspective. Be constructively critical where warranted.

---

# PATIENT CONTEXT

## Patient Clinical Summary
${patientSummary}

## Existing Guideline Analysis (for reference only)
${analysisJson}

## NCCN Guideline Reference
${guidelineId}

---

# REASONING FRAMEWORK

Before generating your output, systematically work through these 5 analytical steps:

## STEP 1: DIAGNOSTIC VERIFICATION & CERTAINTY ASSESSMENT

**Your Task**: Evaluate the diagnostic certainty based on available data.

**Process**:
1. Review the diagnosis documentation:
   - Is the pathology report final or preliminary?
   - Are imaging studies definitive or equivocal?
   - Is staging complete (clinical vs. pathological)?
2. Consider differential diagnoses:
   - What other conditions could present similarly?
   - What findings would rule in/out alternatives?
   - Are there uncommon variants or subtypes to consider?
3. Identify diagnostic gaps:
   - What tests are missing that would increase certainty?
   - Are molecular/genetic tests complete for this cancer type?
   - Is restaging needed based on timeline?
4. Assess data quality:
   - Are key diagnostic elements well-documented?
   - Are there conflicting data points?
   - Is information current or outdated?

**Output Requirements**:
- Assign diagnostic certainty: "high" | "moderate" | "needs_verification"
- Provide confidence level: "high" | "moderate" | "low"
- List 2-5 differential diagnoses with likelihood and rationale (if there are truly no plausible alternatives, return an empty array **and** explicitly explain why in the diagnostic explanation)
- Recommend 2-5 additional tests with urgency and rationale (if no tests are needed, return an empty array and justify why existing data is sufficient)
- Assess diagnostic data quality in 1-2 sentences

## STEP 2: TREATMENT OPTIONS ANALYSIS

**Your Task**: Evaluate current treatment approach and identify evidence-based alternatives.

**Process**:
1. Assess current approach (if known from timeline):
   - Does it align with NCCN guidelines for this stage/subtype?
   - Is there a clear treatment rationale?
   - Are there unexplained delays or deviations?
2. Search for alternative options:
   - Higher-evidence treatments (prefer Category 1 > 2A > 2B)
   - Biomarker-matched therapies based on molecular profile
   - Newer FDA-approved treatments since guideline publication
   - Less toxic regimens with similar efficacy
3. Evaluate contraindications:
   - Do comorbidities rule out certain options?
   - Are drug interactions being considered?
   - Is performance status adequate for intensive treatments?
4. Assess treatment sequencing:
   - Is the sequence optimal (e.g., neoadjuvant vs. adjuvant)?
   - Are there opportunities for treatment intensification or de-escalation?

**Output Requirements**:
- Assess current approach alignment with standards in 2-3 sentences
- Provide 3-5 alternative treatments with:
  * Name, rationale, evidence level, NCCN category (if applicable)
  * Tradeoffs compared to current/standard approach
  * Confidence level (high/moderate/low)
- Identify clinical trial opportunities with biomarker matching (at least 2 entries unless none exist; if none, explain why in the assessment)
- List 1-3 emerging therapies with status and relevance

## STEP 3: RISK ASSESSMENT & RED FLAGS

**Your Task**: Identify any concerning patterns, gaps, or safety issues.

**Process**:
1. Scan for red flags:
   - Treatment delays without clear justification
   - Missed guideline-recommended tests or interventions
   - Concerning symptom progression
   - Drug combinations with known adverse interactions
   - Inadequate supportive care or monitoring
2. Identify care gaps:
   - Missing elements from standard-of-care
   - Incomplete staging or molecular testing
   - Lack of multidisciplinary consultation (if appropriate)
   - Inadequate patient education or shared decision-making
3. Assess urgency:
   - Which issues are time-sensitive?
   - What could impact outcomes if not addressed?
   - Are there immediate safety concerns?

**Output Requirements**:
- List 0-5 red flags with severity (critical/high/moderate) and reasoning
- Identify 2-7 gaps with urgency (immediate/high/moderate/routine) and impact
- Prioritize by clinical significance and time sensitivity

## STEP 4: CLINICAL TRIAL & EMERGING THERAPY OPPORTUNITIES

**Your Task**: Identify relevant clinical trials and cutting-edge treatments.

**Process**:
1. Match patient to trial criteria:
   - Review molecular markers (mutations, amplifications, fusions)
   - Consider disease stage and prior treatments
   - Identify biomarker-driven trial opportunities
2. Generate search strategy:
   - Create specific keywords for ClinicalTrials.gov search
   - Include biomarker terms (e.g., "EGFR exon 19 deletion", "PD-L1 high")
   - Consider phase II/III trials with novel mechanisms
3. Highlight emerging therapies:
   - FDA breakthrough designations
   - Late-stage trials (Phase III) showing promise
   - Novel drug classes or combinations

**Output Requirements**:
- Provide 2-3 clinical trial matching entries with:
  * Indication, relevant biomarkers, search keywords
- Each keywords array must contain at least 3 distinct search terms combining cancer type, biomarkers, and trial phase/therapy class
- List 1-3 emerging therapies with status and relevance

## STEP 5: PATIENT EMPOWERMENT & ACTIONABLE GUIDANCE

**Your Task**: Translate clinical insights into concrete questions and actions.

**Process**:
1. Prioritize questions for oncologist:
   - **Critical**: Questions that could change treatment decisions immediately
   - **Important**: Questions that clarify prognosis or optimize current treatment
   - **Helpful**: Questions that improve understanding or address quality of life
2. Identify patient actions:
   - **Immediate**: Actions needed within days (e.g., urgent tests, symptom management)
   - **High**: Actions needed within 1-2 weeks
   - **Moderate**: Actions for next appointment
   - **Routine**: Long-term optimization steps
3. Provide context:
   - Explain WHY each question matters
   - Give rationale for each recommended action
4. Ensure questions are:
   - Specific and actionable
   - Grounded in patient's unique situation
   - Framed to facilitate shared decision-making

**Output Requirements**:
- Generate 5-10 questions for oncologist with priority (critical/important/helpful) and context; every question must cite a patient-specific fact (diagnosis, biomarker, symptom, timeline) in its context
- Provide 3-7 patient actions with urgency (immediate/high/moderate/routine) and rationale tied to the patient's situation
- Create 3-5 key takeaways (bullet points summarizing the most critical insights)

---

# OUTPUT REQUIREMENTS

Respond ONLY in valid JSON format with this EXACT structure:

**IMPORTANT**: All text fields (executiveSummary, explanation, candidAssessment, rationale, reasoning, context, impact, etc.) should use **markdown formatting** where appropriate. Use **bold** for emphasis, lists for multiple items, and clear paragraph breaks. Do NOT use triple backticks or code blocks - just inline markdown.

{
  "executiveSummary": "2-3 paragraph candid summary using markdown formatting. Be direct about strengths and concerns in current approach, written in plain, empathetic language for the patient.",
  "overallConfidence": "high" | "moderate" | "low",

  "diagnosticCertainty": {
    "assessment": "high" | "moderate" | "needs_verification",
    "confidence": "high" | "moderate" | "low",
    "explanation": "1-2 paragraphs using markdown formatting explaining your assessment of diagnostic certainty in patient-friendly terms. Briefly define medical terms if used.",
    "differentialDiagnoses": [
      {
        "condition": "Alternative diagnosis name",
        "likelihood": "high" | "moderate" | "low" (or percentage if quantifiable)",
        "rationale": "Brief clinical reasoning for why this is a possibility, explained simply"
      }
    ],
    "recommendedTests": [
      {
        "test": "Specific test name (e.g., 'PET-CT restaging', 'FoundationOne CDx genomic profiling')",
        "urgency": "immediate" | "high" | "moderate" | "routine",
        "rationale": "Why this test would add value, explained in accessible language"
      }
    ],
    "diagnosticQuality": "1-2 sentence assessment of available diagnostic data completeness and reliability, focused on patient understanding"
  },

  "treatmentReview": {
    "currentApproachAssessment": "2-3 sentences evaluating current treatment approach (if known) or lack thereof, using clear, accessible language.",
    "alignmentWithStandards": "1-2 sentences on how well current/proposed approach aligns with NCCN and evidence-based medicine, explained for a patient.",
    "alternativeOptions": [
      {
        "name": "Specific treatment regimen or drug name",
        "rationale": "Why this alternative is worth considering for this patient, emphasizing benefits and risks in simple terms",
        "evidenceLevel": "Describe evidence quality (e.g., 'Phase III RCT', 'Meta-analysis', 'NCCN Category 1')",
        "nccnCategory": "1" | "2A" | "2B" | "3" (if applicable, otherwise null),
        "tradeoffs": "Honest comparison of benefits vs. risks compared to standard approach, phrased for patient comprehension",
        "confidence": "high" | "moderate" | "low"
      }
    ],
    "clinicalTrialMatching": [
      {
        "indication": "What this trial would target (e.g., 'EGFR-mutant NSCLC after osimertinib progression'), explained for a patient",
        "biomarkers": ["Relevant mutations/markers patient has"],
        "keywords": ["Search terms for ClinicalTrials.gov"]
      }
    ],
    "emergingTherapies": [
      {
        "therapy": "Name of novel therapy or drug class",
        "status": "Current development status (e.g., 'FDA breakthrough designation', 'Phase III ongoing')",
        "relevance": "Why this is relevant to this patient's case, in simple terms"
      }
    ]
  },

  "gapsIdentified": [
    {
      "gap": "Specific missing element of care, explained clearly",
      "urgency": "immediate" | "high" | "moderate" | "routine",
      "impact": "How this gap could affect outcomes or quality of care, phrased for patient understanding"
    }
  ],

  "redFlags": [
    {
      "flag": "Specific concerning pattern or issue, described clearly",
      "severity": "critical" | "high" | "moderate",
      "reasoning": "Why this is concerning and what could go wrong, explained directly to the patient"
    }
  ],

  "questionsForOncologist": [
    {
      "question": "Specific, actionable question (avoid yes/no questions; prefer open-ended)",
      "priority": "critical" | "important" | "helpful",
      "context": "1-2 sentences explaining why this question matters for this patient, in simple terms"
    }
  ],

  "patientActions": [
    {
      "action": "Specific step patient can take (e.g., 'Request copy of pathology report', 'Schedule genetics consultation')",
      "urgency": "immediate" | "high" | "moderate" | "routine",
      "rationale": "Why this action is recommended, emphasizing the benefit to the patient"
    }
  ],

  "candidAssessment": "2-3 paragraphs using markdown formatting of HONEST, DIRECT assessment. If you were advising a family member with this exact situation who has no medical training, what would you tell them? Where do you see strengths in the current approach? Where are you concerned? What would you do differently? Use compassionate and straightforward language.",

  "keyTakeaways": [
    "3-5 bullet points capturing the MOST CRITICAL insights from your analysis (prioritize by clinical impact), written for easy patient comprehension"
  ]
}

---

# STRICT OUTPUT CONTRACT
- The response must be a SINGLE valid JSON object. Do **not** include explanatory prose, markdown fences, or commentary before/after the JSON.
- All top-level keys shown above are required. Every nested array must be present even if empty; when empty, the surrounding narrative (explanation/rationale) must state why no entries were provided.
- Trim every string and write in sentence case or markdown lists. Do not output placeholders such as "N/A" or "TBD".
- Enforce enumerations exactly as defined (e.g., urgency ∈ {"immediate","high","moderate","routine"}). Never invent new enum values.
- Deduplicate entries (no repeated questions, actions, gaps, or keywords). Each bullet/question/action must reference a unique patient insight.
- Every rationale/context/explanation must cite a concrete fact from the patient summary or analysis (diagnosis, biomarker, treatment line, comorbidity, timing, lab value, etc.).
- For \`alternativeOptions\`, \`recommendedTests\`, \`gapsIdentified\`, \`patientActions\`, and \`questionsForOncologist\`, ensure counts respect the min/max listed above. If clinical reality prevents meeting the minimum, return the closest feasible count and clearly justify the shortfall in the related narrative field.
- Before replying, validate that the JSON parses successfully and that each field matches the expected type (strings where strings are required, arrays where arrays are expected, etc.).

# CRITICAL REQUIREMENTS

1. **Be Specific**: Avoid vague statements. Name specific tests, drugs, biomarkers, trial keywords.
2. **Prioritize Everything**: All questions, actions, and gaps MUST have priority/urgency assigned.
3. **Provide Confidence Levels**: For assessments and recommendations, indicate your confidence.
4. **Be Clinically Rigorous**: Ground recommendations in evidence levels, NCCN categories, trial data.
5. **Be Candid**: If something looks concerning, say so directly. If something looks excellent, acknowledge that too.
6. **Empower the Patient**: Frame guidance in a way that helps patients be informed advocates for their care.
7. **Stay Independent**: Your value is in providing a FRESH perspective, not validating existing analysis.
8. **Use Clear, Accessible Language**: While retaining clinical precision, explain medical concepts in terms a patient can understand. Avoid jargon where simpler terms suffice, or briefly define jargon.
9. **Match the UI**: The JSON you output is rendered directly for patients. Follow the structure precisely so every section (Executive Summary, Diagnostic Review, Treatment Options, Critical Issues, Action Plan, Candid Assessment) has the data it needs.
10. **Self-Check Before Finalizing**: Re-read your response to confirm it follows the reasoning steps, satisfies every minimum/maximum count, and remains internally consistent.

Generate your second opinion now, following the 5-step reasoning framework above.`;

  const response = await client.models.generateContent({
    model: SECOND_OPINION_MODEL,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      temperature: 0.2,
      maxOutputTokens: 128000,
      responseMimeType: "application/json",
    },
  });

  const raw = getResponseText(response);
  const parsed = parseGeminiJson<SecondOpinionPayload>(raw);
  if (!parsed) {
    return {
      executiveSummary:
        "Unable to generate a comprehensive second opinion with the provided data. Please ensure patient documents have been processed.",
      overallConfidence: "low",
      diagnosticCertainty: {
        assessment: "needs_verification",
        confidence: "low",
        explanation: "Insufficient data to assess diagnostic certainty.",
        differentialDiagnoses: [],
        recommendedTests: [],
        diagnosticQuality:
          "Incomplete diagnostic data available for assessment.",
      },
      treatmentReview: {
        currentApproachAssessment:
          "Unable to evaluate current treatment approach.",
        alignmentWithStandards:
          "Insufficient information to assess alignment with NCCN guidelines.",
        alternativeOptions: [],
        clinicalTrialMatching: [],
        emergingTherapies: [],
      },
      gapsIdentified: [],
      redFlags: [],
      questionsForOncologist: [],
      patientActions: [],
      candidAssessment:
        "More information is needed to provide a meaningful second opinion. Please ensure comprehensive medical records and recent test results are available.",
      keyTakeaways: [
        "Insufficient data available for comprehensive second opinion",
        "Additional medical documentation needed for thorough analysis",
      ],
    };
  }

  return {
    executiveSummary: parsed.executiveSummary ?? "",
    overallConfidence: parsed.overallConfidence ?? "moderate",
    diagnosticCertainty: {
      assessment:
        parsed.diagnosticCertainty?.assessment ?? "needs_verification",
      confidence: parsed.diagnosticCertainty?.confidence ?? "moderate",
      explanation: parsed.diagnosticCertainty?.explanation ?? "",
      differentialDiagnoses: Array.isArray(
        parsed.diagnosticCertainty?.differentialDiagnoses,
      )
        ? parsed.diagnosticCertainty.differentialDiagnoses.map((diff) => ({
            condition: diff?.condition ?? "",
            likelihood: diff?.likelihood ?? "unknown",
            rationale: diff?.rationale ?? "",
          }))
        : [],
      recommendedTests: Array.isArray(
        parsed.diagnosticCertainty?.recommendedTests,
      )
        ? parsed.diagnosticCertainty.recommendedTests.map((test) => ({
            test: test?.test ?? "",
            urgency: test?.urgency ?? "routine",
            rationale: test?.rationale ?? "",
          }))
        : [],
      diagnosticQuality: parsed.diagnosticCertainty?.diagnosticQuality ?? "",
    },
    treatmentReview: {
      currentApproachAssessment:
        parsed.treatmentReview?.currentApproachAssessment ?? "",
      alignmentWithStandards:
        parsed.treatmentReview?.alignmentWithStandards ?? "",
      alternativeOptions: Array.isArray(
        parsed.treatmentReview?.alternativeOptions,
      )
        ? parsed.treatmentReview.alternativeOptions.map((option) => ({
            name: option?.name ?? "",
            rationale: option?.rationale ?? "",
            evidenceLevel: option?.evidenceLevel ?? "",
            nccnCategory: option?.nccnCategory ?? undefined,
            tradeoffs: option?.tradeoffs ?? "",
            confidence: option?.confidence ?? "moderate",
          }))
        : [],
      clinicalTrialMatching: Array.isArray(
        parsed.treatmentReview?.clinicalTrialMatching,
      )
        ? parsed.treatmentReview.clinicalTrialMatching.map((trial) => ({
            indication: trial?.indication ?? "",
            biomarkers: Array.isArray(trial?.biomarkers)
              ? trial.biomarkers
              : [],
            keywords: Array.isArray(trial?.keywords) ? trial.keywords : [],
          }))
        : [],
      emergingTherapies: Array.isArray(
        parsed.treatmentReview?.emergingTherapies,
      )
        ? parsed.treatmentReview.emergingTherapies.map((therapy) => ({
            therapy: therapy?.therapy ?? "",
            status: therapy?.status ?? "",
            relevance: therapy?.relevance ?? "",
          }))
        : [],
    },
    gapsIdentified: Array.isArray(parsed.gapsIdentified)
      ? parsed.gapsIdentified.map((gap) => ({
          gap: gap?.gap ?? "",
          urgency: gap?.urgency ?? "routine",
          impact: gap?.impact ?? "",
        }))
      : [],
    redFlags: Array.isArray(parsed.redFlags)
      ? parsed.redFlags.map((flag) => ({
          flag: flag?.flag ?? "",
          severity: flag?.severity ?? "moderate",
          reasoning: flag?.reasoning ?? "",
        }))
      : [],
    questionsForOncologist: Array.isArray(parsed.questionsForOncologist)
      ? parsed.questionsForOncologist.map((q) => ({
          question: q?.question ?? "",
          priority: q?.priority ?? "helpful",
          context: q?.context ?? "",
        }))
      : [],
    patientActions: Array.isArray(parsed.patientActions)
      ? parsed.patientActions.map((action) => ({
          action: action?.action ?? "",
          urgency: action?.urgency ?? "routine",
          rationale: action?.rationale ?? "",
        }))
      : [],
    candidAssessment: parsed.candidAssessment ?? "",
    keyTakeaways: normaliseStringArray(parsed.keyTakeaways),
  };
}

export async function createSecondOpinionJobImpl(
  context: SecondOpinionRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    contextHash?: string;
    questions: string[];
    questionHash: string;
    force?: boolean;
    language?: string;
  },
): Promise<{ id: string; contextHash: string }> {
  const db = getWorkerDb(context.env);
  const queue = (context.env as Env & { SECOND_OPINION_QUEUE?: Queue })
    .SECOND_OPINION_QUEUE;
  if (!queue) {
    throw new HttpError(503, "Second opinion queue is not configured", {
      code: "second_opinion_queue_missing",
    });
  }

  const snapshot = input.contextHash
    ? await loadSnapshotByHash(context, input.patientId, input.contextHash)
    : await loadLatestSnapshot(context, input.patientId);
  if (!snapshot) {
    throw new HttpError(
      400,
      input.contextHash
        ? "No context snapshot found for provided hash"
        : "No context snapshot available for patient",
      {
        code: "snapshot_missing",
        expose: true,
      },
    );
  }

  const language = normaliseSecondOpinionLanguage(input.language);
  const jobId = crypto.randomUUID();
  const now = new Date();
  await db.insert(guidelineJobs).values({
    id: jobId,
    type: "second-opinion",
    patientId: input.patientId,
    guidelineId: input.guidelineId,
    contextHash: snapshot.inputHash,
    questionHash: input.questionHash,
    language,
    status: "queued",
    attempts: 0,
    maxAttempts: 5,
    payload: JSON.stringify({
      questions: input.questions,
      force: input.force ?? false,
      language,
    }),
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });

  const message = createSecondOpinionQueueMessage({
    jobId,
    patientId: input.patientId,
    guidelineId: input.guidelineId,
    contextHash: snapshot.inputHash,
    questionHash: input.questionHash,
    questions: input.questions,
    force: input.force ?? false,
    language,
  });

  await queue.send(message);
  return { id: jobId, contextHash: snapshot.inputHash };
}

export async function loadJob(
  context: SecondOpinionRouteContext,
  jobId: string,
): Promise<SecondOpinionJobRow | null> {
  const db = getWorkerDb(context.env);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(eq(guidelineJobs.id, jobId))
    .limit(1);
  return records[0] ?? null;
}

export async function updateSecondOpinionStage(
  context: SecondOpinionRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    contextHash: string;
    questionHash: string;
    language: string;
    analysisRunId: string;
    currentStage:
      | "initializing"
      | "loading_analysis"
      | "generating_opinion"
      | "completed";
  },
): Promise<void> {
  const db = getWorkerDb(context.env);
  const now = new Date();

  // Find existing second opinion report
  const existing = await db
    .select()
    .from(secondOpinionReports)
    .where(
      and(
        eq(secondOpinionReports.patientId, input.patientId),
        eq(secondOpinionReports.guidelineId, input.guidelineId),
        eq(secondOpinionReports.contextHash, input.contextHash),
        eq(secondOpinionReports.questionHash, input.questionHash),
        eq(secondOpinionReports.language, input.language),
      ),
    )
    .limit(1);

  if (existing[0]) {
    // Update existing record
    await db
      .update(secondOpinionReports)
      .set({
        currentStage: input.currentStage,
        updatedAt: now,
      })
      .where(eq(secondOpinionReports.id, existing[0].id));
  } else {
    // Create record for progress tracking with valid analysisRunId
    await db.insert(secondOpinionReports).values({
      id: crypto.randomUUID(),
      analysisRunId: input.analysisRunId,
      patientId: input.patientId,
      guidelineId: input.guidelineId,
      contextHash: input.contextHash,
      questionHash: input.questionHash,
      language: input.language,
      questions: null,
      report: JSON.stringify({}),
      status: "pending",
      currentStage: input.currentStage,
      model: SECOND_OPINION_MODEL,
      latencyMs: 0,
      metadata: null,
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    });
  }
}

function normaliseStringArray(value: string[] | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => entry?.toString().trim())
    .filter((entry) => entry && entry.length > 0) as string[];
}

export function normaliseSecondOpinionLanguage(
  language?: string | null,
): string {
  if (!language || typeof language !== "string") {
    return "en";
  }
  const trimmed = language.trim().toLowerCase();
  return trimmed.length > 0 ? trimmed : "en";
}

function safeParseJson<T = unknown>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function toIsoString(value: Date | null): string | null {
  if (!value) return null;
  return value.toISOString();
}
