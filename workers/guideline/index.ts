import { GoogleGenAI } from "@google/genai";
import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import { jsonResponse } from "@workers/shared/http";
import {
  composeMiddleware,
  createErrorMiddleware,
  createRequestMetricsMiddleware,
  type Handler,
} from "@workers/shared/middleware";
import { type RouteContext, Router } from "@workers/shared/router";
import { and, desc, eq } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  guidelineAnalysisRuns,
  patientContextSnapshots,
  secondOpinionReports,
} from "~/lib/database/schema";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";

import nccnGuidelines from "../../config/nccn.json";

export type GuidelineWorkerEnv = Env;

type GuidelineRouteContext = RouteContext<GuidelineWorkerEnv>;

type SnapshotRecord = typeof patientContextSnapshots.$inferSelect;
type GuidelineAnalysisRow = typeof guidelineAnalysisRuns.$inferSelect;
type SecondOpinionRow = typeof secondOpinionReports.$inferSelect;

type GuidelineRecommendation = {
  guidelineId: string;
  rationale: string;
  confidence: number;
};

type GuidelineAnalysisPayload = {
  overallAssessment:
    | "compliant"
    | "partially_compliant"
    | "non_compliant"
    | "needs_attention"
    | "unable_to_assess";
  complianceScore: number;
  summary: string;
  recommendations: string[];
  gaps: string[];
  education: string[];
};

type SecondOpinionPayload = {
  overview: string;
  keyFindings: string[];
  concerns: string[];
  recommendedActions: string[];
  questionsForOncologist: string[];
};

const MODEL_NAME = "gemini-2.5-pro";
const DEFAULT_RECOMMENDATION_LIMIT = 5;
const DEFAULT_SECOND_OPINION_HASH = "default";
const MAX_GUIDELINE_CONTENT_CHARS = 20_000;

const router = new Router<GuidelineWorkerEnv>();

const composedFetchHandler: Handler<GuidelineWorkerEnv> = composeMiddleware(
  (context) => router.handle(context),
  [
    createErrorMiddleware<GuidelineWorkerEnv>(),
    createRequestMetricsMiddleware<GuidelineWorkerEnv>({ scope: "guideline" }),
  ],
);

router.get("/health", handleHealth);
router.post("/v1/guidelines/recommend", handleRecommendGuidelines);
router.post("/v1/guidelines/analyze", handleAnalyzeGuideline);
router.get("/v1/guidelines/analysis", handleGetGuidelineAnalysis);
router.post("/v1/guidelines/second-opinion", handleSecondOpinion);
router.get("/v1/guidelines/second-opinion", handleGetSecondOpinion);

async function handleHealth(_context: GuidelineRouteContext) {
  return jsonResponse({ status: "ok" as const });
}

export default {
  async fetch(
    request: Request,
    env: GuidelineWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext(
      "guideline-worker",
      request,
      env,
      execution,
    );
    return composedFetchHandler(context);
  },
};

