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
});
