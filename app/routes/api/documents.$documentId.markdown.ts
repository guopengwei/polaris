import { type ActionFunctionArgs, data } from "react-router";

import { isPatientRole } from "~/lib/constants/roles";
import {
  DocumentInsightError,
  updateDocumentMarkdown,
} from "~/lib/services/document-insights.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { DocumentMutationResponse } from "~/types/documents";
export async function action({ request, params }: ActionFunctionArgs) {
  const method = request.method.toUpperCase();
  if (method !== "PATCH") {
    return data<DocumentMutationResponse>(
      { status: "error", message: "Method not allowed." },
      { status: 405 },
    );
  }

  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    return data<DocumentMutationResponse>(
      { status: "error", message: "Only patients can edit documents." },
      { status: 403 },
    );
  }

  if (!params.documentId) {
    return data<DocumentMutationResponse>(
      { status: "error", message: "Document reference is missing." },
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
      { status: "error", message: "Markdown content is required." },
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
    });

    return data<DocumentMutationResponse>({
      status: "success",
      message: "Document markdown updated.",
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
        message: "We could not update this document. Please try again.",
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
