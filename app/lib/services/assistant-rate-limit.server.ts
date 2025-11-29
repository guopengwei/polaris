import { and, eq } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { assistantRateLimits } from "~/lib/database/schema";

const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const DEFAULT_ALLOWANCE = 20;

export class AssistantRateLimitError extends Error {
  status = 429;
  constructor(message = "Assistant rate limit exceeded") {
    super(message);
    this.name = "AssistantRateLimitError";
  }
}

function resolveWindow(now = Date.now()) {
  const windowStartMs =
    Math.floor(now / RATE_LIMIT_WINDOW_MS) * RATE_LIMIT_WINDOW_MS;
  return {
    start: new Date(windowStartMs),
    end: new Date(windowStartMs + RATE_LIMIT_WINDOW_MS),
  };
}

export async function enforceAssistantRateLimit(
  patientId: string,
): Promise<void> {
  const bucketKey = `patient:${patientId}`;
  const { start, end } = resolveWindow();
  const now = new Date();

  await db.transaction(async (tx) => {
    const existing = await tx.query.assistantRateLimits.findFirst({
      where: and(
        eq(assistantRateLimits.bucketKey, bucketKey),
        eq(assistantRateLimits.windowStart, start),
        eq(assistantRateLimits.windowEnd, end),
      ),
    });

    if (existing) {
      if (existing.used >= existing.allowance) {
        throw new AssistantRateLimitError();
      }
      await tx
        .update(assistantRateLimits)
        .set({
          used: existing.used + 1,
          updatedAt: now,
        })
        .where(eq(assistantRateLimits.id, existing.id));
      return;
    }

    await tx.insert(assistantRateLimits).values({
      id: crypto.randomUUID(),
      bucketKey,
      windowStart: start,
      windowEnd: end,
      allowance: DEFAULT_ALLOWANCE,
      used: 1,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });
  });
}
