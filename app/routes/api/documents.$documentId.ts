import { eq } from "drizzle-orm";
import { data } from "react-router";
import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { documents } from "~/lib/database/schema";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  DocumentStorageError,
  deletePatientDocument,
  updatePatientDocumentMetadata,
} from "~/lib/services/document-storage.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { DocumentMutationResponse } from "~/types/documents";
import type { Route } from "./+types/documents.$documentId";

const logger = /* @__PURE__ */ createLogger("api.documents.$documentId");

export async function action({ request, params, context }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;

  if (!params.documentId) {
    return data<DocumentMutationResponse>(
      { status: "error", message: messages.missingDocumentReference },
      { status: 400 },
    );
  }

  let patientId = user.id;

  if (isPatientRole(user.role)) {
    patientId = user.id;
  } else if (isCaregiverRole(user.role)) {
    const targetDocument = await db.query.documents.findFirst({
      where: eq(documents.id, params.documentId),
      columns: { patientId: true },
    });

    if (!targetDocument) {
      return data<DocumentMutationResponse>(
        { status: "error", message: messages.documentNotFound },
        { status: 404 },
      );
    }

    try {
      await resolveProxyContext(user.id, targetDocument.patientId);
    } catch (error) {
      if (error instanceof Response) {
        const status = error.status;
        return data<DocumentMutationResponse>(
          {
            status: "error",
            message:
              status === 404
                ? messages.documentNotFound
                : messages.onlyPatientsCanManageDocuments,
          },
          { status },
        );
      }
      throw error;
    }
    patientId = targetDocument.patientId;
  } else {
    return data<DocumentMutationResponse>(
      { status: "error", message: messages.onlyPatientsCanManageDocuments },
      { status: 403 },
    );
  }

  try {
    if (request.method.toUpperCase() === "PATCH") {
      const payload = await parseBody(request);
      await updatePatientDocumentMetadata({
        patientId,
        documentId: params.documentId,
        actorId: user.id,
        title: typeof payload.title === "string" ? payload.title : undefined,
        documentType:
          typeof payload.documentType === "string"
            ? payload.documentType
            : undefined,
        documentDate:
          typeof payload.documentDate === "string" ||
          payload.documentDate === null
            ? payload.documentDate
            : undefined,
        uiLanguage: language,
      });

      return data<DocumentMutationResponse>({
        status: "success",
        message: messages.documentDetailsUpdated,
        documentId: params.documentId,
      });
    }

    if (request.method.toUpperCase() === "DELETE") {
      await deletePatientDocument({
        patientId,
        documentId: params.documentId,
        env: context.cloudflare.env,
        uiLanguage: language,
      });
      return data<DocumentMutationResponse>({
        status: "success",
        message: messages.documentRemoved,
        documentId: params.documentId,
      });
    }

    return data<DocumentMutationResponse>(
      { status: "error", message: uiCopy.common.messages.methodNotAllowed },
      { status: 405 },
    );
  } catch (error) {
    if (error instanceof DocumentStorageError) {
      return data<DocumentMutationResponse>(
        { status: "error", message: error.message },
        { status: error.statusCode },
      );
    }
    logger.error("Document mutation failed", undefined, error);
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: messages.requestFailed,
      },
      { status: 500 },
    );
  }
}

async function parseBody(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const json = await request.json();
    return typeof json === "object" && json !== null
      ? (json as Record<string, unknown>)
      : {};
  }
  if (contentType.includes("form")) {
    const formData = await request.formData();
    return Object.fromEntries(formData.entries());
  }
  return {};
}
