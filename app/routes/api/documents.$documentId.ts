import { data } from "react-router";

import { isPatientRole } from "~/lib/constants/roles";
import {
  deletePatientDocument,
  DocumentStorageError,
  updatePatientDocumentMetadata,
} from "~/lib/services/document-storage.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";
import type { DocumentMutationResponse } from "~/types/documents";
import type { Route } from "./+types/documents.$documentId";

export const middleware = [requireAuth];

export async function action({ request, params, context }: Route.ActionArgs) {
  const { user } = requireUser();
  if (!params.documentId) {
    return data<DocumentMutationResponse>(
      { status: "error", message: "Document reference is missing." },
      { status: 400 },
    );
  }

  if (!isPatientRole(user.role)) {
    return data<DocumentMutationResponse>(
      { status: "error", message: "Only patients can manage documents." },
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
      });

      return data<DocumentMutationResponse>({
        status: "success",
        message: "Document details updated.",
        documentId: params.documentId,
      });
    }

    if (request.method.toUpperCase() === "DELETE") {
      await deletePatientDocument({
        patientId: user.id,
        documentId: params.documentId,
        env: context.cloudflare.env,
      });
      return data<DocumentMutationResponse>({
        status: "success",
        message: "Document removed.",
        documentId: params.documentId,
      });
    }

    return data<DocumentMutationResponse>(
      { status: "error", message: "Method not allowed." },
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
        message: "We could not complete this request. Please try again.",
      },
      { status: 500 },
    );
  }
}

async function parseBody(
  request: Request,
): Promise<Record<string, unknown>> {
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
