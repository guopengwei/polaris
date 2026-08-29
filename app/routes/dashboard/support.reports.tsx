import { Link } from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { Card, CardContent } from "~/components/ui/card";
import { isCaregiverRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { supportPatientRoutes } from "~/lib/routes";
import { getCaregiverPatients } from "~/lib/services/caregiver-access.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/support.reports";

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw new Response(null, { status: 404 });
  }
  const relationships = await getCaregiverPatients(user.id);
  return {
    patients: relationships
      .filter((relationship) => relationship.status === "accepted")
      .map((relationship) => relationship.patient),
  };
}

export default function SupportReportsRoute({
  loaderData: { patients },
}: Route.ComponentProps) {
  const translations = useTranslations();
  const title = translations.supportWorkspace.layout.categories.clinical;
  const empty = translations.dashboard.sidebarCaregiver.items.myPatients;

  return (
    <div className="space-y-6">
      <PageHeader title={title} />
      {patients.length === 0 ? (
        <p className="text-muted-foreground">{empty}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {patients.map((patient) => (
            <Card key={patient.id}>
              <CardContent className="p-0">
                <Link
                  to={supportPatientRoutes.reports(patient.id)}
                  className="flex min-h-11 items-center px-4 py-4 font-medium hover:bg-muted/50"
                >
                  {patient.name}
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
