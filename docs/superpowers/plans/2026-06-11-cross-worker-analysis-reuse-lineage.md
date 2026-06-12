# Cross Worker Analysis Reuse And Lineage Implementation Plan

> **Implementation status (2026-06-12):** Implemented and merged locally on
> `main` through the lineage/reuse commit series.
> Shipped pieces include the `analysis_lineage` table/helpers, guideline and
> second-opinion lineage recording, second-opinion trial-match context reuse,
> trial-matcher guideline seeding, and deep-search guideline seeding/downshift
> with lineage backfill on completed queue redelivery, the D1-safe invalidation
> query surface, molecular tumor board lineage coverage, and the first
> downstream product use of invalidation data: manual markdown review edits now
> return grouped impacted analyses for the exact edited insight. Remaining work
> is expanding selective refresh/warning behavior to additional document
> mutation flows as product needs require.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reuse completed clinical analysis across guideline, trial matching, deep search, second opinion, and molecular tumor board workers, while recording which document insights fed each analysis run.

**Architecture:** Add a small `analysis_lineage` table keyed by analysis type/run id/document insight id. Record lineage whenever a worker completes against a patient context hash or, for MTB, the exact pathology/genomics insight rows selected for the prompt and tied to the report input hash. MTB's lineage `contextHash` is a provenance grouping key only, not a patient snapshot hash for cross-worker reuse. Add shared lookup helpers that let workers seed prompts from a completed guideline analysis and existing trial matches for the same context hash without changing current per-feature caches.

**Tech Stack:** TypeScript, Drizzle ORM, Cloudflare Workers, Gemini prompts, D1 migrations, Vitest.

---

## File Structure

- Modify `app/lib/database/schema.ts`: add `analysisLineage` table and indexes.
- Create `drizzle/0032_analysis_lineage.sql`: D1 migration.
- Update `drizzle/meta/_journal.json` and add `drizzle/meta/0032_snapshot.json`.
- Create `workers/shared/analysis-lineage.ts`: document insight resolution and lineage recording helpers.
- Create `workers/shared/clinical-context-reuse.ts`: latest guideline seed and trial-match seed loaders.
- Modify `workers/guideline/persistence.ts`: record lineage for `guideline_analysis`.
- Modify `workers/second-opinion/shared.ts`: record lineage and include existing trial matches in second-opinion prompts.
- Modify `workers/trial-matcher/prompts.ts`: accept optional guideline seed text.
- Modify `workers/trial-matcher/index.ts`: load guideline seed and pass it into search-term and assessment prompts.
- Modify `workers/deep-search/index.ts` and `workers/deep-search/gemini-grounding.ts`: load guideline seed, skip or downshift broad round when a fresh seed exists, and include seed in final report prompt.
- Modify `app/lib/services/patient-context.server.ts`: expose a helper that resolves latest document insight ids for a snapshot hash.
- Modify `app/lib/services/analysis-lineage.server.ts`: expose document/insight impact queries with D1-safe chunking.
- Modify `app/lib/services/document-insights.server.ts`: return impacted analyses after manual markdown review edits.
- Modify `app/routes/api/documents.$documentId.markdown.ts`: include impacted analysis summaries in successful PATCH responses.
- Modify `workers/molecular-tumor-board/index.ts`: record lineage for completed MTB reports against selected pathology/genomics documents.
- Modify tests:
  - `tests/analysis-lineage.test.ts`
  - `tests/analysis-lineage.server.test.ts`
  - `tests/guideline.worker.runtime.test.ts`
  - `tests/molecular-tumor-board.worker.test.ts`
  - `tests/trial-matcher.worker.test.ts`
  - `tests/deep-search.citations.test.ts`
  - `tests/second-opinion.worker.runtime.test.ts`

## Task 1: Analysis Lineage Schema

**Files:**
- Modify: `app/lib/database/schema.ts`
- Create: `drizzle/0032_analysis_lineage.sql`
- Modify: `drizzle/meta/_journal.json`
- Create: `drizzle/meta/0032_snapshot.json`
- Modify: `tests/drizzle-meta.test.ts`

