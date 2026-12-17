// @vitest-environment node
import { expect, it, vi } from "vitest";
import { withStagingMaintenance } from "../workers/shared/staging-maintenance";

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const hold = "system/staging-maintenance/v1/closed";
const active = "system/staging-maintenance/v1/active/";
function staging() {
  const objects = new Set<string>();
  const R2 = {
    async head(key: string) {
      return objects.has(key) ? { key } : null;
    },
    async put(key: string) {
      objects.add(key);
      return { key };
    },
    async delete(key: string) {
      objects.delete(key);
    },
  };
  const background: Promise<unknown>[] = [];
  const ctx = {
    waitUntil(task: Promise<unknown>) {
      background.push(task);
    },
  } as ExecutionContext;
  return {
    env: { ENVIRONMENT: "staging", R2 } as unknown as Env,
    R2,
    ctx,
    background,
    objects,
    running: () => Array.from(objects).filter((k) => k.startsWith(active)),
  };
}
const request = new Request("https://example.org/submit", { method: "POST" });
it("rejects new HTTP work while staging is held and resumes after release", async () => {
  const { env, R2, ctx } = staging();
  const fetch = vi.fn(
    async (_request: Request, _env: Env, _ctx: ExecutionContext) =>
      new Response(null, { status: 204 }),
  );
  const app = withStagingMaintenance("app", { fetch });
  await R2.put(hold);
  const denied = await app.fetch(request, env, ctx);
  expect(denied.status).toBe(503);
  expect(denied.headers.get("Retry-After")).toBe("60");
  expect(denied.headers.get("Cache-Control")).toBe("no-store");
  expect(fetch).not.toHaveBeenCalled();
  await R2.delete(hold);
  expect((await app.fetch(request, env, ctx)).status).toBe(204);
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("keeps an admitted HTTP operation visible during a hold until its upload finishes", async () => {
  const { env, R2, ctx, running, background } = staging();
  const started = deferred();
  const upload = deferred();
  const app = withStagingMaintenance("app", {
    async fetch(_r: Request, _env: Env, _ctx: ExecutionContext) {
      started.resolve();
      await upload.promise;
      return new Response(null, { status: 204 });
    },
  });
  const active = app.fetch(request, env, ctx);
  await started.promise;
  await R2.put(hold);
  expect(running()).toHaveLength(1);
  expect((await app.fetch(request, env, ctx)).status).toBe(503);
  expect(running()).toHaveLength(1);
  upload.resolve();
  expect((await active).status).toBe(204);
  await Promise.all(background);
  expect(running()).toHaveLength(0);
});
it("tracks streaming responses and nested waitUntil work even after returning headers", async () => {
  const { env, ctx, running, background } = staging();
  const upload = deferred();
  const app = withStagingMaintenance("app", {
    async fetch(_r: Request, _env: Env, execution: ExecutionContext) {
      execution.waitUntil(
        Promise.resolve().then(() => {
          execution.waitUntil(upload.promise);
        }),
      );
      return new Response("safe body");
    },
  });
  const res = await app.fetch(request, env, ctx);
  expect(running()).toHaveLength(1);
  expect(await res.text()).toEqual("safe body");
  expect(running()).toHaveLength(1);
  upload.resolve();
  await Promise.all(background);
  expect(running()).toHaveLength(0);
});
it("withholds scheduled work and retries whole batches without acknowledging messages", async () => {
  const { env, ctx, R2, background, running } = staging();
  const batch = {
    retryAll: vi.fn(),
    ackAll: vi.fn(),
  } as unknown as MessageBatch;
  const cron = {} as ScheduledController;
  const scheduled = vi.fn(
    async (_c: ScheduledController, _e: Env, _ctx: ExecutionContext) => {
      expect(running().length).toBeGreaterThan(0);
    },
  );
  const queue = vi.fn(
    async (_b: MessageBatch, _e: Env, _ctx: ExecutionContext) => {
      expect(running().length).toBeGreaterThan(0);
    },
  );
  const worker = withStagingMaintenance("case-refresh", { scheduled, queue });
  await R2.put(hold);
  await worker.scheduled(cron, env, ctx);
  await worker.queue(batch, env, ctx);
  expect(scheduled).not.toHaveBeenCalled();
  expect(queue).not.toHaveBeenCalled();
  expect(batch.retryAll).toHaveBeenCalledWith({ delaySeconds: 60 });
  expect(batch.ackAll).not.toHaveBeenCalled();
  await R2.delete(hold);
  await worker.scheduled(cron, env, ctx);
  await worker.queue(batch, env, ctx);
  await Promise.all(background);
  expect(queue).toHaveBeenCalledOnce();
  expect(scheduled).toHaveBeenCalledOnce();
  expect(running()).toHaveLength(0);
});
it("defers a document workflow step during a hold and tracks it once released", async () => {
  const { env, R2, running } = staging();
  await R2.put(hold);
  const step = {
    async do(_name: string, ...args: unknown[]) {
      return (args.at(-1) as () => Promise<unknown>)();
    },
    async sleep() {
      expect(running()).toHaveLength(0);
      await R2.delete(hold);
    },
  } as Pick<import("cloudflare:workers").WorkflowStep, "do" | "sleep">;
  const write = vi.fn(async () => {
    expect(running()).toHaveLength(1);
    return "done" as const;
  });
  const { runDocumentStep } = await import(
    "../workers/shared/staging-maintenance"
  );
  expect(await runDocumentStep(env, step, "capacity-0", write)).toBe("done");
  expect(write).toHaveBeenCalledOnce();
  expect(running()).toHaveLength(0);
});
it("holds a workflow for a week without consuming provider attempts or changing its stage", async () => {
  const { env, R2 } = staging();
  await R2.put(hold);
  const steps: string[] = [];
  let wait = 0;
  const week = 7 * 24 * 60 * 60 * 1000;
  const step = {
    async do(name: string, ...args: unknown[]) {
      steps.push(name);
      return (args.at(-1) as () => Promise<unknown>)();
    },
    async sleep(_name: string, milliseconds: number) {
      wait += milliseconds;
      if (wait >= week) await R2.delete(hold);
    },
  } as Pick<import("cloudflare:workers").WorkflowStep, "do" | "sleep">;
  const extraction = vi.fn(async () => "published" as const);
  const { runDocumentStep } = await import(
    "../workers/shared/staging-maintenance"
  );
  expect(
    await runDocumentStep(env, step, "extract-and-publish-v1-0", extraction),
  ).toBe("published");
  expect(extraction).toHaveBeenCalledOnce();
  expect(steps.length).toBeLessThan(24);
  expect(steps[0]).toBe("extract-and-publish-v1-0");
  expect(wait).toBeGreaterThanOrEqual(week);
});
it("denies a request on unavailable control storage without calling the app", async () => {
  const { env, R2, ctx } = staging();
  vi.spyOn(R2, "head").mockRejectedValue(new Error("storage unavailable"));
  const fetch = vi.fn(
    async (_r: Request, _env: Env, _ctx: ExecutionContext) =>
      new Response(null),
  );
  const app = withStagingMaintenance("app", { fetch });
  expect((await app.fetch(request, env, ctx)).status).toBe(503);
  expect(fetch).not.toHaveBeenCalled();
});
it("keeps the hold across every configured staging producer entrypoint", async () => {
  const { readFileSync } = await import("node:fs");
  const { DEPLOYMENT_ORDER, parseJsonc } = await import(
    "../scripts/deploy-all-workers.mjs"
  );
  const { env, ctx, R2 } = staging();
  await R2.put(hold);
  const sources = DEPLOYMENT_ORDER.map((file) =>
    parseJsonc(readFileSync(file, "utf8")),
  ).filter((cfg) =>
    cfg.env.staging.queues?.producers?.some((p: { queue: string }) =>
      /report-pdf|case-refresh|campaign-exports/.test(p.queue),
    ),
  );
  expect(sources).toHaveLength(11);
  vi.doMock("cloudflare:workers", () => ({
    WorkflowEntrypoint: class {},
    env: {},
  }));
  for (const cfg of sources) {
    const staging = cfg.env.staging;
    expect(staging.vars.ENVIRONMENT).toBe("staging");
    expect(staging.r2_buckets).toContainEqual({
      binding: "R2",
      bucket_name: "polaris-staging-storage",
    });
    const { default: worker } = await import(
      /* @vite-ignore */ `../${cfg.main.replace(/^\.\//, "")}`
    );
    const response = await worker.fetch(request, env, ctx);
    expect(response.status, cfg.name).toBe(503);
    const retryAll = vi.fn();
    await worker.queue({ retryAll }, env, ctx);
    expect(retryAll, cfg.name).toHaveBeenCalledOnce();
    if (cfg.triggers?.crons?.length) await worker.scheduled({}, env, ctx);
  }
}, 30_000);

it("never touches production storage or replaces the production response", async () => {
  const { env, ctx, R2 } = staging();
  Object.assign(env, { ENVIRONMENT: "production" });
  const head = vi.spyOn(R2, "head");
  const put = vi.spyOn(R2, "put");
  const response = new Response("production");
  const fetch = vi.fn(
    async (_r: Request, _env: Env, _ctx: ExecutionContext) => response,
  );
  const app = withStagingMaintenance("app", { fetch });
  expect(await app.fetch(request, env, ctx)).toBe(response);
  expect(fetch).toHaveBeenCalledWith(request, env, ctx);
  expect(head).not.toHaveBeenCalled();
  expect(put).not.toHaveBeenCalled();
});

it("blocks admission when a hold starts while the work marker is being registered", async () => {
  const { env, ctx, R2, running, objects } = staging();
  vi.spyOn(R2, "put").mockImplementationOnce(async (key) => {
    objects.add(key);
    objects.add(hold);
    return { key };
  });
  const fetch = vi.fn(
    async (_r: Request, _env: Env, _ctx: ExecutionContext) =>
      new Response(null),
  );
  const app = withStagingMaintenance("app", { fetch });
  expect((await app.fetch(request, env, ctx)).status).toBe(503);
  expect(running()).toHaveLength(0);
  expect(fetch).not.toHaveBeenCalled();
});
