import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { requestRateLimits } from "~/lib/database/schema";
import {
  checkRateLimit,
  createRateLimitKey,
  requireRateLimit,
} from "~/lib/utils/rate-limit.server";
import { createTestContext } from "./utils/test-env";

describe("Rate Limiting", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: unknown;
  };

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    await context.db.delete(requestRateLimits).run();
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  describe("checkRateLimit", () => {
    it("should allow requests within limit", async () => {
      const key = "test-user:action";
      const config = { windowMs: 60000, maxRequests: 5 };

      const result = await checkRateLimit(key, config);

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(4);
    });

    it("should block requests exceeding limit", async () => {
      const key = "test-user:spam";
      const config = { windowMs: 60000, maxRequests: 2 };

      // First request - allowed
      await checkRateLimit(key, config);
      // Second request - allowed
      await checkRateLimit(key, config);
      // Third request - blocked
      const result = await checkRateLimit(key, config);

      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
      expect(result.retryAfter).toBeGreaterThan(0);
    });

    it("should reset after time window expires", async () => {
      const key = "test-user:reset";
      const config = { windowMs: 100, maxRequests: 2 }; // 100ms window

      // Use up limit
      await checkRateLimit(key, config);
      await checkRateLimit(key, config);

      // Wait for window to expire
      await new Promise((resolve) => setTimeout(resolve, 150));

      // Should be allowed again
      const result = await checkRateLimit(key, config);
      expect(result.allowed).toBe(true);
    });

    it("should track different keys independently", async () => {
      const config = { windowMs: 60000, maxRequests: 2 };

      await checkRateLimit("user1:action", config);
      await checkRateLimit("user1:action", config);

      // user1 is at limit
      const user1Result = await checkRateLimit("user1:action", config);
      expect(user1Result.allowed).toBe(false);

      // user2 should still be allowed
      const user2Result = await checkRateLimit("user2:action", config);
      expect(user2Result.allowed).toBe(true);
    });
  });

  describe("createRateLimitKey", () => {
    it("should create key without suffix", () => {
      const key = createRateLimitKey("user123", "upload");
      expect(key).toBe("user123:upload");
    });

    it("should create key with suffix", () => {
      const key = createRateLimitKey("user123", "upload", "document");
      expect(key).toBe("user123:upload:document");
    });
  });

  describe("requireRateLimit", () => {
    it("should throw 429 error when limit exceeded", async () => {
      const key = "test-user:require";
      const config = { windowMs: 60000, maxRequests: 1 };
      const message = "too_many_requests";

      // First request - allowed
      await expect(
        requireRateLimit(key, config, message),
      ).resolves.toBeUndefined();

      // Second request - should throw
      try {
        await requireRateLimit(key, config, message);
        expect.fail("Should have thrown 429 error");
      } catch (error) {
        expect(error).toBeInstanceOf(Response);
        expect((error as Response).status).toBe(429);
      }
    });
  });
});
