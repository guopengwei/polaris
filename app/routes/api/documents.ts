import { data } from "react-router";
import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  DocumentStorageError,
  uploadPatientDocument,
} from "~/lib/services/document-storage.server";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { DocumentMutationResponse } from "~/types/documents";
import type { Route } from "./+types/documents";

const logger = /* @__PURE__ */ createLogger("api.documents");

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
  const idempotencyKey = formData.get("idempotencyKey");
  const requestedPatientId = formData.get("patientId");
  const traceId = crypto.randomUUID();

  let patientId = user.id;
  let billingUserId = user.id;
  let languageUser: { id: string; role: unknown } = user;

  if (isPatientRole(user.role)) {
    patientId = user.id;
    billingUserId = user.id;
  } else if (isCaregiverRole(user.role)) {
    if (typeof requestedPatientId !== "string" || !requestedPatientId.trim()) {
      return data<DocumentMutationResponse>(
        {
          status: "error",
          message: uiCopy.common.messages.patientIdRequired,
        },
        { status: 400 },
      );
    }

    const access = await requirePatientWorkspaceCapability(
      request,
      requestedPatientId.trim(),
      "document.write",
    );
    patientId = access.patientId;
    billingUserId = access.billingOwner.userId;
    languageUser = { id: patientId, role: "patient" };
  } else {
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: uploadMessages.onlyPatientsCanUploadDocuments,
      },
      { status: 403 },
    );
  }

  const effectiveLanguage = await resolveEffectiveAiLanguageResolution({
    request,
    user: languageUser,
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
      patientId,
      billingUserId,
      actorId: user.id,
      userRole: user.role,
      env: context.cloudflare.env,
      file: fileEntry,
      title: typeof title === "string" ? title : undefined,
      documentType: typeof documentType === "string" ? documentType : undefined,
      idempotencyKey:
        typeof idempotencyKey === "string" ? idempotencyKey : undefined,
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
    logger.error("[documents.action] Unexpected error", undefined, error);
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
