import { GoogleGenAI } from "@google/genai";
import { and, desc, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  documentInsights,
  guidelineAssessments,
  patientContextSnapshots,
  patientSelfReports,
} from "~/lib/database/schema";
import { parseGeminiJson } from "~/lib/gemini/parse-json";
import { getResponseText } from "~/lib/gemini/response";
import nccnGuidelines from "../../../config/nccn.json";

type Schema = typeof import("~/lib/database/schema");
export type PolarisDb = DrizzleD1Database<Schema>;

type Logger = {
  info?(message: string, meta?: Record<string, unknown>): void;
  warn?(message: string, meta?: Record<string, unknown>): void;
  error?(message: string, meta?: Record<string, unknown>): void;
};

type GuidelineAnalysisOptions = {
  db: PolarisDb;
  patientId: string;
  apiKey: string;
  force?: boolean;
  logger?: Logger;
};

type GuidelineIdentification = {
  guidelineName: string | null;
  rationale: string;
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

type ContextSnapshot = {
  summary: string;
  documentIds: string[];
  hash: string;
};

const MODEL_NAME = "gemini-2.5-flash";
const guidelineLibrary = nccnGuidelines as Record<string, unknown>;

export async function runGuidelineAnalysis(
  options: GuidelineAnalysisOptions,
): Promise<boolean> {
  const logger = options.logger;
  const context = await buildPatientContext(options.db, options.patientId);
  if (!context) {
    logger?.info?.(
      "Skipping guideline analysis; no patient context available",
      {
        patientId: options.patientId,
      },
    );
    return false;
  }

  const existing = await options.db
    .select({ id: guidelineAssessments.id })
    .from(guidelineAssessments)
    .where(
      and(
        eq(guidelineAssessments.patientId, options.patientId),
        eq(guidelineAssessments.contextHash, context.hash),
      ),
    )
    .limit(1);
  if (existing.length > 0 && !options.force) {
    logger?.info?.("Guideline analysis already up to date", {
      patientId: options.patientId,
    });
    return false;
  }

  const client = new GoogleGenAI({ apiKey: options.apiKey });
  const identification = await identifyGuideline(client, context.summary);
  const guidelineName =
    identification.guidelineName ?? "Unmatched NCCN Guideline";

  const now = new Date();
  let analysis: GuidelineAnalysisPayload | null = null;
  if (identification.guidelineName) {
    const guidelineContent =
      resolveGuidelineContent(identification.guidelineName) ?? "";
    analysis = await performGuidelineAnalysis(
      client,
      context.summary,
      identification.guidelineName,
      guidelineContent,
    );
  } else {
    analysis = {
      overallAssessment: "unable_to_assess",
      complianceScore: 0,
      summary: identification.rationale,
      recommendations: [],
      gaps: [],
      education: [],
    };
  }

  await upsertContextSnapshot(options.db, options.patientId, context, now);

  await options.db
    .insert(guidelineAssessments)
    .values({
      id: crypto.randomUUID(),
      patientId: options.patientId,
      guidelineName,
      complianceScore: Math.max(
        0,
        Math.min(100, Math.round(analysis.complianceScore)),
      ),
      overallAssessment: analysis.overallAssessment,
      summary: analysis.summary,
      recommendations: JSON.stringify(analysis.recommendations),
      gaps: JSON.stringify(analysis.gaps),
      education: JSON.stringify(analysis.education),
      contextHash: context.hash,
      analyzedAt: now,
      createdAt: now,
    })
    .onConflictDoUpdate({
      target: [
        guidelineAssessments.patientId,
        guidelineAssessments.guidelineName,
        guidelineAssessments.contextHash,
      ],
      set: {
        complianceScore: Math.max(
          0,
          Math.min(100, Math.round(analysis.complianceScore)),
        ),
        overallAssessment: analysis.overallAssessment,
        summary: analysis.summary,
        recommendations: JSON.stringify(analysis.recommendations),
        gaps: JSON.stringify(analysis.gaps),
        education: JSON.stringify(analysis.education),
        analyzedAt: now,
      },
    });

  logger?.info?.("Guideline analysis stored", {
    patientId: options.patientId,
    guidelineName,
  });
  return true;
}

function resolveGuidelineContent(name: string): string | null {
  const entry = guidelineLibrary[name];
  if (!entry) {
    return null;
  }
  if (typeof entry === "string") {
    return entry;
  }
  try {
    return JSON.stringify(entry).slice(0, 15_000);
  } catch {
    return null;
  }
}

async function buildPatientContext(
  db: PolarisDb,
  patientId: string,
): Promise<ContextSnapshot | null> {
  const insights = await db
    .select({
      documentId: documentInsights.documentId,
      summary: documentInsights.summary,
      updatedAt: documentInsights.updatedAt,
    })
    .from(documentInsights)
    .where(eq(documentInsights.patientId, patientId))
    .orderBy(desc(documentInsights.updatedAt))
    .limit(25);

  const reports = await db
    .select({
      recordedAt: patientSelfReports.recordedAt,
      category: patientSelfReports.category,
      symptom: patientSelfReports.symptom,
      severity: patientSelfReports.severity,
      notes: patientSelfReports.notes,
    })
    .from(patientSelfReports)
    .where(eq(patientSelfReports.patientId, patientId))
    .orderBy(desc(patientSelfReports.recordedAt))
    .limit(25);

  const summaryParts: string[] = [];
  const documentIds: string[] = [];

  insights.forEach((insight, index) => {
    if (!insight.summary) return;
    summaryParts.push(
      `Document ${index + 1}: ${insight.summary.replace(/\s+/g, " ").trim()}`,
    );
    documentIds.push(insight.documentId);
  });

  if (reports.length > 0) {
    summaryParts.push("\nRecent self-reports:");
    reports.forEach((report) => {
      const time =
        typeof report.recordedAt === "string"
          ? report.recordedAt
          : report.recordedAt
            ? new Date(report.recordedAt).toISOString()
            : "unknown date";
      const body = [
        report.category ?? "symptom",
        report.symptom ?? "",
        report.severity ? `severity ${report.severity}` : "",
        report.notes ?? "",
      ]
        .filter(Boolean)
        .join(" - ");
      summaryParts.push(`- ${time}: ${body}`);
    });
  }

  if (summaryParts.length === 0) {
    return null;
  }

  const summary = summaryParts.join("\n").slice(0, 18_000);
  const hash = await sha256Hex(summary);
  return { summary, documentIds, hash };
}

async function identifyGuideline(
  client: GoogleGenAI,
  patientSummary: string,
): Promise<GuidelineIdentification> {
  const guidelineList = Object.keys(nccnGuidelines).join(", ");
  const prompt = `You are an oncology AI assistant. Based on the patient summary below, pick the single most applicable NCCN guideline from the provided list.

Patient Summary:
${patientSummary}

Guideline Options:
${guidelineList}

Return ONLY JSON:
{
  "guidelineName": "exact name from the options, or null if none match",
  "rationale": "brief explanation"
}`;

  const response = await client.models.generateContent({
    model: MODEL_NAME,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      temperature: 0.1,
      maxOutputTokens: 512,
      responseMimeType: "application/json",
    },
  });

  const rawText = getResponseText(response);
  const parsed = parseGeminiJson<{
    guidelineName?: string | null;
    rationale?: string;
  }>(rawText);

  if (!parsed) {
    return {
      guidelineName: null,
      rationale: "Unable to determine a matching guideline.",
    };
  }

  const trimmed = parsed.guidelineName?.trim();
  return {
    guidelineName:
      trimmed && Object.hasOwn(nccnGuidelines, trimmed) ? trimmed : null,
    rationale:
      parsed.rationale?.trim() ??
      "Unable to determine a matching guideline with the available data.",
  };
}

