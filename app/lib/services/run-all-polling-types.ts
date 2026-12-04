import type { runAllRuns } from "~/lib/database/schema";
import type { getLatestCaseRefreshRunAllCompatibility } from "./case-refresh-run-all-compat.server";

type CaseRefreshSnapshot = NonNullable<
  Awaited<ReturnType<typeof getLatestCaseRefreshRunAllCompatibility>>
>;
export type RunAllPollingSnapshot = {
  run: typeof runAllRuns.$inferSelect;
  children: CaseRefreshSnapshot["children"];
  basedOnEarlierSnapshot: boolean;
  reviewState?: CaseRefreshSnapshot["reviewState"];
};
