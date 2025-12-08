import type { GoogleGenAI, ToolListUnion } from "@google/genai";
import type OpenAI from "openai";

import {
  DEEP_SEARCH_FINAL_REPORT_MODEL,
  DEEP_SEARCH_MODEL,
} from "~/lib/constants/deep-search";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";
import { getLanguageName } from "~/lib/i18n/language-names";

const ROUND_MODEL = DEEP_SEARCH_MODEL;
const FINAL_REPORT_MODEL = DEEP_SEARCH_FINAL_REPORT_MODEL;
const KAOPU_ROUND_MODEL = "medgemma-27b-it";
const KAOPU_MAX_OUTPUT = 8000;
const GOOGLE_SEARCH_TOOL = { googleSearch: {} } as const;
const MAX_PRIOR_INSIGHTS = 5;

const ROUND_OBJECTIVES = {
  broad: {
    label: "Round 1 – Landscape Scan",
    goal: "Survey the latest (≤36 months) treatment options, targeted therapies, and guideline-aligned care pathways relevant to the user question. Prioritise Phase II/III trials, FDA approvals, and consensus statements.",
  },
  deep_dive: {
    label: "Round 2 – Deep Dive",
    goal: "Focus on the top therapies or trials surfaced previously. Extract efficacy data, biomarker eligibility, line-of-therapy fit, and practical considerations for this patient profile.",
  },
  validation: {
    label: "Round 3 – Case Studies & Verification",
    goal: "Validate prior findings with case studies, registry data, or late-breaking trials that closely match the patient’s biomarkers/stage. Highlight safety considerations and quality-of-life outcomes.",
  },
} as const;

export type RoundIntent = keyof typeof ROUND_OBJECTIVES;

export type DeepSearchRoundInput = {
  roundNumber: number;
  intent: RoundIntent;
  userQuery: string;
  patientContext?: string;
  biomarkerContext?: string;
  priorInsights?: string[];
  language?: string;
};

export type RoundFinding = {
  statement: string;
  rationale?: string;
  focus?: string;
  sourceIds: string[];
};

export type RoundRecommendation = {
  action: string;
  sourceIds: string[];
};

export type RoundSource = {
  id: string;
  title: string;
  url?: string;
  snippet?: string;
  authors?: string[];
  publicationDate?: string;
  accessedAt?: string;
  trialPhase?: string;
};

export type DeepSearchRoundResult = {
  roundNumber: number;
  intent: RoundIntent;
  queryUsed: string;
  summary: string;
  keyFindings: RoundFinding[];
  recommendations: RoundRecommendation[];
  sources: RoundSource[];
  rawResponse: string | null;
};

export class GeminiStructuredOutputError extends Error {
  rawResponse: string | null;

  constructor(message: string, rawResponse: string | null) {
    super(message);
    this.name = "GeminiStructuredOutputError";
    this.rawResponse = rawResponse;
  }
}

export type DeepSearchReportInput = {
  userQuery: string;
  patientContext?: string;
  biomarkerContext?: string;
  language?: string;
  rounds: Array<{
    roundNumber: number;
    goalLabel: string;
    summary: string;
    keyFindings: Array<{
      statement: string;
      citationKeys: string[];
    }>;
    recommendations: Array<{
      action: string;
      citationKeys: string[];
    }>;
  }>;
  citations: Array<{
    citationKey: string;
    title: string;
    url?: string;
    summary?: string;
    publicationDate?: string;
    authors?: string[];
  }>;
};

type GeminiRoundPayload = {
  queryUsed?: string;
  roundSummary?: string;
  keyFindings?: Array<{
    statement?: string;
    rationale?: string;
    focus?: string;
    sourceIds?: string[];
  }>;
  recommendations?: Array<{
    action?: string;
    sourceIds?: string[];
  }>;
  sources?: Array<{
    id?: string;
    title?: string;
    url?: string;
    snippet?: string;
    authors?: string[];
    publicationDate?: string;
    accessedAt?: string;
    trialPhase?: string;
  }>;
};

