import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { fetchSecondOpinionJobs } from "~/lib/queries/second-opinion.server";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import { getUserLanguage } from "~/lib/services/user-language.server";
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
  const url = new URL(request.url);
  const patientIdParam = url.searchParams.get("patientId");

  if (patientIdParam !== null && !patientIdParam.trim()) {
    return data({ error: "patientId is required" }, { status: 400 });
  }

  const patientId = patientIdParam?.trim() ?? user.id;
  await assertPatientAccess(user.id, user.role, patientId);
  const language =
    patientId === user.id
      ? (
          await resolveEffectiveAiLanguageResolution({
            request,
            user,
          })
        ).language
      : await getUserLanguage(patientId);

  const jobs = await fetchSecondOpinionJobs(patientId, {
    language,
    includeCandidAssessment: false,
  });

  return data({
    signature: createSignature(jobs),
    hasPendingJobs: jobs.some(
      (job) => job.status === "queued" || job.status === "processing",
    ),
  });
}
