import {
  AtomIcon,
  BookOpenCheckIcon,
  FlaskConicalIcon,
  SearchIcon,
  StethoscopeIcon,
} from "lucide-react";
import { Link } from "react-router";

import { PageHeader } from "~/components/layout/page-header";
import { Card, CardContent } from "~/components/ui/card";
import { AppInfo } from "~/lib/config";
import { isPatientRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { patientRoutes } from "~/lib/routes";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/reports";

export const meta: Route.MetaFunction = ({ matches }) => {
  const title =
    getMetaDictionary(matches).supportWorkspace.layout.categories.clinical;
  return [{ title: `${title} · ${AppInfo.name}` }];
};

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("supportWorkspace.layout.categories.clinical"),
    to: patientRoutes.reports(),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw new Response(null, { status: 404 });
  }
  await requirePatientWorkspaceCapability(
    request,
    user.id,
    "clinical-report.read",
  );
  return null;
}

export default function PatientReportsRoute() {
  const translations = useTranslations();
  const title = translations.supportWorkspace.layout.categories.clinical;
  const sidebar = translations.dashboard.sidebar.items;
  const reports = [
    {
      label: sidebar.guidelines,
      to: patientRoutes.guidelines(),
      icon: BookOpenCheckIcon,
    },
    {
      label: sidebar.trials,
      to: patientRoutes.trials(),
      icon: FlaskConicalIcon,
    },
    {
      label: translations.dashboard.getSecondOpinion,
      to: patientRoutes.secondOpinion(),
      icon: StethoscopeIcon,
    },
    {
      label: sidebar.deepSearch,
      to: patientRoutes.deepSearch(),
      icon: SearchIcon,
    },
    {
      label: sidebar.molecularTumorBoard,
      to: patientRoutes.molecularTumorBoard(),
      icon: AtomIcon,
    },
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader title={title} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {reports.map(({ label, to, icon: Icon }) => (
          <Card key={to}>
            <CardContent className="p-0">
              <Link
                to={to}
                className="flex min-h-11 items-center gap-3 px-4 py-4 font-medium transition-colors hover:bg-muted/50"
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span>{label}</span>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
