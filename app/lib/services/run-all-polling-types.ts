import type { runAllChildJobs, runAllRuns } from "~/lib/database/schema";
import type { getLatestCaseRefreshRunAllCompatibility } from "./case-refresh-run-all-compat.server";
export type RunAllPollingSnapshot = {
  run: typeof runAllRuns.$inferSelect;
  children: Array<typeof runAllChildJobs.$inferSelect>;
  basedOnEarlierSnapshot: boolean;
  reviewState?: NonNullable<
    Awaited<ReturnType<typeof getLatestCaseRefreshRunAllCompatibility>>
  >["reviewState"];
};
