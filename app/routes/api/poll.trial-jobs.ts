import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { getLatestTrialMatchingJob } from "~/lib/services/trial-matching.worker.server";
import { requireUser } from "~/middlewares/auth-guard";

function createSignature(
  job: Awaited<ReturnType<typeof getLatestTrialMatchingJob>>,
): string {
  if (!job) return "";
  return [
    job.id,
    job.status,
    job.matchCount,
    job.liveMatchCount,
    job.updatedAt ?? "",
    job.completedAt ?? "",
    job.lastError ?? "",
  ].join("|");
}

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const job = await getLatestTrialMatchingJob(user.id);

  return data({
    signature: createSignature(job),
    hasPendingJob: Boolean(
      job &&
        (job.status === "pending" ||
          job.status === "queued" ||
          job.status === "processing"),
    ),
  });
}