async function handleRecommendGuidelines(context: GuidelineRouteContext) {
  ensureAuthorized(context);
  const { patientId, limit } = await parseJsonBody<{
    patientId: string;
    limit?: number;
  }>(context.request, {
    patientId: "string",
    limit: "number?",
  });

  const snapshot = await loadLatestSnapshot(context, patientId);
  if (!snapshot) {
    throw new HttpError(404, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }

  const client = createGeminiClient(context);
  const recommendations = await createGuidelineRecommendations(
    client,
    snapshot.summary,
    limit ?? DEFAULT_RECOMMENDATION_LIMIT,
  );

  return jsonResponse({
    patientId,
    contextHash: snapshot.inputHash,
    recommendations,
  });
}

async function handleAnalyzeGuideline(context: GuidelineRouteContext) {
  ensureAuthorized(context);
  const { patientId, guidelineId, force } = await parseJsonBody<{
    patientId: string;
    guidelineId: string;
    force?: boolean;
  }>(context.request, {
    patientId: "string",
    guidelineId: "string",
    force: "boolean?",
  });

  const guidelineContent = resolveGuidelineContent(guidelineId);
  if (!guidelineContent) {
    throw new HttpError(400, "Unknown guideline identifier", {
      code: "guideline_unknown",
      expose: true,
    });
  }

  const snapshot = await loadLatestSnapshot(context, patientId);
  if (!snapshot) {
    throw new HttpError(404, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }

  const existing = await loadAnalysisRun(
    context,
    patientId,
    guidelineId,
    snapshot.inputHash,
  );
  if (existing && !force) {
    return jsonResponse({
      cached: true as const,
      run: serializeAnalysis(existing),
    });
  }

  const logger = context.logger.child({
    patientId,
    guidelineId,
    contextHash: snapshot.inputHash,
  });
  const startedAt = Date.now();
  const client = createGeminiClient(context);
  const analysis = await performGuidelineAnalysis(
    client,
    snapshot.summary,
    guidelineId,
    guidelineContent,
  );
  const latencyMs = Date.now() - startedAt;

  const stored = await upsertAnalysisRun(
    context,
    {
      patientId,
      guidelineId,
      snapshot,
      payload: analysis,
      latencyMs,
    },
    logger,
  );

  return jsonResponse({
    cached: false as const,
    run: serializeAnalysis(stored),
  });
}

async function handleGetGuidelineAnalysis(context: GuidelineRouteContext) {
  ensureAuthorized(context);
  const url = new URL(context.request.url);
  const patientId = url.searchParams.get("patientId");
  const guidelineId = url.searchParams.get("guidelineId");
  if (!patientId || !guidelineId) {
    throw new HttpError(400, "patientId and guidelineId are required", {
      code: "missing_params",
      expose: true,
    });
  }
  const contextHash = url.searchParams.get("contextHash") ?? undefined;

  const run = await loadAnalysisRun(
    context,
    patientId,
    guidelineId,
    contextHash,
  );
  if (!run) {
    throw new HttpError(404, "Guideline analysis not found", {
      code: "analysis_missing",
      expose: true,
    });
  }

  return jsonResponse({ run: serializeAnalysis(run) });
}

async function handleSecondOpinion(context: GuidelineRouteContext) {
  ensureAuthorized(context);
  const { patientId, guidelineId, questions, force } = await parseJsonBody<{
    patientId: string;
    guidelineId: string;
    questions?: unknown[] | string;
    force?: boolean;
  }>(context.request, {
    patientId: "string",
    guidelineId: "string",
    questions: "array?",
    force: "boolean?",
  });

  const snapshot = await loadLatestSnapshot(context, patientId);
  if (!snapshot) {
    throw new HttpError(404, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }

  const guidelineContent = resolveGuidelineContent(guidelineId);
  if (!guidelineContent) {
    throw new HttpError(400, "Unknown guideline identifier", {
      code: "guideline_unknown",
      expose: true,
    });
  }

  const analysis =
    (await loadAnalysisRun(
      context,
      patientId,
      guidelineId,
      snapshot.inputHash,
    )) ??
    (await runFreshAnalysis(context, {
      patientId,
      guidelineId,
      snapshot,
      guidelineContent,
    }));

  const questionEntries = Array.isArray(questions)
    ? questions
    : typeof questions === "string" && questions.length > 0
      ? [questions]
      : [];
  const questionList = questionEntries
    .map((entry) => (typeof entry === "string" ? entry : String(entry)))
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  const questionHash =
    questionList.length > 0
      ? await sha256Hex(questionList.join("\n"))
      : DEFAULT_SECOND_OPINION_HASH;

  const existing = await loadSecondOpinion(
    context,
    patientId,
    guidelineId,
    analysis.contextHash,
    questionHash,
  );
  if (existing && !force) {
    return jsonResponse({
      cached: true as const,
      report: serializeSecondOpinion(existing),
    });
  }

  const logger = context.logger.child({
    patientId,
    guidelineId,
    contextHash: analysis.contextHash,
    questionHash,
  });

  // Create pending second opinion record
  const db = getWorkerDb(context.env);
  const pendingId = crypto.randomUUID();
  const now = new Date();
  await db
    .insert(secondOpinionReports)
    .values({
      id: pendingId,
      analysisRunId: analysis.id,
      patientId,
      guidelineId,
      contextHash: analysis.contextHash,
      questionHash,
      questions: questionList.length > 0 ? JSON.stringify(questionList) : null,
      report: "{}",
      status: "pending" as const,
      currentStage: "initializing" as const,
      model: MODEL_NAME,
      latencyMs: 0,
      metadata: null,
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();

  // Update to loading_analysis stage
  await db
    .update(secondOpinionReports)
    .set({
      currentStage: "loading_analysis" as const,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(secondOpinionReports.patientId, patientId),
        eq(secondOpinionReports.guidelineId, guidelineId),
        eq(secondOpinionReports.contextHash, analysis.contextHash),
        eq(secondOpinionReports.questionHash, questionHash),
      ),
    );

  // Update to generating_opinion stage
  await db
    .update(secondOpinionReports)
    .set({
      currentStage: "generating_opinion" as const,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(secondOpinionReports.patientId, patientId),
        eq(secondOpinionReports.guidelineId, guidelineId),
        eq(secondOpinionReports.contextHash, analysis.contextHash),
        eq(secondOpinionReports.questionHash, questionHash),
      ),
    );

  const client = createGeminiClient(context);
  const startedAt = Date.now();
  const payload = await performSecondOpinion(
    client,
    snapshot.summary,
    analysis.analysis,
    guidelineId,
    questionList,
  );
  const latencyMs = Date.now() - startedAt;
  const stored = await upsertSecondOpinion(
    context,
    {
      patientId,
      guidelineId,
      questionHash,
      questions: questionList,
      analysis,
      payload,
      latencyMs,
    },
    logger,
  );

  return jsonResponse({
    cached: false as const,
    report: serializeSecondOpinion(stored),
  });
}

async function handleGetSecondOpinion(context: GuidelineRouteContext) {
  ensureAuthorized(context);
  const url = new URL(context.request.url);
  const patientId = url.searchParams.get("patientId");
  const guidelineId = url.searchParams.get("guidelineId");
  const questionHash =
    url.searchParams.get("questionHash") ?? DEFAULT_SECOND_OPINION_HASH;
  const contextHash = url.searchParams.get("contextHash") ?? undefined;
  if (!patientId || !guidelineId) {
    throw new HttpError(400, "patientId and guidelineId are required", {
      code: "missing_params",
      expose: true,
    });
  }

  const report = await loadSecondOpinion(
    context,
    patientId,
    guidelineId,
    contextHash,
    questionHash,
  );
  if (!report) {
    throw new HttpError(404, "Second opinion not found", {
      code: "second_opinion_missing",
      expose: true,
    });
  }

  return jsonResponse({ report: serializeSecondOpinion(report) });
}

function ensureAuthorized(context: GuidelineRouteContext) {
  const expected = (context.env as Env & { API_AUTH_TOKEN?: string })
    .API_AUTH_TOKEN;
  if (!expected) {
    throw new HttpError(500, "API authentication not configured", {
      code: "guideline_auth_missing",
      expose: false,
    });
  }

  const provided =
    context.request.headers.get("x-api-key") ??
    extractBearerToken(context.request.headers.get("authorization"));
  if (!provided || !timingSafeEqual(expected, provided)) {
    throw new HttpError(401, "Unauthorized", {
      code: "guideline_auth_invalid",
      expose: true,
    });
  }
}

function extractBearerToken(header: string | null): string | null {
  if (!header) return null;
  const [scheme, token] = header.split(/\s+/u);
  if (scheme?.toLowerCase() === "bearer" && token) {
    return token;
  }
  return null;
}

function timingSafeEqual(a: string, b: string) {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length) {
    return false;
  }
  let result = 0;
  for (let index = 0; index < aBytes.length; index += 1) {
    result |= (aBytes[index] ?? 0) ^ (bBytes[index] ?? 0);
  }
  return result === 0;
}

async function parseJsonBody<T extends Record<string, unknown>>(
  request: Request,
  shape: Record<
    string,
    | "string"
    | "number"
    | "boolean"
    | "array"
    | "number?"
    | "boolean?"
    | "string?"
    | "array?"
  >,
): Promise<T> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    throw new HttpError(400, "Body must be valid JSON", {
      code: "invalid_json",
      expose: true,
    });
  }
  if (!payload || typeof payload !== "object") {
    throw new HttpError(400, "Body must be a JSON object", {
      code: "invalid_body",
      expose: true,
    });
  }
  const result: Record<string, unknown> = {};
  for (const [key, type] of Object.entries(shape)) {
    const optional = type.endsWith("?");
    const base = optional ? type.slice(0, -1) : type;
    const value = (payload as Record<string, unknown>)[key];
    if (value === undefined || value === null) {
      if (!optional) {
        throw new HttpError(400, `Missing field "${key}"`, {
          code: "missing_field",
          expose: true,
        });
      }
      continue;
    }
    if (base === "string" && typeof value !== "string") {
      throw invalidField(key, "string");
    }
    if (base === "number" && typeof value !== "number") {
      throw invalidField(key, "number");
    }
    if (base === "boolean" && typeof value !== "boolean") {
      throw invalidField(key, "boolean");
    }
    if (base === "array" && !Array.isArray(value)) {
      throw invalidField(key, "array");
    }
    result[key] = value;
  }
  return result as T;
}

function invalidField(key: string, type: string) {
  return new HttpError(400, `Field "${key}" must be ${type}`, {
    code: "invalid_field",
    expose: true,
  });
}

async function loadLatestSnapshot(
  context: GuidelineRouteContext,
  patientId: string,
): Promise<SnapshotRecord | null> {
  const db = getWorkerDb(context.env);
  const records = await db
    .select()
    .from(patientContextSnapshots)
    .where(eq(patientContextSnapshots.patientId, patientId))
    .orderBy(desc(patientContextSnapshots.generatedAt))
    .limit(1);
  return records[0] ?? null;
}

async function loadAnalysisRun(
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

async function loadSecondOpinion(
  context: GuidelineRouteContext,
  patientId: string,
  guidelineId: string,
  contextHash?: string,
  questionHash: string = DEFAULT_SECOND_OPINION_HASH,
): Promise<SecondOpinionRow | null> {
  const db = getWorkerDb(context.env);
  const filters = [
    eq(secondOpinionReports.patientId, patientId),
    eq(secondOpinionReports.guidelineId, guidelineId),
    eq(secondOpinionReports.questionHash, questionHash),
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

function createGeminiClient(context: GuidelineRouteContext) {
  const apiKey = (context.env as Env & { GEMINI_API_KEY?: string })
    .GEMINI_API_KEY;
  if (!apiKey) {
    throw new HttpError(500, "GEMINI_API_KEY is not configured", {
      code: "gemini_key_missing",
    });
  }
  return new GoogleGenAI({ apiKey });
}

function resolveGuidelineContent(guidelineId: string): string | null {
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

async function createGuidelineRecommendations(
  client: GoogleGenAI,
  summary: string,
  limit: number,
): Promise<GuidelineRecommendation[]> {
  const boundedLimit = Math.max(1, Math.min(limit, 5)); // Max 5 recommendations
  const guidelineNames = Object.keys(nccnGuidelines);

  const prompt = `You are an oncology AI assistant. Based on the patient summary below, identify the top ${boundedLimit} most relevant NCCN clinical guidelines.

Patient Summary:
${summary}

Available NCCN Guidelines:
${guidelineNames.join(", ")}

Return ONLY a JSON array with the top ${boundedLimit} most relevant guidelines, ordered by relevance (most relevant first):
[
  {
    "guidelineId": "exact guideline name from the list above",
    "rationale": "brief 1-2 sentence explanation for why this guideline is relevant",
    "confidence": number between 0 and 1 (0.0 = not relevant, 1.0 = highly relevant)
  }
]

Important:
- Use exact guideline names from the list
- For multi-organ involvement (e.g., "adenocarcinoma of pancreas/stomach/duodenum"), identify the PRIMARY site and rank that guideline first
- Consider medical terminology (e.g., "pancreas" organ matches "Pancreatic Cancer" guideline)
- If patient has pancreatic adenocarcinoma (PDAC), "Pancreatic Cancer" should be the top match
- Order by clinical relevance, not alphabetically`;

  try {
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        temperature: 0.1,
        maxOutputTokens: 1024,
        responseMimeType: "application/json",
      },
    });

    const raw = getResponseText(response);
    const parsed = parseGeminiJson<GuidelineRecommendation[]>(raw);

    if (!parsed || !Array.isArray(parsed) || parsed.length === 0) {
      // Fallback to first few guidelines if LLM fails
      return guidelineNames.slice(0, boundedLimit).map((name) => ({
        guidelineId: name,
        rationale: "Unable to determine relevance from patient summary",
        confidence: 0,
      }));
    }

    // Validate and normalize the response
    const validated = parsed
      .filter((rec) => {
        return (
          rec.guidelineId &&
          typeof rec.guidelineId === "string" &&
          guidelineNames.includes(rec.guidelineId)
        );
      })
      .map((rec) => ({
        guidelineId: rec.guidelineId,
        rationale:
          typeof rec.rationale === "string" && rec.rationale.trim()
            ? rec.rationale.trim()
            : "Matched based on patient summary",
        confidence:
          typeof rec.confidence === "number" &&
          rec.confidence >= 0 &&
          rec.confidence <= 1
            ? rec.confidence
            : 0.5,
      }))
      .slice(0, boundedLimit);

    if (validated.length === 0) {
      // Fallback if no valid recommendations
      return guidelineNames.slice(0, boundedLimit).map((name) => ({
        guidelineId: name,
        rationale: "Default recommendation",
        confidence: 0,
      }));
    }

    return validated;
  } catch (error) {
    // Log error and return fallback
    console.error("Error generating guideline recommendations:", error);
    return guidelineNames.slice(0, boundedLimit).map((name) => ({
      guidelineId: name,
      rationale: "Error generating recommendations",
      confidence: 0,
    }));
  }
}

async function performGuidelineAnalysis(
  client: GoogleGenAI,
  patientSummary: string,
  guidelineId: string,
  guidelineContent: string,
): Promise<GuidelineAnalysisPayload> {
  const prompt = `You are an oncology AI assistant. Compare the patient summary against the NCCN guideline below and return structured JSON only.

Patient Summary:
${patientSummary}

Guideline Name: ${guidelineId}
Guideline Content:
${guidelineContent}

Return JSON:
{
  "overallAssessment": "compliant|partially_compliant|non_compliant|needs_attention|unable_to_assess",
  "complianceScore": 0-100 integer,
  "summary": "80-120 word concise synopsis referencing stage, therapies, biomarkers, and follow-up.",
  "recommendations": ["concrete NCCN-aligned actions, 4-8 items"],
  "gaps": ["missing workup or therapy steps, 4-8 items"],
  "education": ["patient-facing talking points, 3-6 items"]
}`;

  const response = await client.models.generateContent({
    model: MODEL_NAME,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      temperature: 0.2,
      maxOutputTokens: 1024,
      responseMimeType: "application/json",
    },
  });

  const raw = getResponseText(response);
  const parsed = parseGeminiJson<GuidelineAnalysisPayload>(raw);
  if (!parsed) {
    return {
      overallAssessment: "unable_to_assess",
      complianceScore: 0,
      summary:
        "Unable to provide a guideline-based comparison with the available information.",
      recommendations: [],
      gaps: [],
      education: [],
    };
  }

  return {
    overallAssessment: parsed.overallAssessment ?? "needs_attention",
    complianceScore: Number.isFinite(parsed.complianceScore)
      ? parsed.complianceScore
      : 0,
    summary: parsed.summary?.trim() ?? "",
    recommendations: normaliseStringArray(parsed.recommendations),
    gaps: normaliseStringArray(parsed.gaps),
    education: normaliseStringArray(parsed.education),
  };
}

async function performSecondOpinion(
  client: GoogleGenAI,
  patientSummary: string,
  analysisJson: string,
  guidelineId: string,
  questions: string[],
): Promise<SecondOpinionPayload> {
  const prompt = `You are a board-certified oncologist providing a thoughtful second opinion grounded in NCCN ${guidelineId}.

Patient Summary:
${patientSummary}

Existing Guideline Analysis (JSON):
${analysisJson}

Patient Questions:
${questions.length > 0 ? questions.join("\\n") : "No specific questions provided."}

Respond ONLY in JSON:
{
  "overview": "2 paragraph clinician-facing summary referencing NCCN alignment",
  "keyFindings": ["bullet list referencing diagnoses, staging, biomarkers"],
  "concerns": ["risks, missing workups, red flags"],
  "recommendedActions": ["next steps synced with NCCN guidance"],
  "questionsForOncologist": ["clarifying questions for upcoming visit"]
}`;

  const response = await client.models.generateContent({
    model: MODEL_NAME,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      temperature: 0.3,
      maxOutputTokens: 1024,
      responseMimeType: "application/json",
    },
  });

  const raw = getResponseText(response);
  const parsed = parseGeminiJson<SecondOpinionPayload>(raw);
  if (!parsed) {
    return {
      overview: "Unable to compose a second opinion with the provided data.",
      keyFindings: [],
      concerns: [],
      recommendedActions: [],
      questionsForOncologist: [],
    };
  }
  return {
    overview: parsed.overview ?? "",
    keyFindings: normaliseStringArray(parsed.keyFindings),
    concerns: normaliseStringArray(parsed.concerns),
    recommendedActions: normaliseStringArray(parsed.recommendedActions),
    questionsForOncologist: normaliseStringArray(parsed.questionsForOncologist),
  };
}

function normaliseStringArray(value: string[] | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => entry?.toString().trim())
    .filter((entry) => entry && entry.length > 0) as string[];
}

