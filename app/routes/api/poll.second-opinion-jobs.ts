import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { fetchSecondOpinionJobs } from "~/lib/queries/second-opinion.server";
import { requireUser } from "~/middlewares/auth-guard";

function createSignature(
  jobs: Awaited<ReturnType<typeof fetchSecondOpinionJobs>>,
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

  const jobs = await fetchSecondOpinionJobs(user.id, {
    language: languageResolution.language,
    includeCandidAssessment: false,
  });

  return data({
    signature: createSignature(jobs),
    hasPendingJobs: jobs.some(
      (job) => job.status === "queued" || job.status === "processing",
    ),
  });
}