async function performGuidelineAnalysis(
  client: GoogleGenAI,
  patientSummary: string,
  guidelineName: string,
  guidelineContent: string,
): Promise<GuidelineAnalysisPayload> {
  const prompt = `Compare this patient's care against the NCCN guideline and return JSON with thorough analysis.

Patient Summary:
${patientSummary}

Guideline: ${guidelineName}
Guideline Content:
${guidelineContent}

Return ONLY JSON:
{
  "overallAssessment": "compliant|partially_compliant|non_compliant|needs_attention|unable_to_assess",
  "complianceScore": 0-100,
  "summary": "4-5 sentence overview referencing staging, treatments, biomarkers, and surveillance.",
  "recommendations": ["actionable NCCN-aligned steps (5-10 items)"],
  "gaps": ["missing workup, treatments, or documentation (5-10 items)"],
  "education": ["patient-facing guidance (5-10 items)"]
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

  const rawText = getResponseText(response);
  const parsed = parseGeminiJson<GuidelineAnalysisPayload>(rawText);

  if (!parsed) {
    return {
      overallAssessment: "unable_to_assess",
      complianceScore: 0,
      summary:
        "Unable to generate a guideline analysis from the provided data.",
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

async function upsertContextSnapshot(
  db: PolarisDb,
  patientId: string,
  context: ContextSnapshot,
  generatedAt: Date,
) {
  await db
    .insert(patientContextSnapshots)
    .values({
      id: crypto.randomUUID(),
      patientId,
      snapshotLevel: "guideline_v1",
      inputHash: context.hash,
      documentIds: JSON.stringify(context.documentIds),
      documentCount: context.documentIds.length,
      summary: context.summary,
      metadata: JSON.stringify({ source: "guideline_analysis" }),
      tokenCount: Math.floor(context.summary.length / 4),
      generatedAt,
      lastAccessedAt: generatedAt,
      createdAt: generatedAt,
    })
    .onConflictDoUpdate({
      target: [
        patientContextSnapshots.patientId,
        patientContextSnapshots.snapshotLevel,
        patientContextSnapshots.inputHash,
      ],
      set: {
        summary: context.summary,
        documentIds: JSON.stringify(context.documentIds),
        documentCount: context.documentIds.length,
        tokenCount: Math.floor(context.summary.length / 4),
        lastAccessedAt: generatedAt,
      },
    });
}

function normaliseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((entry) =>
      typeof entry === "string" ? entry.trim() : String(entry ?? "").trim(),
    )
    .filter((entry) => entry.length > 0);
}
