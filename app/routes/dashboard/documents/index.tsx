import { data, redirect } from "react-router";
import { DocumentsClient } from "~/components/documents/documents-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { isPatientRole } from "~/lib/constants/roles";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/index";

export const meta: Route.MetaFunction = () => [{ title: "Document Hub" }];

export const handle = {
  breadcrumb: () => ({ label: "Documents", to: "../documents" }),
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
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="text-xl">Your Document Hub</CardTitle>
            <CardDescription>
              This is your central space for all health records. Track their
              status and see AI-powered insights as they're generated.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <DocumentsClient
            patientId={patientId}
            initialStatus={initialStatus}
          />
        </CardContent>
      </Card>
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
