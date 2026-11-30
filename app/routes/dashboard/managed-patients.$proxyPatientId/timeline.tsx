import { data, href } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { getPatientTimeline } from "~/lib/services/patient-dashboard.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/timeline";

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.dashboard?.timeline?.pageTitle);

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: { proxyPatientId?: string },
  ) => ({
    label: t("dashboard.timeline.breadcrumb"),
    to: loaderData?.proxyPatientId
      ? href("/dashboard/managed-patients/:proxyPatientId/timeline", {
          proxyPatientId: loaderData.proxyPatientId,
        })
      : undefined,
  }),
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw new Response("forbidden", { status: 403 });
  }
  const proxyPatientId = params.proxyPatientId;
  if (!proxyPatientId) {
    throw new Response("proxy_patient_id_required", { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);
  const language = await resolveEffectiveAiLanguage({ request, user });
  return data({
    proxyPatientId,
    timelinePromise: getPatientTimeline(proxyPatient.id, {
      limit: 120,
      language,
    }),
  });
}

export { default } from "~/routes/dashboard/timeline";
