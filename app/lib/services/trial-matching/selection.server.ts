import {
  getLatestCompletedTrialMatchingJob,
  getLatestTrialMatchingJob,
} from "../trial-matching.worker.server";

function selectedId(request: Request) {
  const selected = new URL(request.url).searchParams.get("trialRun");
  if (selected !== null && (!selected.trim() || selected.length > 160))
    throw new Response(null, { status: 404 });
  return selected ?? undefined;
}

// Detail, share, and single-trial actions must never fall back to a different
// publication when a selected run was deleted, failed or belongs elsewhere.
export async function selectedTrialPublication(
  request: Request,
  patientId: string,
) {
  const selected = selectedId(request);
  const publication = await getLatestCompletedTrialMatchingJob(
    patientId,
    selected,
  );
  if (selected && publication?.id !== selected)
    throw new Response(null, { status: 404 });
  return publication;
}

export async function trialRunSelection(request: Request, patientId: string) {
  const selected = selectedId(request);
  const job = await getLatestTrialMatchingJob(patientId, selected);
  if (selected && job?.id !== selected)
    throw new Response(null, { status: 404 });
  if (selected && job?.status === "completed")
    return { job, publishedJob: job, selected };
  const publishedJob = await getLatestCompletedTrialMatchingJob(patientId);
  // Concurrent runs may finish out of creation order. Keep the dashboard
  // download and status tied to the same publication as detail and PDF.
  if (
    !selected &&
    job?.status === "completed" &&
    publishedJob &&
    publishedJob.id !== job.id
  ) {
    const receipt = await getLatestTrialMatchingJob(patientId, publishedJob.id);
    if (receipt?.status !== "completed")
      throw new Response(null, { status: 404 });
    return { job: receipt, publishedJob: receipt, selected };
  }
  return { job, publishedJob, selected };
}
