import type { getWorkerDb } from "@workers/shared/database";
import { caseRefreshEvents } from "~/lib/database/schema";

type WorkerDb = ReturnType<typeof getWorkerDb>;

export async function appendAcceptedEvent(
  db: WorkerDb,
  input: {
    eventId: string;
    refreshId: string;
    refreshItemId: string | null;
    eventType: string;
    fromState: string | null;
    toState: string | null;
    revision: number;
    reasonCode?: string | null;
    failureCode?: string | null;
    occurredAt: number;
  },
): Promise<void> {
  await db
    .insert(caseRefreshEvents)
    .values({
      eventId: input.eventId,
      refreshId: input.refreshId,
      refreshItemId: input.refreshItemId,
      actorId: null,
      eventType: input.eventType,
      fromState: input.fromState,
      toState: input.toState,
      revision: input.revision,
      reasonCode: input.reasonCode ?? null,
      failureCode: input.failureCode ?? null,
      occurredAt: new Date(input.occurredAt),
      acceptedAt: new Date(),
    })
    .onConflictDoNothing();
}
