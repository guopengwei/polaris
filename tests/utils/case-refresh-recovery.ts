import worker, { runCaseRefreshReconciler } from "@workers/case-refresh/index";
import { caseRepairSchema } from "@workers/case-refresh/repair-queue";

// Deliver the actual queued repair envelopes as separate invocations, just
// like the production consumer. Leave independent event traffic untouched.
export async function runRecoveryPass(
  env: Env,
  now = new Date(),
  meter?: (lane: string, id: string) => void,
) {
  const result = await runCaseRefreshReconciler(env, now);
  meter?.("cron", "");
  const queue = env.CASE_REFRESH_QUEUE as Queue & { drain(): unknown[] };
  for (const body of queue.drain()) {
    const parsed = caseRepairSchema.safeParse(body);
    if (!parsed.success) {
      await queue.send(body);
      continue;
    }
    let acknowledged = false;
    await worker.queue(
      {
        messages: [
          {
            body,
            ack() {
              acknowledged = true;
            },
            retry() {
              throw new Error(
                `repair retry: ${parsed.data.lane}:${parsed.data.id}`,
              );
            },
          },
        ],
      } as unknown as MessageBatch<unknown>,
      env,
    );
    if (!acknowledged) throw new Error("missing queue acknowledgement");
    meter?.(parsed.data.lane, parsed.data.id);
  }
  return result;
}
