import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response(null, { status: 400 });
  }

  const url = new URL(request.url);
  throw redirect(
    `/dashboard/caregiver/${patientId}/rnd-contribution${url.search}`,
  );
}

export default function SupportMarketplaceRedirectRoute() {
  return null;
}
