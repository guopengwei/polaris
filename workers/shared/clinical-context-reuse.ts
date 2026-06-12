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
  summary: string | null;
  analysis: string;
  generatedAt: Date;
};

export async function loadGuidelineContextSeed(input: {
  db: WorkerDb;
  patientId: string;
  contextHash: string;
  language?: string | null;
}): Promise<GuidelineContextSeed | null> {
  const filters = [
    eq(guidelineAnalysisRuns.patientId, input.patientId),
    eq(guidelineAnalysisRuns.contextHash, input.contextHash),
    eq(guidelineAnalysisRuns.status, "completed"),
    eq(guidelineAnalysisRuns.audience, "patient"),
  ];

  if (input.language) {
    filters.push(eq(guidelineAnalysisRuns.language, input.language));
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
