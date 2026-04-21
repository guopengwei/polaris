import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { assistantRateLimits } from "~/lib/database/schema";
import {
  AssistantRateLimitError,
  enforceAssistantRateLimit,
} from "~/lib/services/assistant-rate-limit.server";

import { createTestContext } from "./utils/test-env";

describe("assistant rate limit service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext();
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    await context.db.delete(assistantRateLimits).run();
  });

  it("coalesces concurrent requests into a single bucket row", async () => {
    const patientId = randomUUID();

    await Promise.all([
      enforceAssistantRateLimit(patientId),
      enforceAssistantRateLimit(patientId),
      enforceAssistantRateLimit(patientId),
      enforceAssistantRateLimit(patientId),
    ]);

    const rows = await context.db.query.assistantRateLimits.findMany({
      where: eq(assistantRateLimits.bucketKey, `patient:${patientId}`),
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]?.used).toBe(4);
  });

  it("allows only one final request when the bucket is nearly full", async () => {
    const patientId = randomUUID();

    await enforceAssistantRateLimit(patientId);

    const [bucket] = await context.db
      .select()
      .from(assistantRateLimits)
      .where(eq(assistantRateLimits.bucketKey, `patient:${patientId}`));

    expect(bucket).toBeTruthy();

    await context.db
      .update(assistantRateLimits)
      .set({
        used: 19,
        allowance: 20,
        updatedAt: new Date(),
      })
      .where(eq(assistantRateLimits.id, bucket?.id ?? ""));

    const results = await Promise.allSettled([
      enforceAssistantRateLimit(patientId),
      enforceAssistantRateLimit(patientId),
    ]);

    const rejected = results.filter(
      (result): result is PromiseRejectedResult => result.status === "rejected",
    );
    const fulfilled = results.filter(
      (result): result is PromiseFulfilledResult<void> =>
        result.status === "fulfilled",
    );

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0]?.reason).toBeInstanceOf(AssistantRateLimitError);

    const [updatedBucket] = await context.db
      .select()
      .from(assistantRateLimits)
      .where(eq(assistantRateLimits.bucketKey, `patient:${patientId}`));

    expect(updatedBucket?.used).toBe(20);
  });
});
