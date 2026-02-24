import { data } from "react-router";

import { isPatientRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  DocumentStorageError,
  uploadPatientDocument,
} from "~/lib/services/document-storage.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { DocumentMutationResponse } from "~/types/documents";
import type { Route } from "./+types/documents";

export async function action({ request, context }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  const languageResolution = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(languageResolution.language);
  const uploadMessages = uiCopy.dashboard.documents.upload.messages;

  if (request.method.toUpperCase() !== "POST") {
    return data<DocumentMutationResponse>(
      { status: "error", message: uiCopy.common.messages.methodNotAllowed },
      { status: 405 },
    );
  }

  if (!isPatientRole(user.role)) {
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: uploadMessages.onlyPatientsCanUploadDocuments,
      },
      { status: 403 },
    );
  }

  const formData = await request.formData();
  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return data<DocumentMutationResponse>(
      { status: "error", message: uploadMessages.documentFileRequired },
      { status: 400 },
    );
  }

  const title = formData.get("title");
  const documentType = formData.get("documentType");
  const traceId = crypto.randomUUID();
  const effectiveLanguage = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  recordAiLanguageResolution({
    env: context.cloudflare.env,
    feature: "documents.upload",
    userRole: user.role,
    resolution: effectiveLanguage,
    traceId,
  });

  try {
    const result = await uploadPatientDocument({
      patientId: user.id,
      actorId: user.id,
      userRole: user.role,
      env: context.cloudflare.env,
      file: fileEntry,
      title: typeof title === "string" ? title : undefined,
      documentType: typeof documentType === "string" ? documentType : undefined,
      traceId,
      language: effectiveLanguage.language,
      uiLanguage: languageResolution.language,
    });

    const headers =
      typeof languageResolution.setCookie === "string"
        ? { "Set-Cookie": languageResolution.setCookie }
        : undefined;

    return data<DocumentMutationResponse>(
      {
        status: "success",
        message: uploadMessages.processingStarted,
        documentId: result.documentId,
        warnings: result.warnings,
        traceId,
      },
      { status: 201, headers },
    );
  } catch (error) {
    if (error instanceof PaymentRequiredError) {
      const headers =
        typeof languageResolution.setCookie === "string"
          ? { "Set-Cookie": languageResolution.setCookie }
          : undefined;
      return data<DocumentMutationResponse>(
        {
          status: "error",
          errorCode: "payment_required",
          message: uploadMessages.paymentRequiredToast,
          creditBalance: error.creditBalance,
          freeTrialRemaining: error.freeTrialRemaining,
          traceId,
        },
        { status: 402, headers },
      );
    }
    if (error instanceof DocumentStorageError) {
      return data<DocumentMutationResponse>(
        {
          status: "error",
          message: error.message,
          traceId,
          existingDocumentId: error.metadata?.existingDocumentId as
            | string
            | undefined,
        },
        { status: error.statusCode },
      );
    }
    console.error("[documents.action] Unexpected error:", error);
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: uploadMessages.uploadFailed,
        traceId,
      },
      { status: 500 },
    );
  }
}
