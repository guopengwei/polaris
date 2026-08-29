import type { LoaderFunctionArgs } from "react-router";
import { redirectPreservingQuery } from "~/lib/routes/redirects.server";

export function loader({ request }: LoaderFunctionArgs) {
  return redirectPreservingQuery(request, "/settings/credits");
}

export default function BillingCompatibilityRedirect() {
  return null;
}
