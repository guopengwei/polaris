import { data, type LoaderFunctionArgs, useParams } from "react-router";
import { PatientActionList } from "~/components/patient/attention/action-list";
import { useAttentionCopy } from "~/lib/i18n/attention-copy";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { getPatientActions } from "~/lib/services/patient-action-queries.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/needs-attention";
export async function loader({ request, params }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const patientId = params.patientId ?? params.proxyPatientId ?? user.id;
  const { language } = await resolveRequestLanguage(request);
  return data(
    {
      actions: await getPatientActions(patientId, user.id),
      language,
      title: getMergedDictionary(language).attention.title,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export const meta: Route.MetaFunction = ({ data }) =>
  data ? [{ title: data.title }] : [];
export default function NeedsAttention({ loaderData }: Route.ComponentProps) {
  const copy = useAttentionCopy();
  const scoped = Boolean(useParams().patientId);
  const Heading = scoped ? "h2" : "h1";
  return (
    <section className="space-y-5">
      <Heading className="font-semibold text-xl">{copy.title}</Heading>
      <p className="text-muted-foreground">{copy.outcome}</p>
      <PatientActionList actions={loaderData.actions} />
    </section>
  );
}
