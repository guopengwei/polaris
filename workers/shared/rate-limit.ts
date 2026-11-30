import type { Logger } from "~/lib/observability/logger";

export interface RateLimiter {
  acquire(): Promise<void>;
}

export interface GlobalRateLimiterOptions {
  bucketKey: string;
  minIntervalMs: number;
  maxSleepChunkMs?: number;
}

type RateLimitRecord = {
  nextAvailableAt: number;
};

export class GlobalApiRateLimiter implements RateLimiter {
  private readonly bucketKey: string;
  private readonly minIntervalMs: number;
  private readonly maxSleepChunkMs: number;

  constructor(
    private readonly db: D1Database,
    private readonly logger: Logger,
    options: GlobalRateLimiterOptions,
  ) {
    if (!options.bucketKey) {
      throw new Error("GlobalApiRateLimiter requires a bucketKey");
    }
    if (!Number.isFinite(options.minIntervalMs) || options.minIntervalMs <= 0) {
      throw new Error("GlobalApiRateLimiter requires a positive minIntervalMs");
    }

    this.bucketKey = options.bucketKey;
    this.minIntervalMs = Math.max(1, Math.floor(options.minIntervalMs));
    this.maxSleepChunkMs = Math.max(
      50,
      Math.floor(options.maxSleepChunkMs ?? 250),
    );
  }

  async acquire(): Promise<void> {
    let attempts = 0;
    while (true) {
      attempts += 1;
      const record = await this.getOrCreateRecord();
      const now = Date.now();
      const waitMs = Math.max(0, record.nextAvailableAt - now);

      if (waitMs > 0) {
        if (waitMs > 1000 && attempts === 1) {
          this.logger.info("Global rate limiter waiting", {
            bucket: this.bucketKey,
            waitMs,
          });
        }
        await this.delay(Math.min(waitMs, this.maxSleepChunkMs));
        continue;
      }

      const next = Math.max(now, record.nextAvailableAt) + this.minIntervalMs;
      const reserved = await this.tryReserve(record.nextAvailableAt, next);
      if (reserved) {
        return;
      }

      await this.delay(Math.min(100, this.maxSleepChunkMs));
    }
  }

  private async getOrCreateRecord(): Promise<RateLimitRecord> {
    const existing = await this.fetchRecord();
    if (existing) {
      return existing;
    }

    const now = Date.now();
    await this.insertRecord(now);
    const created = await this.fetchRecord();
    if (created) {
      return created;
    }

    throw new Error(
      `Failed to initialize global rate limiter bucket "${this.bucketKey}"`,
    );
  }

  private async fetchRecord(): Promise<RateLimitRecord | null> {
    const row = await this.db
      .prepare(
        `
        SELECT next_available_at AS nextAvailableAt
        FROM external_api_rate_limits
        WHERE name = ?1
      `,
      )
      .bind(this.bucketKey)
      .first<{ nextAvailableAt: number | null }>();
    if (!row || typeof row.nextAvailableAt === "undefined") {
      return null;
    }
    const numeric = Number(row.nextAvailableAt);
    if (!Number.isFinite(numeric)) {
      return null;
    }
    return {
      nextAvailableAt: numeric,
    };
  }

  private async insertRecord(now: number): Promise<void> {
    try {
      await this.db
        .prepare(
          `
          INSERT INTO external_api_rate_limits (
            name,
            next_available_at,
            created_at,
            updated_at
          )
          VALUES (?1, ?2, ?3, ?3)
        `,
        )
        .bind(this.bucketKey, now, now)
        .run();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "unknown error inserting row";
      if (!/constraint/i.test(message)) {
        this.logger.error("Global rate limiter insert failed", {
          bucket: this.bucketKey,
          error: message,
        });
        throw error;
      }
    }
  }

  private async tryReserve(expected: number, next: number): Promise<boolean> {
    const now = Date.now();
    const row = await this.db
      .prepare(
        `
        UPDATE external_api_rate_limits
        SET next_available_at = ?1,
            updated_at = ?2
        WHERE name = ?3
          AND next_available_at = ?4
        RETURNING name
      `,
      )
      .bind(next, now, this.bucketKey, expected)
      .first<{ name: string }>();
    return Boolean(row?.name);
  }

  private async delay(ms: number): Promise<void> {
    if (ms <= 0) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, ms));
  }
}
