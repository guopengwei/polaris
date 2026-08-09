import { renderCostSql } from "@workers/analytics/cost-monitor";
import { renderDocIngestionSql } from "@workers/analytics/doc-ingestion-monitor";
import { renderQueueReliabilitySql } from "@workers/analytics/queue-reliability-monitor";
import { renderSmokeSql } from "@workers/analytics/smoke-check";
import { renderStreamingSql } from "@workers/analytics/streaming-monitor";
import { describe, expect, it } from "vitest";

function normaliseSql(sql: string): string {
  return sql
    .replace(/\s+/g, " ")
    .replace(/\s*,\s*/g, ", ")
    .trim();
}

describe("analytics monitor SQL contracts", () => {
  it("keeps cost monitor SQL stable", () => {
    const sql = renderCostSql(24);

    expect({
      gemini: normaliseSql(sql.gemini),
      workers: normaliseSql(sql.workers),
      d1: normaliseSql(sql.d1),
      r2: normaliseSql(sql.r2),
    }).toMatchSnapshot();
  });

  it("uses canonical total tokens without legacy event overlap", () => {
    const sql = normaliseSql(renderCostSql(24).gemini);

    expect(sql).toContain(
      "SUM(_sample_interval * double3) AS total_tokens",
    );
    expect(sql).toContain("endsWith(index1, ':llm.usage')");
    expect(sql).not.toContain(":gemini_call");
    expect(sql).not.toContain(":gemini.call");
  });

  it("renders floating-point fallback counts for Analytics Engine IF branches", () => {
    const sql = renderCostSql(24);

    expect(normaliseSql(sql.d1)).toContain("if(double1 > 0, double1, 1.0)");
    expect(normaliseSql(sql.r2)).toContain("if(double1 > 0, double1, 1.0)");
  });

  it("keeps streaming monitor SQL stable", () => {
    expect(normaliseSql(renderStreamingSql(6))).toMatchSnapshot();
  });

  it("keeps doc ingestion monitor SQL stable", () => {
    expect(normaliseSql(renderDocIngestionSql(24))).toMatchSnapshot();
  });

  it("uses structured status columns for doc ingestion counts", () => {
    const sql = normaliseSql(renderDocIngestionSql(24));

    expect(sql).toContain("lower(blob6) = 'failed'");
    expect(sql).toContain("lower(blob6) = 'manual_review'");
    expect(sql).not.toContain("blob4");
    expect(sql).not.toContain("position(");
  });

  it("keeps smoke monitor SQL stable", () => {
    expect(normaliseSql(renderSmokeSql(6))).toMatchSnapshot();
  });

  it("keeps queue reliability monitor SQL stable", () => {
    expect(normaliseSql(renderQueueReliabilitySql(6, 200))).toMatchSnapshot();
  });

  it("avoids unsupported Analytics Engine SQL helpers", () => {
    const statements = [
      renderCostSql(24).gemini,
      renderCostSql(24).workers,
      renderCostSql(24).d1,
      renderCostSql(24).r2,
      renderStreamingSql(6),
      renderDocIngestionSql(24),
      renderSmokeSql(6),
      renderQueueReliabilitySql(6, 200),
    ].map(normaliseSql);

    for (const statement of statements) {
      expect(statement).not.toContain("COALESCE(");
    }
  });
});
