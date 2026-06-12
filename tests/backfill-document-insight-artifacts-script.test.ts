import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  buildArtifactKey,
  buildLegacyInsightArtifactsQuery,
  buildWranglerArgs,
  MAX_BACKFILL_CONCURRENCY,
  MAX_BACKFILL_LIMIT,
  resolveBackfillOptions,
} from "../scripts/backfill-document-insight-artifacts.mjs";

describe("document insight artifact backfill script", () => {
  it("builds a bounded local D1 query for legacy text rows", () => {
    const options = resolveBackfillOptions(["--limit=25"]);
    const query = buildLegacyInsightArtifactsQuery(options.limit);

    expect(options).toEqual({
      all: false,
      bucket: "polaris-prod-storage",
      concurrency: 8,
      database: "DB",
      limit: 25,
      remote: false,
      write: false,
    });
    expect(query).toContain("FROM document_insights");
    expect(query).toContain("length(markdown) AS markdown_len");
    expect(query).toContain("length(extracted_text) AS text_len");
    expect(query).toContain(
      "markdown IS NOT NULL AND markdown_storage_key IS NULL",
    );
    expect(query).toContain(
      "extracted_text IS NOT NULL AND extracted_text_storage_key IS NULL",
    );
    expect(query).toContain("LIMIT 25");
    expect(query).not.toMatch(/\bBEGIN\b|\bCOMMIT\b/i);
  });

  it("defaults invalid limits and switches to remote when requested", () => {
    const options = resolveBackfillOptions([
      "--remote",
      "--limit=not-a-number",
    ]);

    expect(options).toEqual({
      all: false,
      bucket: "polaris-prod-storage",
      concurrency: 8,
      database: "DB",
      limit: 100,
      remote: true,
      write: false,
    });
    expect(buildWranglerArgs(options)).toEqual([
      "exec",
      "wrangler",
      "d1",
      "execute",
      "DB",
      "--remote",
      "--command",
      buildLegacyInsightArtifactsQuery(100),
    ]);
  });

  it("clamps oversized limits and rejects partially numeric values", () => {
    expect(resolveBackfillOptions(["--limit=1000000"]).limit).toBe(
      MAX_BACKFILL_LIMIT,
    );
    expect(resolveBackfillOptions(["--limit=25abc"]).limit).toBe(100);
    expect(resolveBackfillOptions(["--concurrency=100000"]).concurrency).toBe(
      MAX_BACKFILL_CONCURRENCY,
    );
    expect(resolveBackfillOptions(["--concurrency=bad"]).concurrency).toBe(8);
  });

  it("builds content queries and stable artifact keys for write mode", () => {
    const options = resolveBackfillOptions([
      "--remote",
      "--write",
      "--all",
      "--bucket=custom-bucket",
      "--concurrency=4",
      "--database=polaris-prod-db",
      "--limit=10",
    ]);
    const query = buildLegacyInsightArtifactsQuery(options.limit, {
      includeContent: true,
    });

    expect(options).toEqual({
      all: true,
      bucket: "custom-bucket",
      concurrency: 4,
      database: "polaris-prod-db",
      limit: 10,
      remote: true,
      write: true,
    });
    expect(query).toContain("markdown,");
    expect(query).toContain("extracted_text,");
    expect(query).toContain("markdown_storage_key,");
    expect(query).toContain("extracted_text_storage_key");
    expect(query).toContain("ORDER BY updated_at ASC, job_id ASC");
    expect(query).not.toMatch(/\bBEGIN\b|\bCOMMIT\b/i);
    expect(
      buildArtifactKey(
        {
          patient_id: "patient-1",
          document_id: "document-1",
          job_id: "job-1",
        },
        "md",
      ),
    ).toBe("insights/patient-1/document-1/job-1/legacy-backfill.md");
  });

  it("documents small-batch execution and post-batch verification", () => {
    const readme = readFileSync("scripts/README.md", "utf8");

    expect(readme).toContain("Document Insight Artifact Backfill");
    expect(readme).toContain(
      "node scripts/backfill-document-insight-artifacts.mjs --limit=25",
    );
    expect(readme).toContain(
      "node scripts/backfill-document-insight-artifacts.mjs --remote --limit=25",
    );
    expect(readme).toContain("--remote --write --all --limit=500");
    expect(readme).toContain("small batches");
    expect(readme).toContain(`maximum ${MAX_BACKFILL_LIMIT}`);
    expect(readme).toContain("document detail");
    expect(readme).toContain("molecular tumor board source loading");
  });
});
