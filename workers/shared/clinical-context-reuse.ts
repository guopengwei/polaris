import { and, desc, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  clinicalTrialMatches,
  guidelineAnalysisRuns,
} from "~/lib/database/schema";

type WorkerDb = DrizzleD1Database<typeof schema>;

export type GuidelineContextSeed = {
  analysisRunId: string;
  guidelineId: string;
  audience: "patient" | "caregiver";
  summary: string | null;
  analysis: string;
  generatedAt: Date;
};

export async function loadGuidelineContextSeed(input: {
  db: WorkerDb;
  patientId: string;
  contextHash: string;
  language?: string | null;
  audience?: "patient" | "caregiver" | null;
}): Promise<GuidelineContextSeed | null> {
  if (input.audience) {
    return loadGuidelineSeedForAudience(input, input.audience);
  }

  return (
    (await loadGuidelineSeedForAudience(input, "patient")) ??
    (await loadLatestGuidelineSeed(input))
  );
}

async function loadGuidelineSeedForAudience(
  input: {
    db: WorkerDb;
    patientId: string;
    contextHash: string;
    language?: string | null;
  },
  audience: "patient" | "caregiver",
): Promise<GuidelineContextSeed | null> {
  return loadLatestGuidelineSeed(input, audience);
}

async function loadLatestGuidelineSeed(
  input: {
    db: WorkerDb;
    patientId: string;
    contextHash: string;
    language?: string | null;
  },
  audience?: "patient" | "caregiver",
): Promise<GuidelineContextSeed | null> {
  const filters = [
    eq(guidelineAnalysisRuns.patientId, input.patientId),
    eq(guidelineAnalysisRuns.contextHash, input.contextHash),
    eq(guidelineAnalysisRuns.status, "completed"),
  ];

  if (input.language) {
    filters.push(eq(guidelineAnalysisRuns.language, input.language));
  }

  if (audience) {
    filters.push(eq(guidelineAnalysisRuns.audience, audience));
  }

  const [row] = await input.db
    .select()
    .from(guidelineAnalysisRuns)
    .where(and(...filters))
    .orderBy(desc(guidelineAnalysisRuns.generatedAt))
    .limit(1);

  if (!row) return null;

  return {
    analysisRunId: row.id,
    guidelineId: row.guidelineId,
    audience: row.audience,
    summary: row.summary,
    analysis: row.analysis,
    generatedAt: row.generatedAt,
  };
}

export async function loadTrialMatchSeed(input: {
  db: WorkerDb;
  patientId: string;
  contextHash: string;
  limit?: number;
}) {
  return input.db
    .select()
    .from(clinicalTrialMatches)
    .where(
      and(
        eq(clinicalTrialMatches.patientId, input.patientId),
        eq(clinicalTrialMatches.contextHash, input.contextHash),
      ),
    )
    .orderBy(desc(clinicalTrialMatches.rankingScore))
    .limit(input.limit ?? 10);
}
