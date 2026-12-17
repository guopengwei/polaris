import { sanitizeTransitionError } from "@workers/shared/llm-jobs/runtime";
import {
  completedTrialPublication,
  loadTrialPublicationRows,
} from "@workers/shared/trial-publication";
import { and, eq } from "drizzle-orm";
import { data } from "react-router";

import { db } from "~/lib/database/db.server";
import { llmJobs } from "~/lib/database/schema";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patients.$patientId.trial-candidate-assessments.$assessmentId.status";

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const { patientId, assessmentId } = params;
  if (!patientId || !assessmentId) {
    return data({ error: "identifier_required" }, { status: 400 });
  }
  await assertPatientCapability(
    user.id,
    patientId,
    "clinical-report.read",
    "Forbidden",
  );
  const single = new URL(request.url).searchParams.get("single") === "1";
  const job = await db.query.llmJobs.findFirst({
    columns: {
      id: true,
      status: true,
      lastError: true,
      updatedAt: true,
    },
    where: and(
      eq(llmJobs.id, assessmentId),
      eq(llmJobs.patientId, patientId),
      eq(llmJobs.worker, "trial-matcher"),
      eq(
        llmJobs.jobType,
        single ? "single-trial-assessment" : "trial-candidate-assessment",
      ),
    ),
  });
  if (!job) throw new Response(null, { status: 404 });

  let status = job.status === "canceled" ? "failed" : job.status;
  if (single && status === "completed") {
    const publication = await completedTrialPublication(db, patientId, job.id);
    if (
      !publication ||
      publication.matchCount < 1 ||
      (await loadTrialPublicationRows(db, publication)).length !==
        publication.matchCount
    )
      status = "failed";
  }
  return data(
    {
      assessmentId: job.id,
      status,
      updatedAt: job.updatedAt.toISOString(),
      errorCode:
        job.status === "failed" ? sanitizeTransitionError(job.lastError) : null,
      destination:
        !single && status === "completed"
          ? `/api/patients/${encodeURIComponent(patientId)}/trial-candidate-assessments/${encodeURIComponent(job.id)}`
          : null,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
