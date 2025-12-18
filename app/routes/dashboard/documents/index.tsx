import { data, href, redirect } from "react-router";
import { DocumentsClient } from "~/components/documents/documents-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { ScrollToTop } from "~/components/ui/scroll-to-top";
import { isPatientRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/index";

export const meta: Route.MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).dashboard.documents.breadcrumb },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.documents.breadcrumb"),
    to: href("/dashboard/documents"),
  }),
};

export async function loader({ request, context: _context }: Route.LoaderArgs) {
  const session = await requireUser(request.headers);
  if (!session.user || !isPatientRole(session.user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const sp = new URL(request.url).searchParams;
  const status = sp.get("status");

  return data({
    patientId: session.user.id,
    initialStatus: status ?? "all",
  });
}

export default function DocumentsRoute({
  loaderData: { patientId, initialStatus },
}: Route.ComponentProps) {
  const { documents: t } = useTranslations().dashboard;
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="text-xl">{t.pageTitle}</CardTitle>
            <CardDescription>{t.pageDescription}</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <DocumentsClient
            patientId={patientId}
            initialStatus={initialStatus}
          />
        </CardContent>
      </Card>
      <ScrollToTop />
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