async function upsertAnalysisRun(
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
    summary: input.payload.summary,
    sections: JSON.stringify({
      overallAssessment: input.payload.overallAssessment,
      complianceScore: input.payload.complianceScore,
      recommendations: input.payload.recommendations,
      gaps: input.payload.gaps,
      education: input.payload.education,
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

async function runFreshAnalysis(
  context: GuidelineRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    snapshot: SnapshotRecord;
    guidelineContent: string;
  },
): Promise<GuidelineAnalysisRow> {
  const db = getWorkerDb(context.env);

  // Create pending record with initializing stage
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

  // Update to loading_context stage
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

  // Update to analyzing_compliance stage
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

async function upsertSecondOpinion(
  context: GuidelineRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    questionHash: string;
    questions: string[];
    analysis: GuidelineAnalysisRow;
    payload: SecondOpinionPayload;
    latencyMs: number;
  },
  logger: ReturnType<GuidelineRouteContext["logger"]["child"]>,
): Promise<SecondOpinionRow> {
  const db = getWorkerDb(context.env);
  const now = new Date();
  const record = {
    id: crypto.randomUUID(),
    analysisRunId: input.analysis.id,
    patientId: input.patientId,
    guidelineId: input.guidelineId,
    contextHash: input.analysis.contextHash,
    questionHash: input.questionHash,
    questions:
      input.questions.length > 0 ? JSON.stringify(input.questions) : null,
    report: JSON.stringify(input.payload),
    status: "completed" as const,
    currentStage: "completed" as const,
    model: MODEL_NAME,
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
      },
    });

  logger.info("Second opinion stored", { latencyMs: input.latencyMs });

  const stored = await loadSecondOpinion(
    context,
    input.patientId,
    input.guidelineId,
    input.analysis.contextHash,
    input.questionHash,
  );
  if (!stored) {
    throw new Error("Failed to load second opinion after upsert");
  }
  return stored;
}

function serializeAnalysis(row: GuidelineAnalysisRow) {
  return {
    id: row.id,
    patientId: row.patientId,
    guidelineId: row.guidelineId,
    contextHash: row.contextHash,
    snapshotId: row.snapshotId,
    summary: row.summary,
    sections: safeParseJson(row.sections) ?? {},
    analysis: safeParseJson(row.analysis) ?? null,
    status: row.status,
    model: row.model,
    latencyMs: row.latencyMs,
    metadata: safeParseJson(row.metadata),
    generatedAt: toIsoString(row.generatedAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

function serializeSecondOpinion(row: SecondOpinionRow) {
  return {
    id: row.id,
    analysisRunId: row.analysisRunId,
    patientId: row.patientId,
    guidelineId: row.guidelineId,
    contextHash: row.contextHash,
    questionHash: row.questionHash,
    questions: safeParseJson<string[]>(row.questions) ?? [],
    report: safeParseJson(row.report),
    status: row.status,
    model: row.model,
    latencyMs: row.latencyMs,
    metadata: safeParseJson(row.metadata),
    generatedAt: toIsoString(row.generatedAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

function safeParseJson<T = unknown>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function toIsoString(value: Date | null) {
  if (!value) return null;
  return value.toISOString();
}
