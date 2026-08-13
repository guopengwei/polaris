import { data, href } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  getPatientTrialDetail,
  getPatientTrialMatchById,
} from "~/lib/services/clinical-trials.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import {
  getLatestTrialMatchingJob,
  triggerSingleTrialAssessment,
} from "~/lib/services/trial-matching.worker.server";
import { requireUser } from "~/middlewares/auth-guard";
import TrialDetailRoute, { meta } from "~/routes/dashboard/trials.$nctId";
import type { Route } from "./+types/trials.$nctId";

type TrialDetail = Exclude<
  Awaited<ReturnType<typeof getPatientTrialDetail>>,
  null
>;

type TrialDetailData = TrialDetail & {
  proxyPatientId: string;
};

export { meta };

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: TrialDetailData | undefined,
  ) => {
    const label = loaderData?.title ?? t("dashboard.trials.detailModal.title");
    const proxyPatientId = loaderData?.proxyPatientId;
    const to = proxyPatientId
      ? href("/dashboard/managed-patients/:proxyPatientId/trials", {
          proxyPatientId,
        })
      : href("/dashboard/support");

    return [{ label: t("dashboard.trials.breadcrumb"), to }, { label }];
  },
};

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw new Response("forbidden", { status: 403 });
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const proxyPatientId = params.proxyPatientId;
  const nctId = params.nctId;

  if (!proxyPatientId || !nctId) {
    throw new Response(uiCopy.common.messages.invalidRequest, { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);
  const job = await getLatestTrialMatchingJob(proxyPatient.id);
  const trial = await getPatientTrialDetail(
    proxyPatient.id,
    nctId,
    job
      ? {
          contextHash: job.contextHash,
          promptVersion: job.promptVersion,
          schemaVersion: job.schemaVersion,
        }
      : undefined,
  );

  if (!trial) {
    throw new Response(uiCopy.dashboard.trials.actions.trialNotFound, {
      status: 404,
    });
  }

  return data<TrialDetailData>({
    ...trial,
    proxyPatientId,
  });
}

export async function action({
  request,
  params,
  context,
}: Route.ActionArgs & { context: { cloudflare: { env: Env } } }) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw new Response("forbidden", { status: 403 });
  }

  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const actionsT = getMergedDictionary(uiLanguage).dashboard.trials.actions;
  const proxyPatientId = params.proxyPatientId;
  const nctId = params.nctId;

  if (!proxyPatientId || !nctId) {
    return data({ error: actionsT.nctIdRequired }, { status: 400 });
  }

  const { proxyPatient, billingUserId } = await resolveProxyContext(
    user.id,
    proxyPatientId,
  );

  const formData = await request.formData();
  const intent = formData.get("_intent");
  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  recordAiLanguageResolution({
    env: context.cloudflare?.env,
    feature: "trials.single",
    userRole: user.role,
    resolution: languageResolution,
  });
  const language = languageResolution.language;

  if (intent !== "assess-trial") {
    return data({ error: actionsT.unsupportedAction }, { status: 400 });
  }

  const trialId = formData.get("trialId");
  if (typeof trialId !== "string" || !trialId) {
    return data({ error: actionsT.trialIdRequired }, { status: 400 });
  }

  const normalizedNctId = nctId.trim().toUpperCase();
  const latestJob = await getLatestTrialMatchingJob(proxyPatient.id);
  const match = await getPatientTrialMatchById(
    proxyPatient.id,
    trialId,
    latestJob
      ? {
          contextHash: latestJob.contextHash,
          promptVersion: latestJob.promptVersion,
          schemaVersion: latestJob.schemaVersion,
        }
      : undefined,
  );
  const matchNctId = match?.nctId?.trim().toUpperCase();

  if (!match || matchNctId !== normalizedNctId) {
    return data({ error: actionsT.trialNotFound }, { status: 404 });
  }

  const env = context.cloudflare?.env;
  if (!env) {
    return data(
      { success: false, error: actionsT.cloudflareError },
      {
        status: 500,
      },
    );
  }

  try {
    const { jobId } = await triggerSingleTrialAssessment(env, {
      patientId: proxyPatient.id,
      trialId: match.id,
      nctId: match.nctId,
      requestedBy: billingUserId,
      userRole: user.role,
      language,
    });

    return data({ success: true, jobId });
  } catch (error) {
    if (error instanceof PaymentRequiredError) {
      return data({
        success: false,
        error: "payment_required",
        creditBalance: error.creditBalance,
        freeTrialRemaining: error.freeTrialRemaining,
      });
    }

    console.error("Failed to trigger proxy single trial assessment", error);
    return data(
      {
        success: false,
        error: error instanceof Error ? error.message : actionsT.assessError,
      },
      { status: 500 },
    );
  }
}

export default TrialDetailRoute;

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
