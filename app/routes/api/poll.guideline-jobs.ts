import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import {
  fetchGuidelinePollingJobs,
  isPendingPollingStatus,
} from "~/lib/services/llm-jobs.server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { getUserLanguage } from "~/lib/services/user-language.server";
import { requireUser } from "~/middlewares/auth-guard";

function createSignature(
  jobs: Awaited<ReturnType<typeof fetchGuidelinePollingJobs>>,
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
  const audienceParam = url.searchParams.get("audience");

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
  const guidelineAudience =
    audienceParam === "caregiver" ? ("caregiver" as const) : "patient";
  const language =
    patientId === user.id ||
    guidelineAudience === "caregiver" ||
    audienceParam === "all"
      ? (
          await resolveEffectiveAiLanguageResolution({
            request,
            user,
          })
        ).language
      : await getUserLanguage(patientId);

  const jobs =
    audienceParam === "all"
      ? (
          await Promise.all([
            fetchGuidelinePollingJobs(patientId, {
              language,
              audience: "patient",
            }),
            fetchGuidelinePollingJobs(patientId, {
              language,
              audience: "caregiver",
            }),
          ])
        )
          .flat()
          .sort((a, b) => a.id.localeCompare(b.id))
      : await fetchGuidelinePollingJobs(patientId, {
          language,
          ...(guidelineAudience === "caregiver"
            ? { audience: guidelineAudience }
            : {}),
        });

  return data({
    signature: createSignature(jobs),
    hasPendingJobs: jobs.some((job) => isPendingPollingStatus(job.status)),
  });
}
