import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

function sourceSection(source: string, startMarker: string, endMarker: string) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return source.slice(start, end);
}

describe("credit mutation D1 compatibility", () => {
  it("uses native batches without Drizzle or SQL transaction control", () => {
    const creditSource = readFileSync(
      "app/lib/services/credits.server.ts",
      "utf8",
    );
    const paymentSource = readFileSync(
      "app/lib/services/payment-gate.server.ts",
      "utf8",
    );
    const reservation = sourceSection(
      creditSource,
      "export async function reserveCredits",
      "/**\n * Confirm credit usage",
    );
    const adjustment = sourceSection(
      creditSource,
      "export async function adjustCredits",
      "export type TransactionHistoryEntry",
    );
    const jobPayment = sourceSection(
      paymentSource,
      "export async function processJobPayment",
      "/**\n * Update the job ID",
    );

    for (const productionPath of [reservation, adjustment, jobPayment]) {
      expect(productionPath).toContain("client.batch(");
      expect(productionPath).not.toMatch(/\.transaction\s*\(/u);
      expect(productionPath).not.toMatch(/\b(?:begin|savepoint)\b/iu);
    }
    expect(creditSource).toContain("on conflict(user_id) do nothing");
  });
});
