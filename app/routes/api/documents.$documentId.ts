import { data } from "react-router";

import { isPatientRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  DocumentStorageError,
  deletePatientDocument,
  updatePatientDocumentMetadata,
} from "~/lib/services/document-storage.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { DocumentMutationResponse } from "~/types/documents";
import type { Route } from "./+types/documents.$documentId";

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

  if (!isPatientRole(user.role)) {
    return data<DocumentMutationResponse>(
      { status: "error", message: messages.onlyPatientsCanManageDocuments },
      { status: 403 },
    );
  }

  try {
    if (request.method.toUpperCase() === "PATCH") {
      const payload = await parseBody(request);
      await updatePatientDocumentMetadata({
        patientId: user.id,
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
        patientId: user.id,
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
    console.error("Document mutation failed", error);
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
