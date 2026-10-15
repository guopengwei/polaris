import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { ReportArtifact } from "~/components/reports/report-artifact";
import { isPatientRole } from "~/lib/constants/roles";
import { loadReportArtifact } from "~/lib/services/report-artifact.server";
import { requireUser } from "~/middlewares/auth-guard";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) throw new Response(null, { status: 404 });
  return loadReportArtifact({
    request,
    patientId: user.id,
    reportType: params.reportType,
    reportId: params.reportId,
  });
}
export default function PatientReportArtifact() {
  return <ReportArtifact data={useLoaderData<typeof loader>()} />;
}