- [ ] **Step 1: Add lineage table to schema**

In `app/lib/database/schema.ts`, add:

```ts
export const ANALYSIS_LINEAGE_TYPES = [
  "guideline_analysis",
  "second_opinion",
  "trial_matching_job",
  "clinical_trial_match",
  "deep_search_report",
  "molecular_tumor_board",
] as const;

export const analysisLineage = sqliteTable(
  "analysis_lineage",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    analysisType: text("analysis_type", {
      enum: ANALYSIS_LINEAGE_TYPES,
    }).notNull(),
    analysisRunId: text("analysis_run_id").notNull(),
    contextHash: text("context_hash").notNull(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    documentInsightId: text("document_insight_id")
      .notNull()
      .references(() => documentInsights.jobId, { onDelete: "cascade" }),
    sourceJobId: text("source_job_id").references(
      () => documentProcessingJobs.id,
      { onDelete: "set null" },
    ),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("analysis_lineage_unique").on(
      table.analysisType,
      table.analysisRunId,
      table.documentInsightId,
    ),
    index("analysis_lineage_patient_context_idx").on(
      table.patientId,
      table.contextHash,
    ),
    index("analysis_lineage_insight_idx").on(table.documentInsightId),
  ],
);
```

- [ ] **Step 2: Add migration SQL**

Create `drizzle/0032_analysis_lineage.sql`:

```sql
CREATE TABLE `analysis_lineage` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `analysis_type` text NOT NULL,
  `analysis_run_id` text NOT NULL,
  `context_hash` text NOT NULL,
  `document_id` text NOT NULL,
  `document_insight_id` text NOT NULL,
  `source_job_id` text,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`document_insight_id`) REFERENCES `document_insights`(`job_id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`source_job_id`) REFERENCES `document_processing_jobs`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `analysis_lineage_unique`
  ON `analysis_lineage` (`analysis_type`, `analysis_run_id`, `document_insight_id`);
--> statement-breakpoint
CREATE INDEX `analysis_lineage_patient_context_idx`
  ON `analysis_lineage` (`patient_id`, `context_hash`);
--> statement-breakpoint
CREATE INDEX `analysis_lineage_insight_idx`
  ON `analysis_lineage` (`document_insight_id`);
```

Run:

```bash
pnpm exec drizzle-kit generate
```

Expected: generated metadata includes migration `0032_analysis_lineage`.

- [ ] **Step 3: Add migration test**

In `tests/drizzle-meta.test.ts`, add:

```ts
it("adds analysis lineage table", () => {
  const migration = readFileSync("drizzle/0032_analysis_lineage.sql", "utf8");

  expect(migration).toContain("CREATE TABLE `analysis_lineage`");
  expect(migration).toContain("analysis_lineage_unique");
  expect(migration).toContain("analysis_lineage_patient_context_idx");
});
```

- [ ] **Step 4: Run migration tests**

Run:

```bash
pnpm exec vitest run tests/drizzle-meta.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/lib/database/schema.ts drizzle/0032_analysis_lineage.sql drizzle/meta/_journal.json drizzle/meta/0032_snapshot.json tests/drizzle-meta.test.ts
git commit -m "feat: add analysis lineage table"
```

## Task 2: Shared Lineage And Reuse Helpers

**Files:**
- Create: `workers/shared/analysis-lineage.ts`
- Create: `workers/shared/clinical-context-reuse.ts`
- Create: `tests/analysis-lineage.test.ts`

- [ ] **Step 1: Add lineage helper tests**

Create `tests/analysis-lineage.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { parseSnapshotDocumentIds } from "@workers/shared/analysis-lineage";

