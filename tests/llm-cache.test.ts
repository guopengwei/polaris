import { cleanupExpiredLlmCache } from "@workers/cleanup/llm-cache-expiration";
import { EncryptedLlmCache, hashFingerprint } from "@workers/shared/llm-cache";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { llmCacheEntries } from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

describe("EncryptedLlmCache", () => {
  const contexts: Array<Awaited<ReturnType<typeof createTestContext>>> = [];

  afterEach(() => {
    while (contexts.length > 0) {
      const context = contexts.pop();
      context?.dispose();
    }
  });

  it("roundtrips encrypted payloads", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const fingerprint = await hashFingerprint([
      "patient-1",
      { task: "summary" },
    ]);

    await cache.write({
      namespace: "test",
      fingerprint,
      response: "Hello Polaris",
      metadata: { example: true },
      ttlSeconds: 3600,
    });

    const hit = await cache.read("test", fingerprint);
    expect(hit).not.toBeNull();
    expect(hit?.response).toBe("Hello Polaris");
    expect(hit?.metadata).toMatchObject({ example: true });
  });

  it("supports key rotation", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    context.env.LLM_CACHE_ENCRYPTION_KEYS =
      "v1:MTIzNDU2Nzg5MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTI=,v2:YWJjZGVmZ2hpamtsbW5vcHFyc3R1dnd4eXpBQkNERUY=";
    context.env.LLM_CACHE_ACTIVE_KEY_VERSION = "2";

    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const fingerprint = await hashFingerprint(["rotation-test"]);

    await cache.write({
      namespace: "rotation",
      fingerprint,
      response: "Rotated payload",
    });

    context.env.LLM_CACHE_ACTIVE_KEY_VERSION = "1";
    const rotatedCache = await EncryptedLlmCache.fromEnv(context.env);
    const hit = await rotatedCache.read("rotation", fingerprint);
    expect(hit?.response).toBe("Rotated payload");
    expect(hit?.version).toBe(2);
  });

  it("returns null when entry is expired", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const cache = await EncryptedLlmCache.fromEnv(context.env);
    const fingerprint = await hashFingerprint(["expires-soon"]);

    await cache.write({
      namespace: "expiry",
      fingerprint,
      response: "Short lived",
      ttlSeconds: 60,
    });

    await context.db
      .update(llmCacheEntries)
      .set({ expiresAt: new Date(Date.now() - 1_000) })
      .where(eq(llmCacheEntries.cacheKey, "expiry:".concat(fingerprint)));

    const hit = await cache.read("expiry", fingerprint);
    expect(hit).toBeNull();
  });
  it("reclaims expired rows in bounded sweeps while retaining refreshed, current and non-expiring entries", async () => {
    const context = await createTestContext({ seed: false });
    contexts.push(context);
    const now = new Date(Date.UTC(2027, 0, 2));
    const past = new Date(Date.UTC(2027, 0, 1));
    const future = new Date(Date.UTC(2027, 0, 3));
    const entry = {
      namespace: "fixture",
      payload: "测试",
      expiresAt: past,
      createdAt: past,
      updatedAt: past,
    };
    for (let i = 0; i < 407; i++) {
      await context.db
        .insert(llmCacheEntries)
        .values({ ...entry, cacheKey: `expired-${i}` });
    }
    await context.db
      .insert(llmCacheEntries)
      .values({ ...entry, cacheKey: "active", expiresAt: future });
    await context.db
      .insert(llmCacheEntries)
      .values({ ...entry, cacheKey: "permanent", expiresAt: null });
    await context.db
      .update(llmCacheEntries)
      .set({ expiresAt: future })
      .where(eq(llmCacheEntries.cacheKey, "expired-0"));
    expect(await cleanupExpiredLlmCache(context.db, now)).toEqual({
      deleted: 400,
      payloadBytes: 400 * 6,
      oldestRemainingExpiry: past.toISOString(),
    });
    expect(await cleanupExpiredLlmCache(context.db, now)).toEqual({
      deleted: 6,
      payloadBytes: 6 * 6,
      oldestRemainingExpiry: null,
    });
    const remaining = await context.db
      .select({ key: llmCacheEntries.cacheKey })
      .from(llmCacheEntries);
    expect(remaining.map(({ key }) => key).sort()).toEqual([
      "active",
      "expired-0",
      "permanent",
    ]);
  });
});
