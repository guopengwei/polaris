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

  it("keeps streaming monitor SQL stable", () => {
    expect(normaliseSql(renderStreamingSql(6))).toMatchSnapshot();
  });

  it("keeps doc ingestion monitor SQL stable", () => {
    expect(normaliseSql(renderDocIngestionSql(24))).toMatchSnapshot();
  });

  it("keeps smoke monitor SQL stable", () => {
    expect(normaliseSql(renderSmokeSql(6))).toMatchSnapshot();
  });

  it("keeps queue reliability monitor SQL stable", () => {
    expect(normaliseSql(renderQueueReliabilitySql(6, 200))).toMatchSnapshot();
  });
});
