import { redirect } from "react-router";
import type { Route } from "./+types/index";

export async function loader({ params }: Route.LoaderArgs) {
  const proxyPatientId = params.proxyPatientId;
  if (!proxyPatientId) {
    throw new Response("Proxy patient id is required", { status: 400 });
  }

  throw redirect(`/dashboard/proxy/${proxyPatientId}/documents`);
}

export default function ProxyPatientIndexRoute() {
  return null;
}
