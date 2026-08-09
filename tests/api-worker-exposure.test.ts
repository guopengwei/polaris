import type { ApiWorkerEnv } from "@workers/api";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestContext } from "./utils/test-env";

describe("internal API HTTP exposure", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let worker: typeof import("@workers/api").default;

  beforeAll(async () => {
    context = await createTestContext();
    worker = (await import("@workers/api")).default;
  });

  afterAll(() => context.dispose());

  it("keeps shallow liveness public but disables internal HTTP routes", async () => {
    const env: ApiWorkerEnv = {
      ...(context.env as ApiWorkerEnv),
      DOCUMENT_QUEUE: context.queues.document,
      AI_QUEUE: context.queues.ai,
      INTERNAL_API_HTTP_ENABLED: "false",
    };
    const execution = {
      waitUntil() {},
      passThroughOnException() {},
    } as unknown as ExecutionContext;

    const health = await worker.fetch(
      new Request("https://api.test/health"),
      env,
      execution,
    );
    await expect(health.json()).resolves.toEqual({ status: "ok" });

    const blocked = await worker.fetch(
      new Request("https://api.test/v1/documents", {
        method: "POST",
        headers: { authorization: "Bearer test-token" },
      }),
      env,
      execution,
    );
    expect(blocked.status).toBe(404);
  });
});
