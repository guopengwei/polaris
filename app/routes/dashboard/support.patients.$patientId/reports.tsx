import { Link } from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { Card, CardContent } from "~/components/ui/card";
import { useTranslations } from "~/lib/i18n/context";
import { supportPatientRoutes } from "~/lib/routes";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import type { Route } from "./+types/reports";

export async function loader({ request, params }: Route.LoaderArgs) {
  const patientId = params.patientId;
  if (!patientId) throw new Response(null, { status: 400 });
  await requirePatientWorkspaceCapability(
    request,
    patientId,
    "clinical-report.read",
  );
  return { patientId };
}

export default function SupportPatientReportsRoute({
  loaderData: { patientId },
}: Route.ComponentProps) {
  const t = useTranslations().supportWorkspace.layout;
  const reports = [
    [t.tabs.guidelines, supportPatientRoutes.guidelines(patientId)],
    [t.tabs.trials, supportPatientRoutes.trials(patientId)],
    [t.tabs["second-opinion"], supportPatientRoutes.secondOpinion(patientId)],
    [t.tabs["deep-search"], supportPatientRoutes.deepSearch(patientId)],
    [
      t.tabs["molecular-tumor-board"],
      supportPatientRoutes.molecularTumorBoard(patientId),
    ],
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader as="h2" size="md" title={t.categories.clinical} />
      <div className="grid gap-3 sm:grid-cols-2">
        {reports.map(([label, to]) => (
          <Card key={to}>
            <CardContent className="p-0">
              <Link
                to={to}
                className="flex min-h-11 items-center px-4 py-4 font-medium hover:bg-muted/50"
              >
                {label}
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