describe("analysis lineage helpers", () => {
  it("parses legacy comma-separated snapshot document ids", () => {
    expect(parseSnapshotDocumentIds("doc-1, doc-2,,doc-3")).toEqual([
      "doc-1",
      "doc-2",
      "doc-3",
    ]);
  });

  it("parses structured metadata document ids before legacy text", () => {
    expect(
      parseSnapshotDocumentIds("legacy-1", {
        documentIds: ["doc-1", "doc-2"],
      }),
    ).toEqual(["doc-1", "doc-2"]);
  });
});
```

- [ ] **Step 2: Implement lineage helper**

Create `workers/shared/analysis-lineage.ts`:

```ts
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { desc, eq, inArray } from "drizzle-orm";
import {
  analysisLineage,
  documentInsights,
  patientContextSnapshots,
} from "~/lib/database/schema";
import * as schema from "~/lib/database/schema";

type WorkerDb = DrizzleD1Database<typeof schema>;

export type AnalysisLineageType =
  (typeof schema.ANALYSIS_LINEAGE_TYPES)[number];

export function parseSnapshotDocumentIds(
  legacyDocumentIds: string | null | undefined,
  metadata?: unknown,
): string[] {
  if (
    metadata &&
    typeof metadata === "object" &&
    Array.isArray((metadata as { documentIds?: unknown }).documentIds)
  ) {
    return (metadata as { documentIds: unknown[] }).documentIds.filter(
      (value): value is string => typeof value === "string" && value.length > 0,
    );
  }
  return (legacyDocumentIds ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

export async function resolveLatestInsightIdsForContext(input: {
  db: WorkerDb;
  patientId: string;
  contextHash: string;
}) {
  const [snapshot] = await input.db
    .select()
    .from(patientContextSnapshots)
    .where(eq(patientContextSnapshots.inputHash, input.contextHash))
    .limit(1);
  if (!snapshot || snapshot.patientId !== input.patientId) return [];

  const documentIds = parseSnapshotDocumentIds(
    snapshot.documentIds,
    safeParse(snapshot.metadata),
  );
  if (documentIds.length === 0) return [];

  const rows = await input.db
    .select({
      documentId: documentInsights.documentId,
      documentInsightId: documentInsights.jobId,
      sourceJobId: documentInsights.jobId,
      updatedAt: documentInsights.updatedAt,
    })
    .from(documentInsights)
    .where(inArray(documentInsights.documentId, documentIds))
    .orderBy(desc(documentInsights.updatedAt));

  const latest = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    if (!latest.has(row.documentId)) latest.set(row.documentId, row);
  }
  return [...latest.values()];
}

export async function recordAnalysisLineage(input: {
  db: WorkerDb;
  patientId: string;
  contextHash: string;
  analysisType: AnalysisLineageType;
  analysisRunId: string;
}) {
  const now = new Date();
  const insights = await resolveLatestInsightIdsForContext(input);
  if (insights.length === 0) return { inserted: 0 };

  await input.db
    .insert(analysisLineage)
    .values(
      insights.map((insight) => ({
        id: crypto.randomUUID(),
        patientId: input.patientId,
        analysisType: input.analysisType,
        analysisRunId: input.analysisRunId,
        contextHash: input.contextHash,
        documentId: insight.documentId,
        documentInsightId: insight.documentInsightId,
        sourceJobId: insight.sourceJobId,
        createdAt: now,
      })),
    )
    .onConflictDoNothing();

  return { inserted: insights.length };
}

function safeParse(value: string | null): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}
```

- [ ] **Step 3: Implement clinical context reuse helper**

Create `workers/shared/clinical-context-reuse.ts`:

```ts
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { and, desc, eq } from "drizzle-orm";
import {
  clinicalTrialMatches,
  guidelineAnalysisRuns,
} from "~/lib/database/schema";
import * as schema from "~/lib/database/schema";

type WorkerDb = DrizzleD1Database<typeof schema>;

