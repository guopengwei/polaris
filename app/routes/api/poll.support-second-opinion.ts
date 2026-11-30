import type { LoaderFunctionArgs } from "react-router";
import { getSupportSecondOpinionView } from "~/lib/services/support-second-opinion-observation.server";
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";
import { getUserLanguage } from "~/lib/services/user-language.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const patientId = new URL(request.url).searchParams.get("patientId")?.trim();
  if (!patientId) throw new Response(null, { status: 400 });
  const { canManage } = await ensureFeatureAccess({
    request,
    patientId,
    feature: "second-opinion",
    requireManage: false,
  });
  const language = await getUserLanguage(patientId);
  const { signature } = await getSupportSecondOpinionView(
    patientId,
    language,
    canManage,
  );
  return Response.json(
    { signature },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
