import { data, href } from "react-router";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { getPatientTimeline } from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/timeline";

export const meta: Route.MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).dashboard.timeline.pageTitle },
];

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
  await requireUser(request);
  const proxyPatientId = params.proxyPatientId;
  if (!proxyPatientId) {
    throw new Response("proxy_patient_id_required", { status: 400 });
  }

  // Ownership already validated by the parent layout loader via resolveProxyContext.
  return data({
    proxyPatientId,
    timelinePromise: getPatientTimeline(proxyPatientId, { limit: 120 }),
  });
}

export { default } from "~/routes/dashboard/timeline";
