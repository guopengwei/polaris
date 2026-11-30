import { href } from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { getAdminMarketplaceDashboard } from "~/lib/services/admin-rnd-contribution.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/research";

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(
    getMetaDictionary(matches)?.admin?.dashboard?.researchOperations?.title,
  );

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("admin.dashboard.researchOperations.title"),
    to: href("/admin/research"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") throw new Response(null, { status: 403 });
  return { dashboard: await getAdminMarketplaceDashboard() };
}

export default function AdminResearchRoute({
  loaderData: { dashboard },
}: Route.ComponentProps) {
  const t = useTranslations().admin.dashboard;
  const metrics = [
    [t.metrics.totalCampaigns.title, dashboard.metrics.totalCampaigns],
    [t.metrics.activeConsents.title, dashboard.metrics.totalConsents],
    [t.metrics.pendingExports.title, dashboard.metrics.pendingExports],
    [t.metrics.pendingPayouts.title, dashboard.metrics.pendingPayouts],
  ] as const;
  return (
    <div className="space-y-6">
      <PageHeader
        title={t.researchOperations.title}
        description={t.researchOperations.description}
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
    </div>
  );
}
