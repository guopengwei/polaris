import { redirect } from "react-router";
import { getPatientActionDetails } from "./patient-action-queries.server";
import { resolvePatientAction } from "./patient-action-resolution.server";

/** Old text-only submissions retain a draft and open the complete guided form. */
export async function saveLegacyDocumentReviewDraft(input: {
  request: Request;
  patientId: string;
  actorId: string;
  documentId: string;
  markdown: string;
}) {
  const details = await getPatientActionDetails(
    input.patientId,
    input.actorId,
    `document:${input.documentId}`,
  );
  await resolvePatientAction({
    patientId: input.patientId,
    actorId: input.actorId,
    issueId: details.issue.id,
    expectedRevision: details.issue.revision,
    sourceFingerprint: details.issue.fingerprint,
    idempotencyKey: crypto.randomUUID(),
    saveForLater: true,
    decision: { type: "document", markdown: input.markdown },
  });
  const destination = new URL(input.request.url);
  destination.pathname = destination.pathname.replace(/\.data$/u, "");
  destination.searchParams.delete("_routes");
  destination.searchParams.delete("_data");
  destination.searchParams.set("attention", details.issue.id);
  return redirect(destination.pathname + destination.search);
}
