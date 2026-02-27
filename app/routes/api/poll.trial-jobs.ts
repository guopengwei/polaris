import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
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
  const url = new URL(request.url);
  const patientIdParam = url.searchParams.get("patientId");

  if (patientIdParam !== null && !patientIdParam.trim()) {
    return data({ error: "patientId is required" }, { status: 400 });
  }

  const patientId = patientIdParam?.trim() ?? user.id;
  await assertPatientAccess(user.id, user.role, patientId);

  const job = await getLatestTrialMatchingJob(patientId);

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
