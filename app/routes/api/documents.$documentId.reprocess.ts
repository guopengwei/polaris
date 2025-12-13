import { type ActionFunctionArgs, data } from "react-router";

import { isPatientRole } from "~/lib/constants/roles";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import {
  DocumentActionError,
  enqueueDocumentRetry,
} from "~/lib/services/document-actions.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { DocumentMutationResponse } from "~/types/documents";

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
  if (request.method.toUpperCase() !== "POST") {
    return data<DocumentMutationResponse>(
      { status: "error", message: "Method not allowed." },
      { status: 405 },
    );
  }

  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    return data<DocumentMutationResponse>(
      { status: "error", message: "Only patients can reprocess documents." },
      { status: 403 },
    );
  }

  if (!params.documentId) {
    return data<DocumentMutationResponse>(
      { status: "error", message: "Document reference is missing." },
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
    });

    return data<DocumentMutationResponse>({
      status: "success",
      message: "Document reprocessing requested.",
      documentId: params.documentId,
    });
  } catch (error) {
    if (error instanceof DocumentActionError) {
      return data<DocumentMutationResponse>(
        { status: "error", message: error.message },
        { status: error.statusCode },
      );
    }
    console.error("Failed to enqueue document reprocess", error);
    return data<DocumentMutationResponse>(
      {
        status: "error",
        message: "We could not reprocess this document. Please try again.",
      },
      { status: 500 },
    );
  }
}