export async function runDeepSearchRound(
  client: {
    google: GoogleGenAI;
    kaopu?: OpenAI;
    openAi?: OpenAI;
    openAiModel?: string;
  },
  input: DeepSearchRoundInput,
): Promise<DeepSearchRoundResult> {
  const prompt = buildRoundPrompt(input);
  const raw = await callWithKaopuFallback(prompt, {
    google: client.google,
    kaopu: client.kaopu,
    openAi: client.openAi,
    openAiModel: client.openAiModel,
    temperature: determineTemperature(input.intent),
    maxTokens: 16000,
    tools: [GOOGLE_SEARCH_TOOL],
  });

  const parsed = parseGeminiJson<GeminiRoundPayload>(raw);
  if (!parsed) {
    throw new GeminiStructuredOutputError(
      "Gemini did not return structured round output",
      raw ?? null,
    );
  }

  const normalisedSources = normaliseSources(parsed.sources);
  const keyFindings = normaliseFindings(parsed.keyFindings, normalisedSources);
  const recommendations = normaliseRecommendations(
    parsed.recommendations,
    normalisedSources,
  );

  return {
    roundNumber: input.roundNumber,
    intent: input.intent,
    queryUsed: parsed.queryUsed?.trim() || input.userQuery,
    summary:
      parsed.roundSummary?.trim() ??
      "Unable to generate summary for this round.",
    keyFindings,
    recommendations,
    sources: normalisedSources,
    rawResponse: raw ?? null,
  };
}

export async function generateDeepSearchReport(
  client: { google: GoogleGenAI; openAi?: OpenAI; openAiModel?: string },
  input: DeepSearchReportInput,
): Promise<string> {
  const prompt = buildReportPrompt(input);
  try {
    const response = await client.google.models.generateContent({
      model: FINAL_REPORT_MODEL,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        temperature: 0.35,
        topP: 0.95,
        maxOutputTokens: 64000,
      },
    });
    const text = getResponseText(response);
    if (text) {
      return text.trim();
    }
  } catch (error) {
    console.warn("Gemini Pro report failed, attempting OpenRouter fallback", {
      error: error instanceof Error ? error.message : String(error),
    });
  }

  if (client.openAi) {
    const response = await client.openAi.chat.completions.create({
      model: client.openAiModel ?? "gemini-2.5-flash",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.35,
      max_tokens: 64000,
    });
    const choice = response.choices?.[0];
    const content = choice?.message?.content as unknown;
    const text =
      typeof content === "string"
        ? content
        : Array.isArray(content)
          ? (content as Array<unknown>)
              .map((part: unknown) => {
                if (typeof part === "string") return part;
                if (part && typeof part === "object" && "text" in part) {
                  const value = (part as { text?: unknown }).text;
                  return typeof value === "string" ? value : "";
                }
                return "";
              })
              .join("")
          : "";
    if (text?.trim()) {
      return text.trim();
    }
  }

  throw new Error("Gemini did not return a final report");
}