export type GuidelineContextSeed = {
  analysisRunId: string;
  guidelineId: string;
  summary: string | null;
  analysis: string;
  generatedAt: Date | number | string;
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
```

- [ ] **Step 4: Run helper tests**

Run:

```bash
pnpm exec vitest run tests/analysis-lineage.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add workers/shared/analysis-lineage.ts workers/shared/clinical-context-reuse.ts tests/analysis-lineage.test.ts
git commit -m "feat: add analysis reuse helpers"
```

## Task 3: Record Guideline And Second-Opinion Lineage

**Files:**
- Modify: `workers/guideline/persistence.ts`
- Modify: `workers/second-opinion/shared.ts`
- Modify: `tests/guideline.worker.runtime.test.ts`
- Modify: `tests/second-opinion.worker.runtime.test.ts`

- [ ] **Step 1: Record guideline analysis lineage**

In `workers/guideline/persistence.ts`, import:

```ts
import { recordAnalysisLineage } from "@workers/shared/analysis-lineage";
```

After successful `guidelineAnalysisRuns` upsert returns the row, call:

```ts
await recordAnalysisLineage({
  db,
  patientId: row.patientId,
  contextHash: row.contextHash,
  analysisType: "guideline_analysis",
  analysisRunId: row.id,
});
```

- [ ] **Step 2: Record second opinion lineage**

In `workers/second-opinion/shared.ts`, import `recordAnalysisLineage`. After `upsertSecondOpinion` persists `row`, call:

```ts
await recordAnalysisLineage({
  db,
  patientId: row.patientId,
  contextHash: row.contextHash,
  analysisType: "second_opinion",
  analysisRunId: row.id,
});
```

- [ ] **Step 3: Add lineage assertions**

In the existing runtime tests, seed a snapshot with `documentIds`, seed latest `document_insights`, run the worker, then assert:

```ts
const lineage = await context.db.select().from(analysisLineage);
expect(lineage).toEqual([
  expect.objectContaining({
    analysisType: "guideline_analysis",
    documentInsightId: latestInsightJobId,
  }),
]);
```

Use `"second_opinion"` in the second-opinion test.

- [ ] **Step 4: Run lineage worker tests**

Run:

```bash
pnpm exec vitest run tests/guideline.worker.runtime.test.ts tests/second-opinion.worker.runtime.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add workers/guideline/persistence.ts workers/second-opinion/shared.ts tests/guideline.worker.runtime.test.ts tests/second-opinion.worker.runtime.test.ts
git commit -m "feat: record guideline and second opinion lineage"
```

## Task 4: Seed Trial Matcher From Guideline Analysis

**Files:**
- Modify: `workers/trial-matcher/prompts.ts`
- Modify: `workers/trial-matcher/index.ts`
- Modify: `tests/trial-matcher.worker.test.ts`

- [ ] **Step 1: Extend prompt builders**

In `workers/trial-matcher/prompts.ts`, add `guidelineSeed?: string | null` to `buildSearchTermsPrompt`, `buildEligibilityPrompt`, and `buildAssessmentBatchPrompt`.

Add this block after `Patient Summary` in each prompt:

```ts
${input.guidelineSeed ? `\nPrior Guideline Analysis:\n${input.guidelineSeed}\n` : ""}
```

- [ ] **Step 2: Load seed in trial matcher**

In `workers/trial-matcher/index.ts`, import:

```ts
import { loadGuidelineContextSeed } from "@workers/shared/clinical-context-reuse";
```

After snapshot load:

```ts
const guidelineSeed = await loadGuidelineContextSeed({
  db,
  patientId: message.patientId,
  contextHash: message.contextHash,
  language: message.language,
});
const guidelineSeedText = guidelineSeed
  ? [guidelineSeed.summary, guidelineSeed.analysis].filter(Boolean).join("\n\n")
  : null;
```

Pass `guidelineSeed: guidelineSeedText` into search term and assessment prompt builders.

- [ ] **Step 3: Record trial matching lineage**

After the trial matching job completes, call:

```ts
await recordAnalysisLineage({
  db,
  patientId: message.patientId,
  contextHash: message.contextHash,
  analysisType: "trial_matching_job",
  analysisRunId: message.jobId,
});
```

- [ ] **Step 4: Add prompt reuse test**

In `tests/trial-matcher.worker.test.ts`, seed a completed `guideline_analysis_runs` row for the same `contextHash`, run trial matching, and assert the Gemini mock receives a prompt containing:

```ts
expect(promptText).toContain("Prior Guideline Analysis:");
expect(promptText).toContain("guideline-supported treatment path");
```

- [ ] **Step 5: Run trial matcher tests**

Run:

```bash
pnpm exec vitest run tests/trial-matcher.worker.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add workers/trial-matcher/prompts.ts workers/trial-matcher/index.ts tests/trial-matcher.worker.test.ts
git commit -m "feat: seed trial matching from guideline analysis"
```

## Task 5: Seed Deep Search And Skip Redundant Broad Round

**Files:**
- Modify: `workers/deep-search/index.ts`
- Modify: `workers/deep-search/gemini-grounding.ts`
- Modify: `tests/deep-search.citations.test.ts`
- Create: `tests/deep-search.worker.runtime.test.ts`

- [x] **Step 1: Add guideline seed to deep-search prompt input**

In `workers/deep-search/gemini-grounding.ts`, add `guidelineSeed?: string | null` to round and final report input types. Include this text in `buildRoundPrompt` and `buildReportPrompt`:

```ts
${input.guidelineSeed ? `\nExisting Guideline Analysis:\n${input.guidelineSeed}\n` : ""}
```

- [x] **Step 2: Load guideline seed in worker**

In `workers/deep-search/index.ts`, import `loadGuidelineContextSeed` and load it after resolving `patientContext`. The guideline seed is scoped by patient, snapshot `inputHash`, and job language:

```ts
const guidelineSeed = snapshot?.inputHash
  ? await loadGuidelineContextSeed({
      db,
      patientId: message.patientId,
      contextHash: snapshot.inputHash,
      language: message.language,
    })
  : null;
const guidelineSeedText = guidelineSeed
  ? [guidelineSeed.summary, guidelineSeed.analysis].filter(Boolean).join("\n\n")
  : null;
```

The implementation bounds this seed to 6,000 characters before passing it into
round and final-report prompts.

- [x] **Step 3: Downshift broad round when seed exists**

Replace:

```ts
const ROUND_SEQUENCE: RoundIntent[] = ["broad", "deep_dive", "validation"];
```

with:

```ts
function resolveRoundSequence(hasGuidelineSeed: boolean): RoundIntent[] {
  return hasGuidelineSeed ? ["deep_dive", "validation"] : ["broad", "deep_dive", "validation"];
}
```

Use `resolveRoundSequence(Boolean(guidelineSeedText))` in `processDeepSearchTask`.
Persist `totalRounds = roundSequence.length` so seeded runs report `2/2`
progress rather than `3/3`, even if an older queue payload requested only one
round.

- [x] **Step 4: Record deep search lineage**

After final report persistence, call lineage recording against the snapshot
`inputHash`:

```ts
await recordAnalysisLineage({
  db,
  patientId: message.patientId,
  contextHash: snapshot.inputHash,
  analysisType: "deep_search_report",
  analysisRunId: message.reportId,
});
```

The production implementation wraps this in a best-effort helper and calls the
same idempotent helper when a completed queue redelivery is skipped. That keeps
lineage failures from regressing an already completed report and lets
at-least-once delivery backfill provenance without another Gemini call.

- [x] **Step 5: Add deep-search reuse tests**

In `tests/deep-search.citations.test.ts`, prompt-level tests assert guideline
context appears in grounded round and final-report prompts and that
`resolveRoundSequence(true)` returns `["deep_dive", "validation"]`.

In `tests/deep-search.worker.runtime.test.ts`, runtime tests seed guideline
analysis plus document lineage, run the worker, and assert:

- Prompt seeding happens for both grounded rounds and the final report.
- The persisted progress is `totalRounds = 2` and `currentRound = 2`.
- Exactly two `deep_search_rounds` rows are written.
- `analysis_lineage` points at the latest document insight.
- Completed queue redelivery backfills lineage idempotently without rerunning
  Gemini, including when the queue message omits optional `snapshotId` and the
  worker must resolve the persisted `patientSnapshotId`.
- Long guideline seeds are capped at 6,000 characters before prompt insertion.

- [x] **Step 6: Run deep-search tests**

Run:

```bash
pnpm exec vitest run tests/deep-search.citations.test.ts tests/deep-search.worker.runtime.test.ts tests/deep-search.constants.test.ts
```

Expected: PASS.

- [x] **Step 7: Commit**

```bash
git add workers/deep-search/index.ts workers/deep-search/gemini-grounding.ts tests/deep-search.citations.test.ts
git add tests/deep-search.worker.runtime.test.ts
git commit -m "feat: reuse guideline analysis in deep search"
```

## Task 6: Reuse Trial Matches In Second Opinion

**Files:**
- Modify: `workers/second-opinion/shared.ts`
- Modify: tests for second-opinion worker prompts

- [ ] **Step 1: Load trial matches for second opinion**

In `workers/second-opinion/shared.ts`, import:

```ts
import { loadTrialMatchSeed } from "@workers/shared/clinical-context-reuse";
```

Before generating the second opinion prompt:

```ts
const trialSeed = await loadTrialMatchSeed({
  db,
  patientId: input.patientId,
  contextHash: input.contextHash,
  limit: 8,
});
```

Format it:

```ts
const trialSeedText = trialSeed
  .map((trial) =>
    [
      `${trial.nctId}: ${trial.trialTitle}`,
      `Decision: ${trial.decision}`,
      `Score: ${trial.rankingScore}`,
      trial.rationale ? `Rationale: ${trial.rationale}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
  )
  .join("\n\n");
```

Add it to the prompt where the worker currently asks Gemini to produce trial suggestions:

```ts
Existing Polaris Trial Matches:
${trialSeedText || "No existing trial matches for this context hash."}
```

- [ ] **Step 2: Make prompt instruction reuse explicit**

Add a prompt rule:

```text
Use Existing Polaris Trial Matches for the clinical trials section when present. Do not invent trial identifiers that are absent from the patient context or search-grounded evidence.
```

- [ ] **Step 3: Test second-opinion trial reuse**

Seed two `clinical_trial_matches` rows for the same `contextHash`, run second opinion, and assert the prompt contains both NCT IDs and does not contain the old instruction that asks Gemini to invent trial suggestions.

- [ ] **Step 4: Run second-opinion tests**

Run:

```bash
pnpm exec vitest run tests/second-opinion.worker.runtime.test.ts tests/second-opinion-report.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add workers/second-opinion/shared.ts tests/second-opinion.worker.runtime.test.ts tests/second-opinion-report.test.ts
git commit -m "feat: reuse trial matches in second opinion"
```

## Task 7: Invalidation Query Surface

**Files:**
- Create: `app/lib/services/analysis-lineage.server.ts`
- Create: `tests/analysis-lineage.server.test.ts`

- [x] **Step 1: Add server helper for impacted analyses**

Implemented in `app/lib/services/analysis-lineage.server.ts`.
The shipped helper returns `documentId`, de-duplicates insight ids, and chunks
`IN` filters in batches of 90 so callers do not exceed D1 parameter limits.

- [x] **Step 2: Add invalidation query tests**

`tests/analysis-lineage.server.test.ts` covers document lookup, insight lookup,
empty inputs, duplicate insight ids, and chunking with a low test D1 parameter
limit.

- [x] **Step 3: Run invalidation tests**

Run:

```bash
pnpm exec vitest run tests/analysis-lineage.server.test.ts
```

Expected: PASS.

- [x] **Step 4: Commit**

```bash
git add app/lib/services/analysis-lineage.server.ts tests/analysis-lineage.server.test.ts
git commit -m "feat: query analysis lineage invalidation"
```

## Task 8: Record Molecular Tumor Board Lineage

**Files:**
- Modify: `workers/shared/analysis-lineage.ts`
- Modify: `workers/molecular-tumor-board/index.ts`
- Modify: `workers/molecular-tumor-board/sources.ts`
- Modify: `workers/molecular-tumor-board/types.ts`
- Modify: `tests/molecular-tumor-board.worker.test.ts`

- [x] **Step 1: Add explicit-source lineage helpers**

Added `resolveLatestInsightIdsForDocuments` and
`recordAnalysisLineageForDocuments` to `workers/shared/analysis-lineage.ts`.
The helper scopes by patient id, de-duplicates document ids, selects the latest
insight per document using the same `updatedAt`, `createdAt`, and `jobId`
tie-breakers as the context-hash helper, and inserts idempotent
`analysis_lineage` rows with `onConflictDoNothing()`.
Added `recordAnalysisLineageForInsights` for workers that already captured the
exact insight IDs used for generation and must not re-resolve "latest" at
completion time.

- [x] **Step 2: Record MTB lineage from prompt-selected insight rows**

`workers/molecular-tumor-board/sources.ts` now carries the selected
`documentInsightId`/`sourceJobId` with each source document. The worker records
those exact rows, not a completion-time "latest" lookup, so provenance remains
correct if a newer insight arrives while Gemini/quality correction is running.
The write uses the report `idempotencyKey`/`inputHash` as the lineage
`contextHash`. That hash is not a patient snapshot hash and must not seed
cross-worker reuse. The best-effort write is scheduled with `waitUntil` after
payment finalization and PDF enqueue; failures are logged and do not regress
completed report state or downstream delivery. No D1 transaction semantics are
assumed.

- [x] **Step 3: Add MTB lineage assertions**

`tests/molecular-tumor-board.worker.test.ts` extends the latest-insight test to
insert a newer pathology insight after the prompt is built but before Gemini
returns, then asserts completed MTB reports write lineage rows for the same
selected pathology and genomics insight revisions used in the prompt.

- [x] **Step 4: Run MTB lineage tests**

Run:

```bash
pnpm exec vitest run tests/molecular-tumor-board.worker.test.ts tests/analysis-lineage.test.ts tests/analysis-lineage.server.test.ts
```

Expected: PASS.

## Task 9: Surface Manual-Review Invalidation

**Files:**
- Modify: `app/lib/services/analysis-lineage.server.ts`
- Modify: `app/lib/services/document-insights.server.ts`
- Modify: `app/routes/api/documents.$documentId.markdown.ts`
- Modify: `app/types/documents.ts`
- Modify: `tests/analysis-lineage.server.test.ts`
- Modify: `tests/document-insights.server.test.ts`
- Modify: `tests/api.documents.markdown.test.ts`

- [x] **Step 1: Group impacted lineage rows by analysis run**

`summarizeImpactedAnalysisRuns` groups duplicate lineage rows by
`patientId/contextHash/analysisType/analysisRunId` and preserves first-seen
document and insight ids. This keeps API responses stable when a run was fed by
multiple documents or duplicate lineage rows are present.

- [x] **Step 2: Return impacted analyses from manual markdown edits**

`updateDocumentMarkdown` now queries lineage by the exact selected
`documentInsights.jobId` before mutation side effects and returns
`impactedAnalyses` plus `impactedAnalysisCount`. The query is read-only and does
not rely on D1 transaction semantics. Snapshotting the impact set before the
edit prevents newly completed analyses that used the reviewed content from
being reported as stale.

- [x] **Step 3: Surface the impact payload from the PATCH route**

`app/routes/api/documents.$documentId.markdown.ts` includes the impact payload
in successful `PATCH` responses so document review UI can selectively refresh
or warn about affected analyses without invalidating unrelated contexts.

- [x] **Step 4: Run focused invalidation tests**

Run:

```bash
pnpm exec vitest run tests/analysis-lineage.server.test.ts tests/api.documents.markdown.test.ts tests/document-insights.server.test.ts
```

Expected: PASS.

## Final Verification

- [ ] Run:

```bash
pnpm exec vitest run tests/drizzle-meta.test.ts tests/analysis-lineage.test.ts tests/analysis-lineage.server.test.ts tests/guideline.worker.runtime.test.ts tests/trial-matcher.worker.test.ts tests/deep-search.citations.test.ts tests/deep-search.worker.runtime.test.ts tests/second-opinion.worker.runtime.test.ts tests/second-opinion-report.test.ts tests/molecular-tumor-board.worker.test.ts
pnpm lint
```

Expected: all commands pass.
