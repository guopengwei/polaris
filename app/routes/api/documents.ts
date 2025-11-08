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
  const traceId = crypto.randomUUID();
  const log = createUploadRouteLogger(traceId);
  log.info("request_received", {
    method: request.method,
    url: request.url,
  });

  if (request.method.toUpperCase() !== "POST") {
    log.warn("invalid_method", { method: request.method });
    return data<DocumentMutationResponse>(
      { status: "error", message: "Method not allowed.", traceId },
      { status: 405 },
    );
  }

  const { user } = requireUser();
  log.info("request_authenticated", {
    userId: user.id,
    role: user.role,
  });

  if (!isPatientRole(user.role)) {
    log.warn("non_patient_upload_attempt", {
      userId: user.id,
      role: user.role,
    });
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: "Only patients can upload documents.",
        traceId,
      },
      { status: 403 },
    );
  }

  const formData = await request.formData();
  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    log.warn("missing_file", { hasFile: Boolean(fileEntry) });
    return data<DocumentMutationResponse>(
      { status: "error", message: "Document file is required.", traceId },
      { status: 400 },
    );
  }

  const title = formData.get("title");
  const documentType = formData.get("documentType");

  try {
    log.info("upload_invocation", {
      fileName: fileEntry.name,
      sizeBytes: fileEntry.size,
      mimeType: fileEntry.type,
      title,
      documentType,
    });

    const result = await uploadPatientDocument({
      patientId: user.id,
      actorId: user.id,
      env: context.cloudflare.env,
      file: fileEntry,
      title: typeof title === "string" ? title : undefined,
      documentType: typeof documentType === "string" ? documentType : undefined,
      traceId,
    });

    log.info("upload_success", {
      documentId: result.documentId,
      warnings: result.warnings,
    });

    return data<DocumentMutationResponse>(
      {
        status: "success",
        message: "Document uploaded. Processing has started.",
        documentId: result.documentId,
        warnings: result.warnings,
        traceId,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof DocumentStorageError) {
      log.warn("upload_failed_storage_error", {
        statusCode: error.statusCode,
        message: error.message,
      });
      return data<DocumentMutationResponse>(
        { status: "error", message: error.message, traceId },
        { status: error.statusCode },
      );
    }
    log.error("upload_failed_unexpected_error", {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: "We could not upload this document. Please try again.",
        traceId,
      },
      { status: 500 },
    );
  }
}

function createUploadRouteLogger(traceId: string) {
  const scope = "[documents.upload]";
  return {
    info(event: string, details?: Record<string, unknown>) {
      console.log(scope, { traceId, event, ...details });
    },
    warn(event: string, details?: Record<string, unknown>) {
      console.warn(scope, { traceId, event, ...details });
    },
    error(event: string, details?: Record<string, unknown>) {
      console.error(scope, { traceId, event, ...details });
    },
  };
}
