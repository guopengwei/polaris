import { describe, expect, it, vi } from "vitest";

import {
  buildAuditSql,
  buildWranglerD1Args as buildAuditWranglerD1Args,
  classifyDerivedDate,
  escapeSqlString,
  parseEmailList,
  resolveAuditOptions,
} from "../scripts/audit-document-date-provenance.mjs";
import {
  buildWranglerD1Args as buildBackfillWranglerD1Args,
  buildBiomarkerUpdateSql,
  buildCandidateSql,
  buildTimelineUpdateSql,
  resolveBackfillOptions,
  runBackfill,
  summarizeBackfillPlan,
} from "../scripts/backfill-document-date-provenance.mjs";

describe("document date provenance scripts", () => {
  it("classifies upload-date fallback rows as low confidence", () => {
    expect(
      classifyDerivedDate({
        documentDate: null,
        rowDate: "2026-03-09",
        uploadDate: "2026-03-09",
      }),
    ).toEqual({ source: "upload_date", confidence: "low" });
  });

  it("classifies rows matching the document date as high confidence", () => {
    expect(
      classifyDerivedDate({
        documentDate: "2025-02-17",
        documentDateSource: "manual",
        documentDateConfidence: "high",
        rowDate: "2025-02-17",
        uploadDate: "2026-03-18",
      }),
    ).toEqual({ source: "document_date", confidence: "high" });
  });

  it("classifies legacy null-provenance document-date matches as high confidence", () => {
    expect(
      classifyDerivedDate({
        documentDate: "2025-02-17",
        documentDateSource: null,
        documentDateConfidence: null,
        rowDate: "2025-02-17",
        uploadDate: "2026-03-18",
        currentSource: null,
        currentConfidence: null,
      }),
    ).toEqual({ source: "document_date", confidence: "high" });

    expect(
      classifyDerivedDate({
        documentDate: "2025-02-17",
        documentDateSource: "legacy_unknown",
        documentDateConfidence: "unknown",
        rowDate: "2025-02-17",
        uploadDate: "2026-03-18",
        currentSource: "legacy_unknown",
        currentConfidence: "unknown",
      }),
    ).toEqual({ source: "document_date", confidence: "high" });
  });

  it("keeps child rows low confidence when the document date came from upload date", () => {
    expect(
      classifyDerivedDate({
        documentDate: "2026-03-09",
        documentDateSource: "upload_date",
        documentDateConfidence: "low",
        rowDate: "2026-03-09",
        uploadDate: "2026-03-09",
      }),
    ).toEqual({ source: "upload_date", confidence: "low" });

    expect(
      summarizeBackfillPlan([
        {
          row_kind: "timeline",
          row_id: "timeline-upload-document-date",
          document_date: "2026-03-09",
          document_date_source: "upload_date",
          document_date_confidence: "low",
          row_date: "2026-03-09",
          upload_date: "2026-03-09",
          current_source: "legacy_unknown",
          current_confidence: "unknown",
        },
      ]),
    ).toMatchObject({
      total: 1,
      bySource: { upload_date: 1 },
      byConfidence: { low: 1 },
      items: [
        {
          source: "upload_date",
          confidence: "low",
        },
      ],
    });
  });

  it("preserves manual high-confidence rows", () => {
    expect(
      classifyDerivedDate({
        documentDate: "2025-02-17",
        rowDate: "2026-03-18",
        uploadDate: "2026-03-18",
        currentSource: "manual",
        currentConfidence: "high",
      }),
    ).toEqual({ source: "manual", confidence: "high" });
  });

  it("preserves explicit entry-date provenance", () => {
    expect(
      classifyDerivedDate({
        documentDate: "2025-02-17",
        rowDate: "2026-03-18",
        uploadDate: "2026-03-18",
        currentSource: "entry_date",
        currentConfidence: "high",
      }),
    ).toEqual({ source: "entry_date", confidence: "high" });

    expect(
      summarizeBackfillPlan([
        {
          row_kind: "timeline",
          row_id: "timeline-entry-date",
          document_date: "2025-02-17",
          row_date: "2026-03-18",
          upload_date: "2026-03-18",
          current_source: "entry_date",
          current_confidence: "high",
        },
      ]),
    ).toMatchObject({
      total: 0,
      bySource: {},
      byConfidence: {},
    });
  });

  it("preserves explicit title-date provenance", () => {
    expect(
      classifyDerivedDate({
        documentDate: "2025-02-17",
        rowDate: "2026-03-18",
        uploadDate: "2026-03-18",
        currentSource: "title_date",
        currentConfidence: "medium",
      }),
    ).toEqual({ source: "title_date", confidence: "medium" });

    expect(
      summarizeBackfillPlan([
        {
          row_kind: "biomarker",
          row_id: "biomarker-title-date",
          document_date: "2025-02-17",
          row_date: "2026-03-18",
          upload_date: "2026-03-18",
          current_source: "title_date",
          current_confidence: "medium",
        },
      ]),
    ).toMatchObject({
      total: 0,
      bySource: {},
      byConfidence: {},
    });
  });

  it("does not promote ambiguous rows with generic manual audit evidence", () => {
    expect(
      classifyDerivedDate({
        documentDate: "2025-02-17",
        rowDate: "2026-03-18",
        uploadDate: "2026-03-19",
        currentSource: "legacy_unknown",
        currentConfidence: "unknown",
        hasManualAudit: true,
      }),
    ).toEqual({ source: "legacy_unknown", confidence: "unknown" });

    expect(
      summarizeBackfillPlan([
        {
          row_kind: "timeline",
          row_id: "timeline-legacy",
          document_date: "2025-02-17",
          row_date: "2026-03-18",
          upload_date: "2026-03-19",
          current_source: "legacy_unknown",
          current_confidence: "unknown",
          has_manual_audit: 1,
        },
      ]),
    ).toMatchObject({
      total: 0,
      bySource: {},
      byConfidence: {},
    });
  });

  it("classifies ambiguous rows as legacy unknown", () => {
    expect(
      classifyDerivedDate({
        documentDate: "2025-02-17",
        rowDate: "2026-03-18",
        uploadDate: "2026-03-19",
      }),
    ).toEqual({ source: "legacy_unknown", confidence: "unknown" });
  });

  it("escapes SQL string values and parses email lists", () => {
    expect(parseEmailList(" tp53info@yahoo.com,Teran3@Yahoo.com ,,")).toEqual([
      "tp53info@yahoo.com",
      "teran3@yahoo.com",
    ]);
    expect(escapeSqlString("owner'o@example.com")).toBe(
      "'owner''o@example.com'",
    );
  });

  it("builds read-only account-scoped audit SQL", () => {
    const sql = buildAuditSql(["owner'o@example.com", "teran3@yahoo.com"]);

    expect(sql).toContain("WITH account_patients AS");
    expect(sql).toContain("proxy_owner_id");
    expect(sql).toContain("lower(p.email)");
    expect(sql).toContain("lower(owner.email)");
    expect(sql).toContain("'owner''o@example.com'");
    expect(sql).toContain("GROUP BY owner_email, patient_id");
    expect(sql).toContain("source");
    expect(sql).toContain("confidence");
    expect(sql).not.toMatch(/\bUPDATE\b|\bINSERT\b|\bDELETE\b|\bDROP\b/i);
  });

  it("builds candidate SQL and idempotent row updates", () => {
    const candidateSql = buildCandidateSql(["tp53info@yahoo.com"]);
    const timelineSql = buildTimelineUpdateSql({
      id: "timeline'1",
      patientId: "patient'1",
      documentId: "doc'1",
      rowDate: "2026-03-09",
      currentSource: "legacy_unknown",
      currentConfidence: "unknown",
      source: "upload_date",
      confidence: "low",
    });
    const biomarkerSql = buildBiomarkerUpdateSql({
      id: "bio'1",
      patientId: "patient'2",
      documentId: "doc'2",
      rowDate: "2025-02-17",
      currentSource: "upload_date",
      currentConfidence: "low",
      source: "document_date",
      confidence: "high",
    });

    expect(candidateSql).toContain("timeline_events");
    expect(candidateSql).toContain("biomarker_results");
    expect(candidateSql).toContain("'document' AS row_kind");
    expect(candidateSql).toContain("FROM documents d");
    expect(candidateSql).toContain(
      "INNER JOIN documents d ON d.id = t.document_id AND d.patient_id = t.patient_id",
    );
    expect(candidateSql).toContain(
      "INNER JOIN documents d ON d.id = b.document_id AND d.patient_id = b.patient_id",
    );
    expect(candidateSql).toContain("d.document_date_source");
    expect(candidateSql).toContain("d.document_date_confidence");
    expect(candidateSql).toContain("date(d.uploaded_at, 'unixepoch')");
    expect(candidateSql).not.toMatch(/\bUPDATE\b/i);
    expect(timelineSql).toContain("UPDATE timeline_events");
    expect(timelineSql).toContain("WHERE id = 'timeline''1'");
    expect(timelineSql).toContain("AND patient_id = 'patient''1'");
    expect(timelineSql).toContain("AND document_id = 'doc''1'");
    expect(timelineSql).toContain("AND event_date IS '2026-03-09'");
    expect(timelineSql).toContain("AND event_date_source IS 'legacy_unknown'");
    expect(timelineSql).toContain("AND event_date_confidence IS 'unknown'");
    expect(timelineSql).toContain("event_date_source IS NOT 'upload_date'");
    expect(biomarkerSql).toContain("UPDATE biomarker_results");
    expect(biomarkerSql).toContain("WHERE id = 'bio''1'");
    expect(biomarkerSql).toContain("AND patient_id = 'patient''2'");
    expect(biomarkerSql).toContain("AND document_id = 'doc''2'");
    expect(biomarkerSql).toContain("AND observed_at IS '2025-02-17'");
    expect(biomarkerSql).toContain("AND observed_at_source IS 'upload_date'");
    expect(biomarkerSql).toContain("AND observed_at_confidence IS 'low'");
    expect(biomarkerSql).toContain("observed_at_confidence IS NOT 'high'");
  });

  it("generates guarded document-level provenance updates", () => {
    const plan = summarizeBackfillPlan([
      {
        row_kind: "document",
        row_id: "doc'upload",
        patient_id: "patient'upload",
        document_id: "doc'upload",
        document_title: "Uploaded report",
        document_date: "2026-03-09",
        document_date_source: null,
        document_date_confidence: null,
        upload_date: "2026-03-09",
        row_date: "2026-03-09",
        current_source: null,
        current_confidence: null,
      },
      {
        row_kind: "document",
        row_id: "doc-manual",
        patient_id: "patient-manual",
        document_id: "doc-manual",
        document_title: "Manual report",
        document_date: "2025-02-17",
        document_date_source: "manual",
        document_date_confidence: "high",
        upload_date: "2026-03-09",
        row_date: "2025-02-17",
        current_source: "manual",
        current_confidence: "high",
      },
    ]);

    expect(plan).toMatchObject({
      total: 1,
      byRowKind: { document: 1 },
      bySource: { document_date: 1 },
      byConfidence: { high: 1 },
    });

    const sql = plan.items[0]?.sql ?? "";
    expect(sql).toContain("UPDATE documents");
    expect(sql).toContain("WHERE id = 'doc''upload'");
    expect(sql).toContain("AND patient_id = 'patient''upload'");
    expect(sql).toContain("AND document_date IS '2026-03-09'");
    expect(sql).toContain("AND document_date_source IS NULL");
    expect(sql).toContain("AND document_date_confidence IS NULL");
    expect(sql).toMatch(
      /CASE[\s\S]*date\(uploaded_at \/ 1000, 'unixepoch'\)[\s\S]*date\(uploaded_at, 'unixepoch'\)[\s\S]*END[\s\n]*\) IS '2026-03-09'/,
    );
    expect(sql).toContain("document_date_source IS NOT 'document_date'");
    expect(
      plan.items.map((item: { documentId: string }) => item.documentId),
    ).not.toContain("doc-manual");
  });

  it("classifies unclassified document rows with document dates as high confidence", () => {
    const plan = summarizeBackfillPlan([
      {
        row_kind: "document",
        row_id: "doc-legacy-different",
        patient_id: "patient-legacy-different",
        document_id: "doc-legacy-different",
        document_title: "Legacy report",
        document_date: "2025-02-17",
        document_date_source: null,
        document_date_confidence: null,
        upload_date: "2026-03-09",
        row_date: "2025-02-17",
        current_source: null,
        current_confidence: null,
      },
      {
        row_kind: "document",
        row_id: "doc-legacy-equal-upload",
        patient_id: "patient-legacy-equal-upload",
        document_id: "doc-legacy-equal-upload",
        document_title: "Uploaded report",
        document_date: "2026-03-09",
        document_date_source: "legacy_unknown",
        document_date_confidence: "unknown",
        upload_date: "2026-03-09",
        row_date: "2026-03-09",
        current_source: "legacy_unknown",
        current_confidence: "unknown",
      },
      {
        row_kind: "document",
        row_id: "doc-manual-high",
        patient_id: "patient-manual-high",
        document_id: "doc-manual-high",
        document_title: "Manual report",
        document_date: "2025-02-17",
        document_date_source: "manual",
        document_date_confidence: "high",
        upload_date: "2026-03-09",
        row_date: "2025-02-17",
        current_source: "manual",
        current_confidence: "high",
      },
    ]);

    expect(plan).toMatchObject({
      total: 2,
      byRowKind: { document: 2 },
      bySource: { document_date: 2 },
      byConfidence: { high: 2 },
    });
    expect(plan.items).toHaveLength(2);
    expect(plan.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          documentId: "doc-legacy-different",
          source: "document_date",
          confidence: "high",
        }),
        expect.objectContaining({
          documentId: "doc-legacy-equal-upload",
          source: "document_date",
          confidence: "high",
        }),
      ]),
    );
    expect(
      plan.items.some((item: { sql: string }) =>
        item.sql.includes("doc-manual-high"),
      ),
    ).toBe(false);
  });

  it("guards update SQL with the parent document snapshot", () => {
    const plan = summarizeBackfillPlan([
      {
        row_kind: "timeline",
        row_id: "timeline-stale-parent",
        patient_id: "patient'parent",
        document_id: "document'parent",
        document_date: "2025-02-17",
        document_date_source: "manual",
        document_date_confidence: "high",
        upload_date: "2026-03-18",
        row_date: "2025-02-17",
        current_source: "legacy_unknown",
        current_confidence: "unknown",
      },
      {
        row_kind: "biomarker",
        row_id: "biomarker-stale-parent",
        patient_id: "patient-null",
        document_id: "document-null",
        document_date: null,
        document_date_source: null,
        document_date_confidence: null,
        upload_date: "2026-03-09",
        row_date: "2026-03-09",
        current_source: "legacy_unknown",
        current_confidence: "unknown",
      },
    ]);

    const timelineSql = plan.items[0]?.sql;
    const biomarkerSql = plan.items[1]?.sql;

    expect(timelineSql).toContain("AND EXISTS (");
    expect(timelineSql).toContain("FROM documents d");
    expect(timelineSql).toContain("d.id = 'document''parent'");
    expect(timelineSql).toContain("d.patient_id = 'patient''parent'");
    expect(timelineSql).toContain("d.document_date IS '2025-02-17'");
    expect(timelineSql).toContain("d.document_date_source IS 'manual'");
    expect(timelineSql).toContain("d.document_date_confidence IS 'high'");
    expect(timelineSql).toMatch(
      /CASE[\s\S]*date\(d\.uploaded_at \/ 1000, 'unixepoch'\)[\s\S]*date\(d\.uploaded_at, 'unixepoch'\)[\s\S]*END[\s\n]*\) IS '2026-03-18'/,
    );
    expect(biomarkerSql).toContain("AND EXISTS (");
    expect(biomarkerSql).toContain("d.document_date IS NULL");
    expect(biomarkerSql).toContain("d.document_date_source IS NULL");
    expect(biomarkerSql).toContain("d.document_date_confidence IS NULL");
    expect(biomarkerSql).toMatch(/END[\s\n]*\) IS '2026-03-09'/);
  });

  it("builds Wrangler D1 args with config, database, json, and target", () => {
    const auditOptions = resolveAuditOptions([
      "--emails",
      "tp53info@yahoo.com",
      "--remote",
      "--database",
      "PROD_DB",
      "--config",
      "wrangler.prod.jsonc",
    ]);
    const backfillOptions = resolveBackfillOptions([
      "--emails=tp53info@yahoo.com",
      "--local",
      "--dry-run",
    ]);

    expect(buildAuditWranglerD1Args(auditOptions, "SELECT 1;")).toEqual([
      "exec",
      "wrangler",
      "d1",
      "execute",
      "PROD_DB",
      "--json",
      "--command",
      "SELECT 1;",
      "--config",
      "wrangler.prod.jsonc",
      "--remote",
    ]);
    expect(buildBackfillWranglerD1Args(backfillOptions, "SELECT 1;")).toEqual([
      "exec",
      "wrangler",
      "d1",
      "execute",
      "DB",
      "--json",
      "--command",
      "SELECT 1;",
      "--config",
      "wrangler.jsonc",
      "--local",
    ]);
  });

  it("summarizes a dry-run plan without executing update calls", async () => {
    const options = resolveBackfillOptions([
      "--emails=tp53info@yahoo.com",
      "--dry-run",
    ]);
    const execute = vi.fn().mockResolvedValue([]);
    const plan = summarizeBackfillPlan([
      {
        row_kind: "timeline",
        row_id: "timeline-1",
        document_date: null,
        row_date: "2026-03-09",
        upload_date: "2026-03-09",
        current_source: "legacy_unknown",
        current_confidence: "unknown",
      },
    ]);

    await runBackfill(options, { execute, loadCandidates: async () => [] });

    expect(plan).toMatchObject({
      total: 1,
      bySource: { upload_date: 1 },
      byConfidence: { low: 1 },
    });
    expect(execute).not.toHaveBeenCalled();
  });

  it("reports changed D1 rows when applying the backfill", async () => {
    const options = resolveBackfillOptions([
      "--emails=tp53info@yahoo.com",
      "--apply",
    ]);
    const execute = vi.fn().mockResolvedValue([
      {
        success: true,
        meta: {
          changes: 1,
        },
        results: [],
      },
    ]);
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      const result = await runBackfill(options, {
        execute,
        loadCandidates: async () => [
          {
            row_kind: "timeline",
            row_id: "timeline-apply",
            document_id: "doc-apply",
            patient_id: "patient-apply",
            document_date: null,
            row_date: "2026-03-09",
            upload_date: "2026-03-09",
            current_source: "legacy_unknown",
            current_confidence: "unknown",
          },
        ],
      });

      expect(execute).toHaveBeenCalledTimes(1);
      expect(result).toMatchObject({
        total: 1,
        applied: 1,
      });
      expect(JSON.parse(log.mock.calls.at(-1)?.[0] ?? "{}")).toMatchObject({
        applied: 1,
        planned: 1,
      });
    } finally {
      log.mockRestore();
    }
  });

  it("applies dependent rows before document rows to preserve parent guards", async () => {
    const options = resolveBackfillOptions([
      "--emails=tp53info@yahoo.com",
      "--apply",
    ]);
    const execute = vi.fn().mockResolvedValue([
      {
        success: true,
        meta: {
          changes: 2,
        },
        results: [],
      },
    ]);
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await runBackfill(options, {
        execute,
        loadCandidates: async () => [
          {
            row_kind: "document",
            row_id: "doc-parent",
            document_id: "doc-parent",
            patient_id: "patient-parent",
            document_date: "2025-08-07",
            document_date_source: null,
            document_date_confidence: null,
            upload_date: "2026-05-03",
            row_date: "2025-08-07",
            current_source: null,
            current_confidence: null,
          },
          {
            row_kind: "timeline",
            row_id: "timeline-child",
            document_id: "doc-parent",
            patient_id: "patient-parent",
            document_date: "2025-08-07",
            document_date_source: null,
            document_date_confidence: null,
            upload_date: "2026-05-03",
            row_date: "2025-08-07",
            current_source: "legacy_unknown",
            current_confidence: "unknown",
          },
        ],
      });

      const sql = execute.mock.calls[0]?.[1] ?? "";
      expect(execute).toHaveBeenCalledTimes(1);
      expect(sql.indexOf("UPDATE timeline_events")).toBeGreaterThanOrEqual(0);
      expect(sql.indexOf("UPDATE documents")).toBeGreaterThanOrEqual(0);
      expect(sql.indexOf("UPDATE timeline_events")).toBeLessThan(
        sql.indexOf("UPDATE documents"),
      );
    } finally {
      log.mockRestore();
    }
  });

  it("batches apply statements into a single D1 execution", async () => {
    const options = resolveBackfillOptions([
      "--emails=tp53info@yahoo.com",
      "--apply",
    ]);
    const execute = vi.fn().mockResolvedValue([
      {
        success: true,
        meta: {
          changes: 2,
        },
        results: [],
      },
    ]);
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      const result = await runBackfill(options, {
        execute,
        loadCandidates: async () => [
          {
            row_kind: "timeline",
            row_id: "timeline-batch-1",
            document_id: "doc-batch",
            patient_id: "patient-batch",
            document_date: null,
            row_date: "2026-03-09",
            upload_date: "2026-03-09",
            current_source: "legacy_unknown",
            current_confidence: "unknown",
          },
          {
            row_kind: "biomarker",
            row_id: "biomarker-batch-1",
            document_id: "doc-batch",
            patient_id: "patient-batch",
            document_date: null,
            row_date: "2026-03-09",
            upload_date: "2026-03-09",
            current_source: "legacy_unknown",
            current_confidence: "unknown",
          },
        ],
      });

      expect(execute).toHaveBeenCalledTimes(1);
      expect(execute.mock.calls[0]?.[1]).toContain("UPDATE timeline_events");
      expect(execute.mock.calls[0]?.[1]).toContain("UPDATE biomarker_results");
      expect(result).toMatchObject({
        total: 2,
        applied: 2,
      });
    } finally {
      log.mockRestore();
    }
  });

  it("fails apply mode when a guarded update changes zero D1 rows", async () => {
    const options = resolveBackfillOptions([
      "--emails=tp53info@yahoo.com",
      "--apply",
    ]);
    const execute = vi.fn().mockResolvedValue([
      {
        success: true,
        meta: {
          changes: 0,
        },
        results: [],
      },
    ]);
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await expect(
        runBackfill(options, {
          execute,
          loadCandidates: async () => [
            {
              row_kind: "biomarker",
              row_id: "biomarker-stale",
              document_id: "doc-stale",
              patient_id: "patient-stale",
              document_date: null,
              row_date: "2026-03-09",
              upload_date: "2026-03-09",
              current_source: "legacy_unknown",
              current_confidence: "unknown",
            },
          ],
        }),
      ).rejects.toThrow(/0 D1 rows/);
      expect(execute).toHaveBeenCalledTimes(1);
    } finally {
      log.mockRestore();
    }
  });
});
