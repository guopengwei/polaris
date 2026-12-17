import { clinicalSummaryGenerationKey } from "@workers/lib/genai/text-generation-contract";
import { getRuntimeEnv } from "@workers/shared/bindings";
import type { LoaderFunctionArgs } from "react-router";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { readSummaryObservation } from "~/lib/services/clinical-summary-request.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const patientId = new URL(request.url).searchParams.get("patientId")?.trim();
  if (!patientId) throw new Response(null, { status: 400 });
  await requireSupportWorkspaceUser(request, patientId);
  const { language } = await resolveRequestLanguage(request);
  const env = getRuntimeEnv();
  const signature = await readSummaryObservation(
    patientId,
    language,
    Boolean(env.AI_QUEUE),
    clinicalSummaryGenerationKey(env),
  );
  return Response.json(
    { signature },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
