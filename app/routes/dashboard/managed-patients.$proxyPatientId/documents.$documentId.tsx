import { data, href } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  DocumentActionError,
  type DocumentQueueEnv,
  enqueueDocumentRetry,
  updateDocumentPriority,
} from "~/lib/services/document-actions.server";
import {
  createDocumentAnnotation,
  DocumentAnnotationError,
} from "~/lib/services/document-annotations.server";
import {
  DocumentInsightError,
  updateDocumentMarkdown,
} from "~/lib/services/document-insights.server";
import { getPatientDocumentDetail } from "~/lib/services/patient-dashboard.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import DocumentDetailRoute, {
  meta,
  shouldRevalidate,
} from "~/routes/dashboard/documents.$documentId";
import type { Route } from "./+types/documents.$documentId";

type DocumentDetail = Awaited<ReturnType<typeof getPatientDocumentDetail>>;
type DocumentDetailData = Exclude<DocumentDetail, null>;

type DocumentActionResponse = {
  status: "success" | "error";
  message: string;
  annotation?: {
    id: string;
    excerpt: string | null;
    body: string;
    authorId: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  };
};

export { meta, shouldRevalidate };

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: DocumentDetailData | undefined,
  ) => {
    const label =
      loaderData?.document?.title ??
      t("dashboard.documents.detail.documentDetail");
    const proxyPatientId = loaderData?.document?.patientId;
    const to = proxyPatientId
      ? href("/dashboard/managed-patients/:proxyPatientId/documents", {
          proxyPatientId,
        })
      : href("/dashboard/support");
    return [
      {
        label: t("dashboard.documents.detail.breadcrumb"),
        to,
      },
      { label },
    ];
  },
};

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw new Response("forbidden", { status: 403 });
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const proxyPatientId = params.proxyPatientId;
  const documentId = params.documentId;

  if (!proxyPatientId || !documentId) {
    throw new Response(uiCopy.common.messages.invalidRequest, { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);
  const detail = await getPatientDocumentDetail(proxyPatient.id, documentId);
  if (!detail) {
    throw new Response(uiCopy.notFound.pageNotFoundDetail, { status: 404 });
  }

  return data(detail as DocumentDetailData);
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw new Response("forbidden", { status: 403 });
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;
  const proxyPatientId = params.proxyPatientId;
  const documentId = params.documentId;

  if (!proxyPatientId || !documentId) {
    return data<DocumentActionResponse>(
      { status: "error", message: messages.missingDocumentReference },
      { status: 400 },
    );
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);
  const patientId = proxyPatient.id;

  const formData = await request.formData();
  const intent = formData.get("intent");

  try {
    switch (intent) {
      case "retry-ingest":
      case "reprocess": {
        const isReprocess = intent === "reprocess";
        const languageResolution = await resolveEffectiveAiLanguageResolution({
          request,
          user,
        });
        recordAiLanguageResolution({
          env: context.cloudflare.env,
          feature: isReprocess
            ? "documents.reprocess"
            : "documents.retry-ingest",
          userRole: user.role,
          resolution: languageResolution,
        });
        const languageOverride = languageResolution.language;
        await enqueueDocumentRetry({
          patientId,
          documentId,
          actorId: user.id,
          env: context.cloudflare.env as DocumentQueueEnv,
          languageOverride,
          uiLanguage: language,
        });
        return data<DocumentActionResponse>({
          status: "success",
          message: isReprocess
            ? messages.documentReprocessingRequested
            : messages.retryQueued,
        });
      }
      case "set-priority": {
        const priority = formData.get("priority");
        if (priority !== "standard" && priority !== "high") {
          throw new DocumentActionError(messages.invalidPriority, 400);
        }
        await updateDocumentPriority(
          patientId,
          documentId,
          priority,
          user.id,
          language,
        );
        const priorityLabel =
          uiCopy.common.priorities[
            priority as keyof typeof uiCopy.common.priorities
          ] ?? priority;
        return data<DocumentActionResponse>({
          status: "success",
          message: messages.priorityUpdatedTemplate.replace(
            "{priority}",
            priorityLabel,
          ),
        });
      }
      case "add-annotation": {
        const body = formData.get("body");
        const excerpt = formData.get("excerpt");
        if (typeof body !== "string") {
          return data<DocumentActionResponse>(
            { status: "error", message: messages.noteRequired },
            { status: 400 },
          );
        }
        const annotation = await createDocumentAnnotation({
          patientId,
          documentId,
          authorId: user.id,
          body,
          excerpt: typeof excerpt === "string" ? excerpt : undefined,
          uiLanguage: language,
        });
        return data<DocumentActionResponse>({
          status: "success",
          message: messages.annotationAdded,
          annotation,
        });
      }
      case "complete-manual-review": {
        const markdown = formData.get("markdown");
        const summary = formData.get("summary");
        await updateDocumentMarkdown({
          documentId,
          patientId,
          actorId: user.id,
          markdown: typeof markdown === "string" ? markdown : "",
          summary: typeof summary === "string" ? summary : undefined,
          uiLanguage: language,
        });
        return data<DocumentActionResponse>({
          status: "success",
          message: messages.documentMarkdownUpdated,
        });
      }
      default:
        return data<DocumentActionResponse>(
          { status: "error", message: messages.unsupportedAction },
          { status: 400 },
        );
    }
  } catch (error) {
    if (error instanceof DocumentActionError) {
      return data<DocumentActionResponse>(
        { status: "error", message: error.message },
        { status: error.statusCode },
      );
    }

    if (error instanceof DocumentAnnotationError) {
      return data<DocumentActionResponse>(
        { status: "error", message: error.message },
        { status: error.statusCode },
      );
    }

    if (error instanceof DocumentInsightError) {
      return data<DocumentActionResponse>(
        { status: "error", message: error.message },
        { status: error.statusCode },
      );
    }

    if (error instanceof Response) {
      throw error;
    }

    console.error("Proxy document action error", error);
    return data<DocumentActionResponse>(
      {
        status: "error",
        message: messages.requestFailed,
      },
      { status: 500 },
    );
  }
}

export default DocumentDetailRoute;

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
