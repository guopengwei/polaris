import { getR2Binding } from "@workers/shared/bindings";
import { db } from "~/lib/database/db.server";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/documents.$documentId.download";

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;
  const documentId = params.documentId;
  if (!documentId) {
    return new Response(messages.missingDocumentReference, { status: 400 });
  }

  const record = await db.query.documents.findFirst({
    where: (fields, { eq }) => eq(fields.id, documentId),
  });

  if (!record) {
    return new Response(messages.documentNotFound, { status: 404 });
  }

  await assertPatientAccess(
    user.id,
    user.role,
    record.patientId,
    uiCopy.common.messages.forbidden,
  );

  const object = await getR2Binding(context.cloudflare.env).get(
    record.storageKey,
  );
  if (!object) {
    return new Response(messages.documentDataUnavailable, { status: 404 });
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
