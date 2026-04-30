import type { Route } from "./+types/upload.managed-patient.$token";

export function loader(_args: Route.LoaderArgs) {
  throw new Response("Public upload is not implemented yet.", { status: 501 });
}

export default function ManagedPatientUploadPlaceholder() {
  return null;
}
