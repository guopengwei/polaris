import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  const consentId = params.consentId;
  if (!patientId || !consentId) {
    throw new Response(null, { status: 400 });
  }

  const url = new URL(request.url);
  throw redirect(
    `/dashboard/caregiver/${patientId}/rnd-contribution/receipt/${consentId}${url.search}`,
  );
}

export default function SupportMarketplaceReceiptRedirectRoute() {
  return null;
}
