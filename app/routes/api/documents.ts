import { data } from "react-router";

import { isPatientRole } from "~/lib/constants/roles";
import {
  DocumentStorageError,
  uploadPatientDocument,
} from "~/lib/services/document-storage.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";
import type { DocumentMutationResponse } from "~/types/documents";
import type { Route } from "./+types/documents";

export const middleware = [requireAuth];

export async function action({ request, context }: Route.ActionArgs) {
  if (request.method.toUpperCase() !== "POST") {
    return data<DocumentMutationResponse>(
      { status: "error", message: "Method not allowed." },
      { status: 405 },
    );
  }

  const { user } = requireUser();
  if (!isPatientRole(user.role)) {
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: "Only patients can upload documents.",
      },
      { status: 403 },
    );
  }

  const formData = await request.formData();
  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return data<DocumentMutationResponse>(
      { status: "error", message: "Document file is required." },
      { status: 400 },
    );
  }

  const title = formData.get("title");
  const documentType = formData.get("documentType");

  try {
    const result = await uploadPatientDocument({
      patientId: user.id,
      actorId: user.id,
      env: context.cloudflare.env,
      file: fileEntry,
      title: typeof title === "string" ? title : undefined,
      documentType: typeof documentType === "string" ? documentType : undefined,
    });

    return data<DocumentMutationResponse>(
      {
        status: "success",
        message: "Document uploaded. Processing has started.",
        documentId: result.documentId,
        warnings: result.warnings,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof DocumentStorageError) {
      return data<DocumentMutationResponse>(
        { status: "error", message: error.message },
        { status: error.statusCode },
      );
    }
    console.error("Document upload failed", error);
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: "We could not upload this document. Please try again.",
      },
      { status: 500 },
    );
  }
}
