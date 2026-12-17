import type { WorkflowStep, WorkflowStepConfig } from "cloudflare:workers";
import { createLogger } from "~/lib/observability/logger";

// R2 is shared by the staging writers. Only a private storage operation
// can change the hold. There is no HTTP control route.
const prefix = "system/staging-maintenance/v1/";
const closed = `${prefix}closed`;

async function admit(bucket: R2Bucket, name: string) {
  try {
    return await register(bucket, name);
  } catch {
    createLogger("staging-maintenance").error("Writer tracking unavailable", {
      handler: name,
    });
    return null;
  }
}

async function register(bucket: R2Bucket, name: string) {
  if (await bucket.head(closed)) return null;
  const key = `${prefix}active/${name}/${crypto.randomUUID()}`;
  if (!(await bucket.put(key, ""))) throw new Error("missing_writer_marker");
  // Close the race with the initial read. No work starts until its
  // marker is visible and the second read still permits admission.
  if (await bucket.head(closed)) {
    await bucket.delete(key);
    return null;
  }
  return () => bucket.delete(key);
}

function lifetime(ctx: ExecutionContext, finish: () => Promise<void>) {
  const tasks: Promise<unknown>[] = [];
  const tracked = new Proxy(ctx, {
    get(target, key) {
      if (key === "waitUntil")
        return (task: Promise<unknown>) => {
          tasks.push(task);
          target.waitUntil(task);
        };
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  async function settle() {
    // Background work can register other work before it settles.
    while (tasks.length) await Promise.allSettled(tasks.splice(0));
    await finish();
  }
  return {
    tracked,
    done() {
      ctx.waitUntil(settle());
    },
  };
}

function retryLater() {
  return Response.json(
    { error: "maintenance" },
    {
      status: 503,
      headers: { "Retry-After": "60", "Cache-Control": "no-store" },
    },
  );
}

export function withStagingMaintenance<T extends object>(
  name: string,
  source: T,
): T {
  const original = source as ExportedHandler<Env>;
  const guarded: ExportedHandler<Env> = { ...original };
  const fetch = original.fetch;
  if (fetch)
    guarded.fetch = async (request, env, ctx) => {
      if (env?.ENVIRONMENT !== "staging")
        return fetch.call(source, request, env, ctx);
      const finish = await admit(env.R2, `${name}/fetch`);
      if (!finish) return retryLater();
      const { tracked, done } = lifetime(ctx, finish);
      try {
        const response = await fetch.call(source, request, env, tracked);
        if (!response.body) return response;
        const stream = new TransformStream<Uint8Array, Uint8Array>();
        tracked.waitUntil(response.body.pipeTo(stream.writable));
        return new Response(stream.readable, response);
      } finally {
        done();
      }
    };
  const queue = original.queue;
  if (queue)
    guarded.queue = async (batch, env, ctx) => {
      if (env?.ENVIRONMENT !== "staging")
        return queue.call(source, batch, env, ctx);
      const finish = await admit(env.R2, `${name}/queue`);
      // Native delivery pause is required before an operator closes the
      // staging barrier. This is only the fallback for an already-delivered
      // batch or unavailable control storage, and still spends one attempt.
      if (!finish) return batch.retryAll({ delaySeconds: 60 });
      const { tracked, done } = lifetime(ctx, finish);
      try {
        await queue.call(source, batch, env, tracked);
      } finally {
        done();
      }
    };
  const scheduled = original.scheduled;
  if (scheduled)
    guarded.scheduled = async (controller, env, ctx) => {
      if (env?.ENVIRONMENT !== "staging")
        return scheduled.call(source, controller, env, ctx);
      const finish = await admit(env.R2, `${name}/scheduled`);
      if (!finish) return;
      const { tracked, done } = lifetime(ctx, finish);
      try {
        await scheduled.call(source, controller, env, tracked);
      } finally {
        done();
      }
    };
  return guarded as T;
}

// Preserve step names for replay. The first two polls retain their original
// latency. Longer holds back off, so the same workflow can resume its exact
// stage without burning through the finite durable-step and provider budgets.
// The staging runbook uses native pause for extended maintenance.
const maintenancePollDelayMs = (attempt: number) =>
  Math.min(86_400_000, 30_000 * 2 ** Math.max(0, Math.min(attempt - 1, 12)));

// Keep the writer check within the durable step; a cached admission result
// cannot let a replayed provider call cross a newly closed barrier.
export async function runDocumentStep<T extends Rpc.Serializable<T>>(
  env: { ENVIRONMENT?: string; R2: R2Bucket },
  step: Pick<WorkflowStep, "do" | "sleep">,
  name: string,
  task: () => Promise<T>,
  options?: WorkflowStepConfig,
): Promise<T> {
  const paused = "staging-maintenance-hold" as const;
  const attempt = async () => {
    if (env.ENVIRONMENT !== "staging") return task();
    const finish = await admit(env.R2, "doc/workflow");
    if (!finish) return paused;
    try {
      return await task();
    } finally {
      await finish();
    }
  };
  for (let index = 0; ; index++) {
    const label = index === 0 ? name : `${name}-maintenance-${index}`;
    const value = options
      ? await step.do(label, options, attempt)
      : await step.do(label, attempt);
    if (value !== paused) return value;
    await step.sleep(`${label}-wait-for-reopen`, maintenancePollDelayMs(index));
  }
}
