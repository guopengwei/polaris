import { type ActionFunctionArgs, data } from "react-router";

import { isPatientRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  DocumentInsightError,
  updateDocumentMarkdown,
} from "~/lib/services/document-insights.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { DocumentMutationResponse } from "~/types/documents";
export async function action({ request, params }: ActionFunctionArgs) {
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;

  const method = request.method.toUpperCase();
  if (method !== "PATCH") {
    return data<DocumentMutationResponse>(
      { status: "error", message: uiCopy.common.messages.methodNotAllowed },
      { status: 405 },
    );
  }

  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    return data<DocumentMutationResponse>(
      { status: "error", message: messages.onlyPatientsCanEditDocuments },
      { status: 403 },
    );
  }

  if (!params.documentId) {
    return data<DocumentMutationResponse>(
      { status: "error", message: messages.missingDocumentReference },
      { status: 400 },
    );
  }

  const payload = await readPayload(request);
  const markdown =
    typeof payload.markdown === "string" ? payload.markdown : undefined;
  const summary =
    typeof payload.summary === "string" ? payload.summary : undefined;

  if (!markdown) {
    return data<DocumentMutationResponse>(
      { status: "error", message: messages.markdownContentRequired },
      { status: 422 },
    );
  }

  try {
    await updateDocumentMarkdown({
      documentId: params.documentId,
      patientId: user.id,
      actorId: user.id,
      markdown,
      summary,
      uiLanguage: language,
    });

    return data<DocumentMutationResponse>({
      status: "success",
      message: messages.documentMarkdownUpdated,
      documentId: params.documentId,
    });
  } catch (error) {
    if (error instanceof DocumentInsightError) {
      return data<DocumentMutationResponse>(
        { status: "error", message: error.message },
        { status: error.statusCode },
      );
    }
    console.error("Failed to update document markdown", error);
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: messages.requestFailed,
      },
      { status: 500 },
    );
  }
}

async function readPayload(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      const body = await request.json();
      return typeof body === "object" && body !== null
        ? (body as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  if (contentType.includes("form")) {
    const formData = await request.formData();
    return Object.fromEntries(formData.entries());
  }
  return {};
}
