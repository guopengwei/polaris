import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { fetchGuidelineJobs } from "~/lib/queries/guidelines.server";
import { requireUser } from "~/middlewares/auth-guard";

function createSignature(
  jobs: Awaited<ReturnType<typeof fetchGuidelineJobs>>,
): string {
  return jobs
    .map((job) =>
      [
        job.id,
        job.status,
        job.currentStage ?? "",
        job.attempts,
        job.startedAt ?? "",
        job.completedAt ?? "",
        job.lastError ?? "",
      ].join("|"),
    )
    .join("~");
}

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });

  const jobs = await fetchGuidelineJobs(user.id, {
    language: languageResolution.language,
  });

  return data({
    signature: createSignature(jobs),
    hasPendingJobs: jobs.some(
      (job) => job.status === "queued" || job.status === "processing",
    ),
  });
}
