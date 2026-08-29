import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { useTranslations } from "~/lib/i18n/context";
import { getAdminOperationsHealth } from "~/lib/services/admin-operations-health.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/operations";

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") throw new Response(null, { status: 403 });
  return { health: await getAdminOperationsHealth() };
}

export default function AdminOperationsRoute({
  loaderData: { health },
}: Route.ComponentProps) {
  const { admin, common } = useTranslations();
  const metrics = [
    [admin.dashboard.exportJobs.title, health.activeJobs],
    [admin.dashboard.audit.title, health.failedJobs],
    [admin.cache.table.title, health.pendingEmails],
    [admin.nav.auditLog, health.deadLetters],
    [admin.dashboard.metrics.pendingExports.title, health.activeRuns],
  ] as const;
  return (
    <div className="space-y-6">
      <PageHeader
        title={admin.nav.systemSettings}
        description={admin.cache.description}
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {metrics.map(([label, value]) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{label}</CardTitle>
            </CardHeader>
            <CardContent className="font-semibold text-2xl">
              {value}
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{common.labels.features}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Badge
            variant={health.releases.caregiverManage ? "default" : "secondary"}
          >
            {admin.nav.caregivers}:{" "}
            {health.releases.caregiverManage
              ? common.patientContextSnapshot.defaults.yes
              : common.patientContextSnapshot.defaults.no}
          </Badge>
          <Badge
            variant={
              health.releases.professionalWorkflows ? "default" : "secondary"
            }
          >
            {admin.nav.roles}:{" "}
            {health.releases.professionalWorkflows
              ? common.patientContextSnapshot.defaults.yes
              : common.patientContextSnapshot.defaults.no}
          </Badge>
        </CardContent>
      </Card>
    </div>
  );
}