function buildRoundPrompt(input: DeepSearchRoundInput): string {
  const objective = ROUND_OBJECTIVES[input.intent];
  const prior =
    input.priorInsights && input.priorInsights.length > 0
      ? input.priorInsights
          .slice(-MAX_PRIOR_INSIGHTS)
          .map((insight, index) => `${index + 1}. ${insight}`)
          .join("\n")
      : "No prior findings recorded.";

  const languageInstruction =
    input.language && input.language !== "en"
      ? `LANGUAGE: Provide all text content (summaries, statements, rationale, recommendations) in ${getLanguageName(input.language)}. Keep medical terminology (drug names, biomarkers, trial identifiers) in English for clinical accuracy.\n\n`
      : "";

  return [
    `${languageInstruction}${objective.label}`,
    "",
    "Context:",
    `- Patient scenario: ${input.patientContext?.trim() || "Not provided."}`,
    `- Biomarkers & labs: ${input.biomarkerContext?.trim() || "Not provided."}`,
    `- User question: ${input.userQuery}`,
    "",
    "Round objective:",
    objective.goal,
    "",
    "Prior findings to build on:",
    prior,
    "",
    "Instructions:",
    "- Use Google Search grounding to pull only reputable clinical sources published within the last 36 months whenever possible.",
    "- Highlight biomarker eligibility, line-of-therapy fit, and notable adverse events.",
    "- Capture concrete data (ORR, PFS, OS, cohort sizes) where available.",
    "- CRITICAL: Respond with valid, parseable JSON only. Do not wrap the output in Markdown or add any commentary outside the JSON object.",
    "- Before finalizing your response, internally verify that the output is valid JSON. This is a mandatory step.",
    "- Include every top-level key from the schema, even when arrays have to be empty because no evidence is available.",
    "- Use double quotes for all property names and string literals to maintain strict JSON formatting.",
    '- Reference sources by ID (e.g., "s1", "s2") within key findings and recommendations.',
    "",
    "Output Requirements:",
    "1. Populate `queryUsed` with the exact Google query string you executed (70 characters max) rather than repeating the user question.",
    "2. `roundSummary` must be 2-3 sentences that clearly reference patient-specific facts (diagnosis, biomarkers, prior therapy). If no new evidence is found, explicitly say so.",
    "3. Provide 3-5 `keyFindings`. Each finding must:",
    "   - Cite at least one valid `sourceId` that exists in the `sources` array.",
    "   - Explain why the evidence matters for THIS patient (e.g., biomarker fit, line-of-therapy relevance).",
    '   - Include the optional `focus` field with values like "therapy", "trial", "safety", or "diagnostic" to aid filtering.',
    "4. Provide 2-4 `recommendations`, ordered by clinical priority. Reference sources whenever possible; if a recommendation is based on consensus rather than a citation, set `sourceIds` to an empty array and explain the rationale in the action text.",
    "5. Return 4-6 `sources`. Each source must include `id`, `title`, `url`, `snippet`, `publicationDate`, and `accessedAt` (ISO-8601). If authors are unavailable, supply an empty array. Use IDs in the form `s1`, `s2`, ... and ensure every cited ID matches a source entry exactly.",
    "6. Deduplicate findings, recommendations, and sources. Never output two sources with the same `id`.",
    "7. If any array must be empty (e.g., no trials found), keep the array but also state the gap inside `roundSummary` so the UI can surface the limitation.",
    "",
    "JSON Schema & Example:",
    "// The following shows the required structure and provides an example.",
    `{
  "queryUsed": "Focused search string you executed (e.g., 'olaparib BRCA2 metastatic pancreatic cancer second-line therapy')",
  "roundSummary": "A 2-3 sentence summary referencing why the findings matter for this specific patient context.",
  "keyFindings": [
    {
      "statement": "Olaparib is indicated for germline BRCA-mutated metastatic pancreatic cancer after first-line platinum-based chemotherapy, showing improved PFS.",
      "rationale": "Patient has a relevant BRCA2 mutation and has completed a first-line platinum regimen, making this a direct fit.",
      "focus": "therapy",
      "sourceIds": ["s1"]
    },
    {
      "statement": "The POLO trial (NCT02184195) was the pivotal study for this indication.",
      "rationale": "Provides the core evidence for the olaparib recommendation.",
      "focus": "trial",
      "sourceIds": ["s1", "s2"]
    }
  ],
  "recommendations": [
    {
      "action": "Consider germline BRCA testing if not already performed to confirm eligibility for PARP inhibitors like olaparib.",
      "sourceIds": []
    },
    {
      "action": "Discuss the POLO trial findings and the potential benefits/risks of olaparib maintenance therapy with the care team.",
      "sourceIds": ["s1"]
    }
  ],
  "sources": [
    {
      "id": "s1",
      "title": "Maintenance Olaparib for Germline BRCA-Mutated Metastatic Pancreatic Cancer.",
      "url": "https://www.nejm.org/doi/full/10.1056/NEJMoa1903387",
      "authors": ["Kindler, H. L.", "Hammel, P.", "Reni, M."],
      "publicationDate": "2019-07-25",
      "accessedAt": "2025-11-20",
      "snippet": "The New England Journal of Medicine study reporting the primary results of the POLO trial.",
      "trialPhase": "Phase III"
    },
    {
      "id": "s2",
      "title": "A Study of Olaparib as Maintenance Treatment in Patients With Metastatic Pancreatic Cancer That Has Not Progressed on First-Line Platinum-Based Chemotherapy (POLO)",
      "url": "https://clinicaltrials.gov/study/NCT02184195",
      "authors": [],
      "publicationDate": "2014-07-09",
      "accessedAt": "2025-11-20",
      "snippet": "The official ClinicalTrials.gov record for the POLO study.",
      "trialPhase": "Phase III"
    }
  ]
}`,
  ].join("\n");
}

