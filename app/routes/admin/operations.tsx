import { href, Link } from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { getAdminOperationsHealth } from "~/lib/services/admin-operations-health.server";
import { formatDateTime } from "~/lib/utils";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/operations";

export const meta: Route.MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).admin.nav.operations },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("admin.nav.operations"),
    to: href("/admin/operations"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") throw new Response(null, { status: 403 });
  return { health: await getAdminOperationsHealth() };
}

export default function AdminOperationsRoute({
  loaderData: { health },
}: Route.ComponentProps) {
  const { admin, common } = useTranslations();
  const { language } = useI18n();
  const operations = admin.operations;
  const metrics = [
    [operations.activeJobs, health.activeJobs, "/admin/audit-log"],
    [
      operations.pendingDispatches,
      health.pendingDispatches,
      "/admin/audit-log",
    ],
    [operations.failedJobs, health.failedJobs, "/admin/audit-log"],
    [operations.pendingEmails, health.pendingEmails, "/admin/audit-log"],
    [operations.deadLetters, health.deadLetters, "/admin/audit-log"],
    [operations.activeRuns, health.activeRuns, "/admin/research"],
  ] as const;
  const healthLabel =
    health.status === "healthy"
      ? common.status.success
      : health.status === "warning"
        ? common.status.warning
        : health.status === "critical"
          ? common.status.error
          : operations.unavailable;
  return (
    <div className="space-y-6">
      <PageHeader
        title={admin.nav.operations}
        description={admin.cache.description}
      />
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
        role="status"
      >
        <Badge
          variant={
            health.status === "critical"
              ? "destructive"
              : health.status === "healthy"
                ? "default"
                : "secondary"
          }
        >
          {healthLabel}
        </Badge>
        <span className="text-muted-foreground text-sm">
          {admin.cache.table.headers.lastUpdated}:{" "}
          {formatDateTime(health.refreshedAt, getIntlLocaleTag(language))}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {metrics.map(([label, value, destination]) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{label}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 font-semibold text-2xl">
              <p>{value ?? operations.unavailable}</p>
              <Link to={destination} className="text-link text-sm">
                {common.actions.view}
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{operations.releaseState}</CardTitle>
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
