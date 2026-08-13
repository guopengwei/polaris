import { data } from "react-router";
import { isAdminRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { listShadowTrialCandidateOperations } from "~/lib/services/trial-candidate-assessment-generation.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/admin.trial-candidate-assessment-shadow-runs";

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isAdminRole(user.role)) throw new Response(null, { status: 404 });
  const requestedLimit = Number(new URL(request.url).searchParams.get("limit"));
  const runs = await listShadowTrialCandidateOperations(
    db,
    Number.isFinite(requestedLimit) ? requestedLimit : 50,
  );
  return data(
    { mode: "historical-shadow-monitoring", runs },
    {
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
