import { data } from "react-router";
import { DocumentsClient } from "~/components/documents/documents-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/index";

export const meta: Route.MetaFunction = () => [{ title: "Documents" }];

export const handle = {
  breadcrumb: () => ({ label: "Documents", to: "../documents" }),
};

export async function loader({ context, request }: Route.LoaderArgs) {
  const user = requireUser(context);
  const sp = new URL(request.url).searchParams;
  const status = sp.get("status");

  return data({
    patientId: user.user?.id || "",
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
            <CardTitle className="text-xl">Documents</CardTitle>
            <CardDescription>
              Monitor ingestion progress and track AI insights as they arrive.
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
