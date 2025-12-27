import { describe, expect, it } from "vitest";
import {
  checkRateLimit,
  createRateLimitKey,
  requireRateLimit,
} from "~/lib/utils/rate-limit.server";

describe("Rate Limiting", () => {
  describe("checkRateLimit", () => {
    it("should allow requests within limit", () => {
      const key = "test-user:action";
      const config = { windowMs: 60000, maxRequests: 5 };

      const result = checkRateLimit(key, config);

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(4);
    });

    it("should block requests exceeding limit", () => {
      const key = "test-user:spam";
      const config = { windowMs: 60000, maxRequests: 2 };

      // First request - allowed
      checkRateLimit(key, config);
      // Second request - allowed
      checkRateLimit(key, config);
      // Third request - blocked
      const result = checkRateLimit(key, config);

      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
      expect(result.retryAfter).toBeGreaterThan(0);
    });

    it("should reset after time window expires", async () => {
      const key = "test-user:reset";
      const config = { windowMs: 100, maxRequests: 2 }; // 100ms window

      // Use up limit
      checkRateLimit(key, config);
      checkRateLimit(key, config);

      // Wait for window to expire
      await new Promise((resolve) => setTimeout(resolve, 150));

      // Should be allowed again
      const result = checkRateLimit(key, config);
      expect(result.allowed).toBe(true);
    });

    it("should track different keys independently", () => {
      const config = { windowMs: 60000, maxRequests: 2 };

      checkRateLimit("user1:action", config);
      checkRateLimit("user1:action", config);

      // user1 is at limit
      const user1Result = checkRateLimit("user1:action", config);
      expect(user1Result.allowed).toBe(false);

      // user2 should still be allowed
      const user2Result = checkRateLimit("user2:action", config);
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
    it("should throw 429 error when limit exceeded", () => {
      const key = "test-user:require";
      const config = { windowMs: 60000, maxRequests: 1 };
      const message = "too_many_requests";

      // First request - allowed
      expect(() => requireRateLimit(key, config, message)).not.toThrow();

      // Second request - should throw
      try {
        requireRateLimit(key, config, message);
        expect.fail("Should have thrown 429 error");
      } catch (error) {
        expect(error).toBeInstanceOf(Response);
        expect((error as Response).status).toBe(429);
      }
    });
  });
});
