import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import {
  getLatestTrialMatchingPollingJob,
  isPendingPollingStatus,
} from "~/lib/services/llm-jobs.server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { getLatestTrialMatchingJob } from "~/lib/services/trial-matching.worker.server";
import { requireUser } from "~/middlewares/auth-guard";

function createSignature(
  job: Awaited<ReturnType<typeof getLatestTrialMatchingPollingJob>>,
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
    return data(
      {
        error: "patient_id_required",
        errorCode: "patient_id_required",
      },
      { status: 400 },
    );
  }

  const patientId = patientIdParam?.trim() ?? user.id;
  await assertPatientCapability(user.id, patientId, "clinical-report.read");

  const selected = url.searchParams.get("trialRun");
  const job = selected
    ? await getLatestTrialMatchingJob(patientId, selected)
    : await getLatestTrialMatchingPollingJob(patientId);

  return data({
    signature: createSignature(job),
    hasPendingJob: Boolean(job && isPendingPollingStatus(job.status)),
  });
}
