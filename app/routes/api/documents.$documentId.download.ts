import { db } from "~/lib/database/db.server";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/documents.$documentId.download";

export const middleware = [requireAuth];

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const { user } = requireUser();
  const documentId = params.documentId;
  if (!documentId) {
    return new Response("Missing document reference.", { status: 400 });
  }

  const record = await db.query.documents.findFirst({
    where: (fields, { eq }) => eq(fields.id, documentId),
  });

  if (!record) {
    return new Response("Document not found.", { status: 404 });
  }

  await assertPatientAccess(user.id, user.role, record.patientId);

  const object = await context.cloudflare.env.R2.get(record.storageKey);
  if (!object) {
    return new Response("Document data unavailable.", { status: 404 });
  }

  const url = new URL(request.url);
  const disposition =
    url.searchParams.get("disposition") === "inline" ? "inline" : "attachment";
  const filename = buildDownloadFilename(record.title, record.storageKey);

  return new Response(object.body, {
    headers: {
      "Content-Type": record.contentType ?? "application/octet-stream",
      "Content-Disposition": `${disposition}; filename="${filename}"`,
    },
  });
}

function buildDownloadFilename(title: string | null, storageKey: string) {
  const fallback = storageKey.split("/").pop() || "document";
  const base = title?.trim().replace(/"/g, "'") || fallback.replace(/"/g, "'");
  return base;
}
