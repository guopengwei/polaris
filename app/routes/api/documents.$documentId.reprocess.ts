import { type ActionFunctionArgs, data } from "react-router";
import { isPatientRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  DocumentActionError,
  enqueueDocumentRetry,
} from "~/lib/services/document-actions.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { DocumentMutationResponse } from "~/types/documents";

const logger = /* @__PURE__ */ createLogger(
  "api.documents.$documentId.reprocess",
);

type CloudflareActionArgs = ActionFunctionArgs & {
  context: ActionFunctionArgs["context"] & {
    cloudflare: { env: Env };
  };
};

export async function action({
  request,
  params,
  context,
}: CloudflareActionArgs) {
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;

  if (request.method.toUpperCase() !== "POST") {
    return data<DocumentMutationResponse>(
      { status: "error", message: uiCopy.common.messages.methodNotAllowed },
      { status: 405 },
    );
  }

  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    return data<DocumentMutationResponse>(
      { status: "error", message: messages.onlyPatientsCanReprocessDocuments },
      { status: 403 },
    );
  }

  if (!params.documentId) {
    return data<DocumentMutationResponse>(
      { status: "error", message: messages.missingDocumentReference },
      { status: 400 },
    );
  }

  try {
    const languageResolution = await resolveEffectiveAiLanguageResolution({
      request,
      user,
    });
    recordAiLanguageResolution({
      env: context.cloudflare.env,
      feature: "documents.reprocess",
      userRole: user.role,
      resolution: languageResolution,
    });
    const languageOverride = languageResolution.language;

    await enqueueDocumentRetry({
      patientId: user.id,
      documentId: params.documentId,
      actorId: user.id,
      env: context.cloudflare.env,
      languageOverride,
      uiLanguage: language,
    });

    return data<DocumentMutationResponse>({
      status: "success",
      message: messages.documentReprocessingRequested,
      documentId: params.documentId,
    });
  } catch (error) {
    if (error instanceof DocumentActionError) {
      return data<DocumentMutationResponse>(
        { status: "error", message: error.message },
        { status: error.statusCode },
      );
    }
    logger.error("Failed to enqueue document reprocess", undefined, error);
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: messages.requestFailed,
      },
      { status: 500 },
    );
  }
}
