import { getDatabaseBinding } from "@workers/shared/bindings";
import { and, eq, lte, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { requestRateLimits } from "~/lib/database/schema";

const CLEANUP_PROBABILITY = 0.01;
const MAX_RATE_LIMIT_RETRIES = 5;
const fallbackBuckets = new Map<string, { count: number; resetAt: number }>();

export type RateLimitConfig = {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfter?: number;
};

function buildAllowedResult(
  config: RateLimitConfig,
  count: number,
  resetAt: Date,
): RateLimitResult {
  return {
    allowed: true,
    remaining: Math.max(0, config.maxRequests - count),
    resetAt: resetAt.getTime(),
  };
}

function buildBlockedResult(resetAt: Date, now: Date): RateLimitResult {
  return {
    allowed: false,
    remaining: 0,
    resetAt: resetAt.getTime(),
    retryAfter: Math.ceil((resetAt.getTime() - now.getTime()) / 1000),
  };
}

async function cleanupExpiredEntries(now: Date): Promise<void> {
  await db.delete(requestRateLimits).where(lte(requestRateLimits.resetAt, now));
}

function hasUsableDatabaseBinding(): boolean {
  try {
    const binding = getDatabaseBinding();
    return typeof binding?.prepare === "function";
  } catch {
    return false;
  }
}

function cleanupExpiredFallbackEntries(now: number): void {
  for (const [bucket, entry] of fallbackBuckets) {
    if (entry.resetAt <= now) {
      fallbackBuckets.delete(bucket);
    }
  }
}

function checkFallbackRateLimit(
  key: string,
  config: RateLimitConfig,
  now: Date,
): RateLimitResult {
  const nowMs = now.getTime();

  if (Math.random() < CLEANUP_PROBABILITY) {
    cleanupExpiredFallbackEntries(nowMs);
  }

  const entry = fallbackBuckets.get(key);
  if (!entry || entry.resetAt <= nowMs) {
    const resetAt = nowMs + config.windowMs;
    fallbackBuckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, config.maxRequests - 1),
      resetAt,
    };
  }

  if (entry.count >= config.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.resetAt,
      retryAfter: Math.ceil((entry.resetAt - nowMs) / 1000),
    };
  }

  entry.count += 1;
  fallbackBuckets.set(key, entry);

  return {
    allowed: true,
    remaining: Math.max(0, config.maxRequests - entry.count),
    resetAt: entry.resetAt,
  };
}

/**
 * Check if a request is within rate limits
 */
export async function checkRateLimit(
  key: string,
  config: RateLimitConfig,
): Promise<RateLimitResult> {
  const now = new Date();

  if (!hasUsableDatabaseBinding()) {
    return checkFallbackRateLimit(key, config, now);
  }

  if (Math.random() < CLEANUP_PROBABILITY) {
    await cleanupExpiredEntries(now);
  }

  for (let attempt = 0; attempt < MAX_RATE_LIMIT_RETRIES; attempt += 1) {
    const entry = await db
      .select({
        count: requestRateLimits.count,
        resetAt: requestRateLimits.resetAt,
      })
      .from(requestRateLimits)
      .where(eq(requestRateLimits.bucket, key))
      .limit(1)
      .then((rows) => rows[0]);

    if (!entry) {
      const resetAt = new Date(now.getTime() + config.windowMs);
      const inserted = await db
        .insert(requestRateLimits)
        .values({
          bucket: key,
          count: 1,
          resetAt,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing()
        .returning({
          count: requestRateLimits.count,
          resetAt: requestRateLimits.resetAt,
        });

      if (inserted[0]) {
        return buildAllowedResult(
          config,
          inserted[0].count,
          inserted[0].resetAt,
        );
      }
      continue;
    }

    if (entry.resetAt.getTime() <= now.getTime()) {
      const resetAt = new Date(now.getTime() + config.windowMs);
      const reset = await db
        .update(requestRateLimits)
        .set({
          count: 1,
          resetAt,
          updatedAt: now,
        })
        .where(
          and(
            eq(requestRateLimits.bucket, key),
            lte(requestRateLimits.resetAt, now),
          ),
        )
        .returning({
          count: requestRateLimits.count,
          resetAt: requestRateLimits.resetAt,
        });

      if (reset[0]) {
        return buildAllowedResult(config, reset[0].count, reset[0].resetAt);
      }
      continue;
    }

    if (entry.count >= config.maxRequests) {
      return buildBlockedResult(entry.resetAt, now);
    }

    const updated = await db
      .update(requestRateLimits)
      .set({
        count: sql`${requestRateLimits.count} + 1`,
        updatedAt: now,
      })
      .where(
        and(
          eq(requestRateLimits.bucket, key),
          eq(requestRateLimits.count, entry.count),
          eq(requestRateLimits.resetAt, entry.resetAt),
        ),
      )
      .returning({
        count: requestRateLimits.count,
        resetAt: requestRateLimits.resetAt,
      });

    if (updated[0]) {
      return buildAllowedResult(config, updated[0].count, updated[0].resetAt);
    }
  }

  throw new Error(`rate_limit_update_failed:${key}`);
}

/**
 * Create a rate limit key from user ID and action
 */
export function createRateLimitKey(
  userId: string,
  action: string,
  suffix?: string,
): string {
  return suffix ? `${userId}:${action}:${suffix}` : `${userId}:${action}`;
}

/**
 * Rate limit middleware for Remix loaders/actions
 */
export async function requireRateLimit(
  key: string,
  config: RateLimitConfig,
  message: string,
): Promise<void> {
  const result = await checkRateLimit(key, config);

  if (!result.allowed) {
    throw new Response(message, {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfter ?? 60),
        "X-RateLimit-Limit": String(config.maxRequests),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(result.resetAt),
      },
    });
  }
}
