import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { ReportArtifact } from "~/components/reports/report-artifact";
import { loadReportArtifact } from "~/lib/services/report-artifact.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
  if (!params.patientId) throw new Response(null, { status: 404 });
  return loadReportArtifact({
    request,
    patientId: params.patientId,
    reportType: params.reportType,
    reportId: params.reportId,
  });
}
export default function SupportReportArtifact() {
  return (
    <ReportArtifact data={useLoaderData<typeof loader>()} headingLevel="h2" />
  );
}