async function callWithKaopuFallback(
  prompt: unknown,
  options: {
    google: GoogleGenAI;
    kaopu?: OpenAI;
    openAi?: OpenAI;
    openAiModel?: string;
    temperature: number;
    maxTokens: number;
    tools?: ToolListUnion;
  },
): Promise<string> {
  // 1) Kaopu medgemma (no tools)
  if (options.kaopu && !options.tools?.length) {
    try {
      const response = await options.kaopu.chat.completions.create({
        model: KAOPU_ROUND_MODEL,
        messages: [{ role: "user", content: prompt as string }],
        temperature: options.temperature,
        max_tokens: Math.min(options.maxTokens, KAOPU_MAX_OUTPUT),
      });
      const text = extractKaopuText(response);
      if (text) return text;
    } catch (error) {
      console.warn("Kaopu deep search round failed, using Gemini", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const response = await options.google.models.generateContent({
    model: ROUND_MODEL,
    contents: prompt as never,
    config: {
      temperature: options.temperature,
      topP: 0.9,
      topK: 40,
      maxOutputTokens: options.maxTokens,
      ...(options.tools?.length ? { tools: options.tools } : {}),
    },
  });

  // Check for truncation
  const firstCandidate = response.candidates?.[0];
  if (firstCandidate?.finishReason === "MAX_TOKENS") {
    console.warn("Gemini deep search round truncated (MAX_TOKENS)");
  }

  const raw = getResponseText(response);
  if (!raw) {
    // 3) OpenAI-compatible fallback (OpenRouter)
    if (options.openAi) {
      const promptText =
        typeof prompt === "string" ? prompt : JSON.stringify(prompt);
      const responseOpenAi = await options.openAi.chat.completions.create({
        model: options.openAiModel ?? "gemini-2.5-flash",
        messages: [{ role: "user", content: promptText }],
        temperature: options.temperature,
        max_tokens: Math.min(options.maxTokens, KAOPU_MAX_OUTPUT),
      });
      const text = extractKaopuText(responseOpenAi);
      if (text) {
        return text;
      }
    }

    throw new GeminiStructuredOutputError(
      "Deep search round returned empty content",
      null,
    );
  }
  return raw;
}

function extractKaopuText(
  response: OpenAI.Chat.Completions.ChatCompletion,
): string | null {
  const choice = response.choices?.[0];
  const content = choice?.message?.content as unknown;
  if (typeof content === "string") return content.trim() || null;
  if (Array.isArray(content)) {
    const text = (content as Array<unknown>)
      .map((part: unknown) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          const value = (part as { text?: unknown }).text;
          return typeof value === "string" ? value : "";
        }
        return "";
      })
      .join("")
      .trim();
    return text || null;
  }
  return null;
}

function buildReportPrompt(input: DeepSearchReportInput): string {
  const languageInstruction =
    input.language && input.language !== "en"
      ? `LANGUAGE: Write the entire report in ${getLanguageName(input.language)}. Keep medical terminology (drug names, biomarkers, trial identifiers) in English for clinical accuracy.\n\n`
      : "";

  const sections = [
    `${languageInstruction}You completed a three-round oncology research workflow. Craft a comprehensive, patient-friendly deep search report.`,
    "",
    `Patient context: ${input.patientContext?.trim() || "Not provided."}`,
    `Biomarker context: ${input.biomarkerContext?.trim() || "Not provided."}`,
    `User question: ${input.userQuery}`,
    "",
    "Round findings:",
    formatRoundSummaries(input),
    "",
    "Citation directory:",
    formatCitationDirectory(input.citations),
    "",
    "Requirements:",
    "1. Output Markdown with EXACTLY these H2 sections in order: `## Executive Summary`, `## Treatment Options`, `## Clinical Evidence`, `## Case Studies & Trials`, `## Recommendations`.",
    "2. Within `Executive Summary`, write for a patient audience. Include two paragraphs: the first acknowledging their specific situation, and the second summarizing the research findings in plain language. Follow this with a bullet list titled `Key Takeaways` (3 bullets max) summarizing actionable insights.",
    "3. In `Treatment Options`, present 2-4 numbered subheadings (###) for the most relevant regimens. Under each, include a paragraph explaining *what* the treatment is and *how* it works in simple terms. Follow with a bullet list that references citations (e.g., [1]) and explicitly states biomarker eligibility, line-of-therapy fit, and safety considerations.",
    "4. In `Clinical Evidence`, synthesize trial outcomes and guideline data. Provide at least three bullet points that cite sources. When mentioning metrics (ORR, PFS, OS), briefly explain what they mean (e.g., 'Overall Response Rate - how many patients saw their tumor shrink').",
    "5. In `Case Studies & Trials`, highlight at least two concrete trials or registries. Use mini-paragraphs referencing the citation keys. Explain the inclusion criteria simply (e.g., 'This trial looked at patients who also had...').",
    '6. In `Recommendations`, provide an ordered list (1., 2., 3., …) of 3-5 prioritized next steps. Each recommendation must cite at least one evidence key. Use clear, directive language (e.g., "Ask your doctor about...", "Consider testing for..."). Explain the *benefit* of each step.',
    "7. Reference citations using ONLY the provided keys exactly (e.g., [1], [2][3]). Do not invent new keys or reorder them.",
    "8. Tie every recommendation to evidence or case data. If evidence is lacking, state that explicitly and reference the relevant section.",
    "9. Highlight biomarker alignment, recency, and patient-specific fit throughout the report so the UI can surface the rationale directly.",
    "10. Close the document with a short, encouraging paragraph reminding the patient that this report is a tool for discussion with their oncology team.",
  ];

  return sections.join("\n");
}

function determineTemperature(intent: RoundIntent): number {
  if (intent === "validation") return 0.25;
  if (intent === "deep_dive") return 0.35;
  return 0.45;
}

export function getRoundObjective(intent: RoundIntent) {
  return ROUND_OBJECTIVES[intent] ?? ROUND_OBJECTIVES.broad;
}

function normaliseSources(
  sources: GeminiRoundPayload["sources"],
): RoundSource[] {
  if (!Array.isArray(sources)) {
    return [];
  }
  return sources
    .map((source, index) => ({
      id: (source?.id || `s${index + 1}`).trim(),
      title: source?.title?.trim() ?? "Untitled source",
      url: source?.url?.trim(),
      snippet: source?.snippet?.trim(),
      authors: Array.isArray(source?.authors)
        ? source?.authors?.map((author) => author?.trim()).filter(Boolean)
        : undefined,
      publicationDate: source?.publicationDate?.trim(),
      accessedAt: source?.accessedAt?.trim(),
      trialPhase: source?.trialPhase?.trim(),
    }))
    .filter((source) => Boolean(source.id));
}

function normaliseFindings(
  findings: GeminiRoundPayload["keyFindings"],
  sources: RoundSource[],
): RoundFinding[] {
  if (!Array.isArray(findings)) {
    return [];
  }
  const validIds = new Set(sources.map((source) => source.id));
  return findings
    .map((finding) => ({
      statement: finding?.statement?.trim() ?? "",
      rationale: finding?.rationale?.trim(),
      focus: finding?.focus?.trim(),
      sourceIds: (finding?.sourceIds ?? [])
        .map((id) => id?.trim())
        .filter((id): id is string => Boolean(id) && validIds.has(id)),
    }))
    .filter((finding) => finding.statement.length > 0);
}

function normaliseRecommendations(
  recommendations: GeminiRoundPayload["recommendations"],
  sources: RoundSource[],
): RoundRecommendation[] {
  if (!Array.isArray(recommendations)) {
    return [];
  }
  const validIds = new Set(sources.map((source) => source.id));
  return recommendations
    .map((recommendation) => ({
      action: recommendation?.action?.trim() ?? "",
      sourceIds: (recommendation?.sourceIds ?? [])
        .map((id) => id?.trim())
        .filter((id): id is string => Boolean(id) && validIds.has(id)),
    }))
    .filter((recommendation) => recommendation.action.length > 0);
}

function formatRoundSummaries(input: DeepSearchReportInput): string {
  if (input.rounds.length === 0) {
    return "- No round data available.";
  }

  return input.rounds
    .map((round) => {
      const keyFindings = round.keyFindings
        .map(
          (finding) =>
            `    - ${finding.statement}${
              finding.citationKeys.length > 0
                ? ` (${finding.citationKeys.join("")})`
                : ""
            }`,
        )
        .join("\n");
      const recommendations = round.recommendations
        .map(
          (rec) =>
            `    - ${rec.action}${
              rec.citationKeys.length > 0
                ? ` (${rec.citationKeys.join("")})`
                : ""
            }`,
        )
        .join("\n");
      return [
        `- Round ${round.roundNumber} (${round.goalLabel})`,
        `  Summary: ${round.summary}`,
        keyFindings ? `  Key Findings:\n${keyFindings}` : "",
        recommendations ? `  Suggested Actions:\n${recommendations}` : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");
}

function formatCitationDirectory(
  citations: DeepSearchReportInput["citations"],
): string {
  if (citations.length === 0) {
    return "- No citations collected; emphasise observational evidence.";
  }
  return citations
    .map((citation) => {
      const authors = citation.authors?.length
        ? ` – ${citation.authors.join(", ")}`
        : "";
      const date = citation.publicationDate
        ? ` (${citation.publicationDate})`
        : "";
      const summary = citation.summary ? ` — ${citation.summary}` : "";
      const url = citation.url ? ` - ${citation.url}` : "";
      return `${citation.citationKey}: ${citation.title}${authors}${date}${url}${summary}`;
    })
    .join("\n");
}
