import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

describe("Stripe checkout fulfillment D1 compatibility", () => {
  it("persists ledger evidence before checkout completion", () => {
    const source = readFileSync("app/lib/services/stripe.server.ts", "utf8");
    const fulfillmentStart = source.indexOf(
      "export async function fulfillCheckoutSessionPurchase",
    );
    const fulfillmentEnd = source.indexOf(
      "/**\n * Mark a checkout session as completed",
      fulfillmentStart,
    );

    expect(fulfillmentStart).toBeGreaterThanOrEqual(0);
    expect(fulfillmentEnd).toBeGreaterThan(fulfillmentStart);

    const fulfillmentSource = source.slice(fulfillmentStart, fulfillmentEnd);
    expect(fulfillmentSource).not.toMatch(/\.batch\s*\(/u);
    expect(fulfillmentSource.indexOf("await addCredits(")).toBeLessThan(
      fulfillmentSource.lastIndexOf(
        "await markCheckoutSessionCompletedRecord(",
      ),
    );
    expect(fulfillmentSource).not.toMatch(/\.transaction\s*\(/u);
    expect(fulfillmentSource).not.toMatch(/\b(?:begin|savepoint)\b/iu);
  });
});
