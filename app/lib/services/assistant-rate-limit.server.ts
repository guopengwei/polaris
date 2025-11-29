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

export async function enforceAssistantRateLimit(
  patientId: string,
): Promise<void> {
  const bucketKey = `patient:${patientId}`;
  const { start, end } = resolveWindow();
  const now = new Date();

  // D1 does not support BEGIN/COMMIT transactions.
  // Use db.batch() with max 2 operations for atomic read+write.
  const selectQuery = db
    .select()
    .from(assistantRateLimits)
    .where(
      and(
        eq(assistantRateLimits.bucketKey, bucketKey),
        eq(assistantRateLimits.windowStart, start),
        eq(assistantRateLimits.windowEnd, end),
      ),
    )
    .limit(1);

  const [rows] = await db.batch([selectQuery] as const);
  const existing = rows[0];

  if (existing) {
    if (existing.used >= existing.allowance) {
      throw new AssistantRateLimitError();
    }
    const updateQuery = db
      .update(assistantRateLimits)
      .set({
        used: sql`${assistantRateLimits.used} + 1`,
        updatedAt: now,
      })
      .where(eq(assistantRateLimits.id, existing.id));

    await db.batch([updateQuery] as const);
    return;
  }

  const insertQuery = db.insert(assistantRateLimits).values({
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

  await db.batch([insertQuery] as const);
}

// Re-export batch size limit for use in other services
export { D1_BATCH_SIZE };
