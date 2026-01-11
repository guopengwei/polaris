import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";

const NEW_ROUTE = "/dashboard/rnd-contribution" as const;

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  throw redirect(`${NEW_ROUTE}${url.search}`);
}

export default function DataMarketplaceRedirectRoute() {
  return null;
}
