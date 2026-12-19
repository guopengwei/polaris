import { and, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { llmJobs } from "~/lib/database/schema";
import { DEFAULT_GEMINI_MODEL } from "~/lib/gemini/model";
import { providerDiagnostics } from "~/lib/gemini/provider-diagnostics";
import { createLogger } from "~/lib/observability/logger";

const diagnostics = createLogger("provider-diagnostics");

export async function recordProviderFailure(
  db: DrizzleD1Database<typeof schema>,
  guard: { jobId: string; attempt: number },
  error: unknown,
  model = DEFAULT_GEMINI_MODEL,
  stage = "generate_content",
) {
  const diagnostic = providerDiagnostics(error, model, stage);
  await db
    .update(llmJobs)
    .set({
      providerDiagnostics: JSON.stringify(diagnostic),
      providerRetryAt:
        diagnostic.retryAfterMs === null
          ? null
          : new Date(Date.now() + diagnostic.retryAfterMs),
    })
    .where(
      and(
        eq(llmJobs.id, guard.jobId),
        eq(llmJobs.attempt, guard.attempt),
        eq(llmJobs.status, "processing"),
      ),
    )
    .catch(() => diagnostics.warn("provider_diagnostic_persistence_failed"));
}
