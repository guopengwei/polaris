import { and, eq, sql } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { assistantRateLimits } from "~/lib/database/schema";

const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const DEFAULT_ALLOWANCE = 20;
const D1_BATCH_SIZE = 2;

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

async function incrementExistingBucket({
  bucketKey,
  start,
  end,
  now,
}: {
  bucketKey: string;
  start: Date;
  end: Date;
  now: Date;
}) {
  const updated = await db
    .update(assistantRateLimits)
    .set({
      used: sql`${assistantRateLimits.used} + 1`,
      updatedAt: now,
    })
    .where(
      and(
        eq(assistantRateLimits.bucketKey, bucketKey),
        eq(assistantRateLimits.windowStart, start),
        eq(assistantRateLimits.windowEnd, end),
        sql`${assistantRateLimits.used} < ${assistantRateLimits.allowance}`,
      ),
    )
    .returning({ id: assistantRateLimits.id });

  return updated.length > 0;
}

async function insertNewBucket({
  bucketKey,
  start,
  end,
  now,
}: {
  bucketKey: string;
  start: Date;
  end: Date;
  now: Date;
}) {
  const inserted = await db
    .insert(assistantRateLimits)
    .values({
      id: crypto.randomUUID(),
      bucketKey,
      windowStart: start,
      windowEnd: end,
      allowance: DEFAULT_ALLOWANCE,
      used: 1,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing({
      target: [
        assistantRateLimits.bucketKey,
        assistantRateLimits.windowStart,
        assistantRateLimits.windowEnd,
      ],
    })
    .returning({ id: assistantRateLimits.id });

  return inserted.length > 0;
}

export async function enforceAssistantRateLimit(
  patientId: string,
): Promise<void> {
  const bucketKey = `patient:${patientId}`;
  const { start, end } = resolveWindow();
  const now = new Date();

  if (await incrementExistingBucket({ bucketKey, start, end, now })) {
    return;
  }

  if (await insertNewBucket({ bucketKey, start, end, now })) {
    return;
  }

  if (await incrementExistingBucket({ bucketKey, start, end, now })) {
    return;
  }

  throw new AssistantRateLimitError();
}

// Re-export batch size limit for use in other services
export { D1_BATCH_SIZE };
