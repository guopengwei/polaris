import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  buildLegacyInsightArtifactsQuery,
  buildWranglerArgs,
  MAX_BACKFILL_LIMIT,
  resolveBackfillOptions,
} from "../scripts/backfill-document-insight-artifacts.mjs";

describe("document insight artifact backfill script", () => {
  it("builds a bounded local D1 query for legacy text rows", () => {
    const options = resolveBackfillOptions(["--limit=25"]);
    const query = buildLegacyInsightArtifactsQuery(options.limit);

    expect(options).toEqual({
      database: "DB",
      limit: 25,
      remote: false,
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
      database: "DB",
      limit: 100,
      remote: true,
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
    expect(readme).toContain("small batches");
    expect(readme).toContain(`maximum ${MAX_BACKFILL_LIMIT}`);
    expect(readme).toContain("document detail");
    expect(readme).toContain("molecular tumor board source loading");
  });
});
