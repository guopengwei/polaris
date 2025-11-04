import { eq } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { guidelineAssessments } from "~/lib/database/schema";

type GuidelineAssessmentRecord = typeof guidelineAssessments.$inferSelect;

export type GuidelineAssessment = {
  id: string;
  guidelineName: string;
  complianceScore: number | null;
  overallAssessment: string | null;
  summary: string | null;
  recommendations: string[];
  gaps: string[];
  education: string[];
  analyzedAt: string;
  contextHash: string;
};

export type GuidelineSummaryStats = {
  total: number;
  averageScore: number | null;
  compliantCount: number;
  partialCount: number;
  needsAttentionCount: number;
};

const ASSESSMENT_TO_BUCKET: Record<
  string,
  "compliant" | "partial" | "attention"
> = {
  compliant: "compliant",
  fully_compliant: "compliant",
  partially_compliant: "partial",
  partial: "partial",
  needs_attention: "attention",
  not_compliant: "attention",
};

export async function getGuidelineAssessments(
  patientId: string,
): Promise<GuidelineAssessment[]> {
  const rows = await db.query.guidelineAssessments.findMany({
    where: eq(guidelineAssessments.patientId, patientId),
    orderBy: (assessment, { desc: orderDesc }) => [
      orderDesc(assessment.analyzedAt),
      orderDesc(assessment.createdAt),
    ],
  });

  return rows.map(normalizeAssessment);
}

export function computeGuidelineStats(
  assessments: GuidelineAssessment[],
): GuidelineSummaryStats {
  if (assessments.length === 0) {
    return {
      total: 0,
      averageScore: null,
      compliantCount: 0,
      partialCount: 0,
      needsAttentionCount: 0,
    };
  }

  let totalScore = 0;
  let scoringCount = 0;
  let compliantCount = 0;
  let partialCount = 0;
  let needsAttentionCount = 0;

  for (const assessment of assessments) {
    if (typeof assessment.complianceScore === "number") {
      totalScore += assessment.complianceScore;
      scoringCount += 1;
    }

    const key =
      assessment.overallAssessment?.toLowerCase() ?? "needs_attention";
    const bucket = ASSESSMENT_TO_BUCKET[key] ?? "attention";
    if (bucket === "compliant") {
      compliantCount += 1;
    } else if (bucket === "partial") {
      partialCount += 1;
    } else {
      needsAttentionCount += 1;
    }
  }

  return {
    total: assessments.length,
    averageScore:
      scoringCount > 0 ? Math.round(totalScore / scoringCount) : null,
    compliantCount,
    partialCount,
    needsAttentionCount,
  };
}

function normalizeAssessment(
  row: GuidelineAssessmentRecord,
): GuidelineAssessment {
  return {
    id: row.id,
    guidelineName: row.guidelineName,
    complianceScore: row.complianceScore ?? null,
    overallAssessment: row.overallAssessment ?? null,
    summary: row.summary ?? null,
    recommendations: coerceToArray(row.recommendations),
    gaps: coerceToArray(row.gaps),
    education: coerceToArray(row.education),
    analyzedAt: toIsoString(row.analyzedAt),
    contextHash: row.contextHash,
  };
}

function coerceToArray(value: string | null | undefined): string[] {
  if (!value) return [];
  const trimmed = value.trim();
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((entry) => String(entry));
      }
    } catch {
      // fall through to string fallback
    }
  }
  return trimmed
    .split(/\r?\n|;|•|-/)
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0);
}

function toIsoString(input: number | Date | null | undefined) {
  if (input instanceof Date) return input.toISOString();
  if (typeof input === "number") {
    const millis = input < 1_000_000_000_000 ? input * 1000 : input;
    return new Date(millis).toISOString();
  }
  return new Date().toISOString();
}
