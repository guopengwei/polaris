import { ArrowLeftIcon, DownloadIcon, FileTextIcon } from "lucide-react";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  data,
  type FetcherWithComponents,
  href,
  Link,
  redirect,
  useFetcher,
  useNavigate,
  useParams,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";

import { DateConfidenceBadge } from "~/components/documents/inline-document-date";
import { DashboardPage } from "~/components/layout/dashboard-shell";
import { PageHeader } from "~/components/layout/page-header";
import { ReportMedicalNotice } from "~/components/reports/ReportMedicalNotice";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Markdown } from "~/components/ui/markdown";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Textarea } from "~/components/ui/textarea";
import { isPatientRole } from "~/lib/constants/roles";
import {
  getDocumentDateInputState,
  getInitialDocumentDateInputValue,
  isLowConfidenceUploadFallbackDocumentDate,
} from "~/lib/documents/document-date-input";
import {
  getCurrentDocumentFullText,
  shouldLoadDocumentText,
} from "~/lib/documents/document-full-text";
import { usePollingSignatureRevalidation } from "~/lib/hooks/use-polling-signature-revalidation";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import {
  DocumentActionError,
  type DocumentQueueEnv,
  enqueueDocumentRetry,
  updateDocumentPriority,
} from "~/lib/services/document-actions.server";
import {
  createDocumentAnnotation,
  DocumentAnnotationError,
  type DocumentAnnotationRecord as DocumentAnnotationModel,
} from "~/lib/services/document-annotations.server";
import {
  DocumentInsightError,
  updateDocumentMarkdown,
} from "~/lib/services/document-insights.server";
import {
  type DocumentTextPayload,
  getPatientDocumentDetail,
} from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { DocumentMutationResponse } from "~/types/documents";
import type { Route } from "./+types/documents.$documentId";

type DocumentDetail = Awaited<ReturnType<typeof getPatientDocumentDetail>>;
type DocumentDetailData = Exclude<DocumentDetail, null>;
type DocumentJobsPollPayload = {
  signature: string;
  documentStatus: DocumentDetailData["document"]["status"];
  hasPendingJobs: boolean;
  jobs: Array<{
    id: string;
    status: DocumentDetailData["jobs"][number]["status"];
    currentStage: DocumentDetailData["jobs"][number]["currentStage"];
    updatedAt: string | null;
    completedAt: string | null;
    lastError: string | null;
  }>;
};

import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";

export const meta: Route.MetaFunction = ({ data: loaderData, matches }) => {
  const detail = loaderData as DocumentDetail | undefined;
  const metaT = getMetaDictionary(matches).dashboard.documents.detail;
  const title = detail?.document?.title ?? metaT.metaTitle;
  return [{ title: `${title} · ${metaT.metaTitleDocument}` }];
};

export function shouldRevalidate({
  formAction,
  formMethod,
  currentParams,
  defaultShouldRevalidate,
}: {
  formAction?: string;
  formMethod?: string;
  currentParams: { documentId?: string };
  defaultShouldRevalidate: boolean;
}) {
  if (
    formMethod?.toUpperCase() === "DELETE" &&
    currentParams.documentId &&
    isDeletingCurrentDocument(formAction, currentParams.documentId)
  ) {
    return false;
  }
  return defaultShouldRevalidate;
}

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: DocumentDetail | undefined,
  ) => {
    const label =
      loaderData?.document?.title ??
      t("dashboard.documents.detail.documentDetail");
    return [
      {
        label: t("dashboard.documents.detail.breadcrumb"),
        to: href("/dashboard/documents"),
      },
      { label },
    ];
  },
};

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const documentId = params.documentId;

  if (!documentId) {
    throw new Response(uiCopy.common.messages.invalidRequest, { status: 400 });
  }

  const detail = await getPatientDocumentDetail(user.id, documentId);
  if (!detail) {
    throw new Response(uiCopy.notFound.pageNotFoundDetail, { status: 404 });
  }

  return data(detail as DocumentDetailData);
}

function isDeletingCurrentDocument(
  formAction: string | undefined,
  currentDocumentId: string,
) {
  if (!formAction) {
    return false;
  }
  try {
    const actionUrl = new URL(formAction, "http://localhost");
    return actionUrl.pathname === `/api/documents/${currentDocumentId}`;
  } catch {
    return false;
  }
}

type DocumentActionResponse = {
  status: "success" | "error";
  message: string;
  annotation?: DocumentAnnotationModel;
};

type DocumentActionFetcher = FetcherWithComponents<DocumentActionResponse>;

function parseIsoDateTime(value: string) {
  const dateOnlyMatch = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]) - 1;
    const day = Number(dateOnlyMatch[3]);
    const date = new Date(year, month, day);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : new Date(timestamp);
}

function useDateTimeFormatter() {
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);

  const formatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, {
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return new Intl.DateTimeFormat(getIntlLocaleTag(undefined), {
        dateStyle: "medium",
        timeStyle: "short",
      });
    }
  }, [localeTag]);

  return useCallback(
    (value: string) => {
      const parsed = parseIsoDateTime(value);
      return parsed ? formatter.format(parsed) : value;
    },
    [formatter],
  );
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const { user } = await requireUser(request);

  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;
  const documentId = params.documentId;

  if (!documentId) {
    return data<DocumentActionResponse>(
      { status: "error", message: messages.missingDocumentReference },
      { status: 400 },
    );
  }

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
          patientId: user.id,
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
          user.id,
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
          patientId: user.id,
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
          patientId: user.id,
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

    console.error("Document action error", error);
    return data<DocumentActionResponse>(
      {
        status: "error",
        message: messages.requestFailed,
      },
      { status: 500 },
    );
  }
}

export default function DocumentDetailRoute({
  loaderData,
}: {
  loaderData: DocumentDetailData;
}) {
  const translations = useTranslations();
  const t = translations.dashboard.documents;
  const common = translations.common;
  const { document, jobs, insight, annotations } = loaderData;
  const annotationFetcher = useFetcher<DocumentActionResponse>();
  const metadataFetcher = useFetcher<DocumentMutationResponse>();
  const deleteFetcher = useFetcher<DocumentMutationResponse>();
  const revalidator = useRevalidator();
  const navigate = useNavigate();
  const { proxyPatientId } = useParams();
  const [annotationList, setAnnotationList] =
    useState<DocumentAnnotationModel[]>(annotations);
  const annotationWasSubmitting = useRef(false);
  const metadataWasSubmitting = useRef(false);
  const deleteWasSubmitting = useRef(false);
  const optimisticAnnotationId = useRef<string | null>(null);
  const [localJobs, setLocalJobs] = useState(jobs);
  const [localDocumentStatus, setLocalDocumentStatus] = useState(
    document.status,
  );
  const pendingJobs = useMemo(
    () => localJobs.filter((job) => isActiveOrPendingLlmJobStatus(job.status)),
    [localJobs],
  );
  const hasPendingJobs = pendingJobs.length > 0;
  const needsManualReview =
    localDocumentStatus === "manual_review" ||
    localJobs.some((job) => job.status === "needs_manual_review");
  const handlePollingSignature = usePollingSignatureRevalidation({
    isActive: hasPendingJobs,
    revalidate: revalidator.revalidate,
  });
  const documentsBasePath = proxyPatientId
    ? `/dashboard/managed-patients/${proxyPatientId}/documents`
    : "/dashboard/documents";
  const pollingUrl = hasPendingJobs
    ? proxyPatientId
      ? `/api/poll/document-jobs?documentId=${document.id}&patientId=${proxyPatientId}`
      : `/api/poll/document-jobs?documentId=${document.id}`
    : null;

  useTargetedPolling<DocumentJobsPollPayload, (typeof pendingJobs)[number]>({
    url: pollingUrl,
    isEnabled: hasPendingJobs,
    pendingItems: pendingJobs,
    intervals: { shortMs: 3000, mediumMs: 4000, longMs: 6000 },
    onData: (payload) => {
      if (payload?.documentStatus) {
        setLocalDocumentStatus(payload.documentStatus);
      }
      if (payload?.jobs) {
        setLocalJobs((previous) =>
          previous.map((job) => {
            const next = payload.jobs.find((item) => item.id === job.id);
            return next
              ? {
                  ...job,
                  status: next.status,
                  currentStage: next.currentStage,
                  completedAt: next.completedAt,
                  lastError: next.lastError,
                }
              : job;
          }),
        );
      }
      handlePollingSignature(payload?.signature, {
        revalidateOnlyWhen: () => !payload?.hasPendingJobs,
      });
    },
  });

  useEffect(() => {
    setLocalJobs(jobs);
  }, [jobs]);

  useEffect(() => {
    setLocalDocumentStatus(document.status);
  }, [document.status]);

  useEffect(() => {
    setAnnotationList(annotations);
    optimisticAnnotationId.current = null;
  }, [annotations]);

  useEffect(() => {
    const isSubmitting = annotationFetcher.state !== "idle";
    if (annotationWasSubmitting.current && !isSubmitting) {
      const result = annotationFetcher.data;
      if (result?.status === "success" && result.annotation) {
        const annotation = result.annotation;
        setAnnotationList((prev) => {
          const withoutOptimistic = prev.filter(
            (item) =>
              item.id !== optimisticAnnotationId.current &&
              item.id !== annotation.id,
          );
          return [annotation, ...withoutOptimistic];
        });
        optimisticAnnotationId.current = null;
        if (deleteFetcher.data?.status !== "success") {
          revalidator.revalidate();
        }
      } else if (result?.status === "error" && optimisticAnnotationId.current) {
        setAnnotationList((prev) =>
          prev.filter((item) => item.id !== optimisticAnnotationId.current),
        );
        optimisticAnnotationId.current = null;
      }
    }
    annotationWasSubmitting.current = isSubmitting;
  }, [
    annotationFetcher.state,
    annotationFetcher.data,
    revalidator,
    deleteFetcher.data,
  ]);

  useEffect(() => {
    const isSubmitting = metadataFetcher.state !== "idle";
    if (metadataWasSubmitting.current && !isSubmitting) {
      if (metadataFetcher.data?.status === "success") {
        toast.success(metadataFetcher.data.message);
        if (deleteFetcher.data?.status !== "success") {
          revalidator.revalidate();
        }
      } else if (metadataFetcher.data?.status === "error") {
        toast.error(metadataFetcher.data.message);
      }
    }
    metadataWasSubmitting.current = isSubmitting;
  }, [
    metadataFetcher.state,
    metadataFetcher.data,
    revalidator,
    deleteFetcher.data,
  ]);

  useEffect(() => {
    const isSubmitting = deleteFetcher.state !== "idle";
    if (deleteWasSubmitting.current && !isSubmitting) {
      if (deleteFetcher.data?.status === "success") {
        toast.success(deleteFetcher.data.message);
        navigate(documentsBasePath, { replace: true });
      } else if (deleteFetcher.data?.status === "error") {
        toast.error(deleteFetcher.data.message);
      }
    }
    deleteWasSubmitting.current = isSubmitting;
  }, [deleteFetcher.state, deleteFetcher.data, navigate, documentsBasePath]);

  const handleAnnotationOptimistic = useCallback(
    (entry: DocumentAnnotationModel) => {
      optimisticAnnotationId.current = entry.id;
      setAnnotationList((prev) => [entry, ...prev]);
    },
    [],
  );

  const formatDateTime = useDateTimeFormatter();
  const uploadedAt = document.uploadedAt
    ? formatDateTime(document.uploadedAt)
    : common.messages.unknown;
  const documentTitle =
    document.title || document.documentType || t.untitledDocument;
  const documentDownloadUrl = `/api/documents/${document.id}/download`;
  const documentInlineUrl = `${documentDownloadUrl}?disposition=inline`;

  return (
    <DashboardPage measure="reader" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link to={documentsBasePath} prefetch="intent">
            <ArrowLeftIcon className="me-2 size-4 rtl:rotate-180" aria-hidden />
            {t.detail.backToDocuments}
          </Link>
        </Button>
        <DocumentStatusBadge
          status={localDocumentStatus}
          needsManualReview={needsManualReview}
        />
      </div>

      <div className="space-y-1">
        <h1 className="font-semibold text-xl tracking-tight">
          {documentTitle}
        </h1>
        <p className="text-muted-foreground text-sm">
          {t.detail.uploaded} {uploadedAt}
        </p>
        <div className="pt-2">
          <Button variant="secondary" size="sm" asChild>
            <a href={documentDownloadUrl} download>
              <DownloadIcon className="me-2 size-4" />
              {t.detail.downloadOriginalButton}
            </a>
          </Button>
        </div>
      </div>

      <DocumentPreviewPanel
        documentId={document.id}
        documentTitle={documentTitle}
        uploadedAt={uploadedAt}
        clinicalImplications={insight?.clinicalImplications ?? null}
        insightSummary={insight?.summary ?? null}
        insightUpdatedAt={insight?.updatedAt ?? null}
        needsManualReview={needsManualReview}
        sourceType={document.sourceType}
        annotations={annotationList}
        annotationFetcher={annotationFetcher}
        onAddAnnotationOptimistic={handleAnnotationOptimistic}
        currentUserId={document.patientId}
        documentUrl={documentInlineUrl}
        downloadUrl={documentDownloadUrl}
        proxyPatientId={proxyPatientId}
      />

      <DocumentInfoPanel
        document={document}
        metadataFetcher={metadataFetcher}
        deleteFetcher={deleteFetcher}
      />
    </DashboardPage>
  );
}

function DocumentPreviewPanel({
  documentId,
  documentTitle,
  uploadedAt,
  clinicalImplications,
  insightSummary,
  insightUpdatedAt,
  needsManualReview,
  sourceType,
  annotations,
  annotationFetcher,
  onAddAnnotationOptimistic,
  currentUserId,
  documentUrl,
  downloadUrl,
  proxyPatientId,
}: {
  documentId: string;
  documentTitle: string;
  uploadedAt: string;
  clinicalImplications: string | null;
  insightSummary: string | null;
  insightUpdatedAt: string | null;
  needsManualReview: boolean;
  sourceType: string;
  annotations: DocumentAnnotationModel[];
  annotationFetcher: DocumentActionFetcher;
  onAddAnnotationOptimistic: (annotation: DocumentAnnotationModel) => void;
  currentUserId: string;
  documentUrl?: string;
  downloadUrl: string;
  proxyPatientId?: string;
}) {
  const translations = useTranslations();
  const { detail: t } = translations.dashboard.documents;
  const common = translations.common;
  const formatRelativeTime = useRelativeTimeFormatter();
  const fullTextFetcher = useFetcher<DocumentTextPayload>();
  const manualReviewFetcher = useFetcher<DocumentMutationResponse>();
  const [tabValue, setTabValue] = useState("summary");
  const [reviewDraft, setReviewDraft] = useState("");
  const reviewDraftDocumentId = useRef<string | null>(null);
  const reviewDraftTouched = useRef(false);
  const reviewDraftPrefilledDocumentId = useRef<string | null>(null);
  const manualReviewWasSubmitting = useRef(false);
  const reviewInputId = useId();
  const [note, setNote] = useState("");
  const [excerptInput, setExcerptInput] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [lastRequestedFullTextDocumentId, setLastRequestedFullTextDocumentId] =
    useState<string | null>(null);
  const [
    lastRequestedFullTextInsightUpdatedAt,
    setLastRequestedFullTextInsightUpdatedAt,
  ] = useState<string | null>(null);
  const isSavingAnnotation = annotationFetcher.state !== "idle";
  const fullTextUrl = useMemo(() => {
    const path = `/api/documents/${documentId}/markdown`;
    return proxyPatientId
      ? `${path}?patientId=${encodeURIComponent(proxyPatientId)}`
      : path;
  }, [documentId, proxyPatientId]);
  const documentTextTabValue = tabValue === "review" ? "full-text" : tabValue;
  const shouldLoadFullText = shouldLoadDocumentText({
    tabValue: documentTextTabValue,
    fetcherState: fullTextFetcher.state,
    payload: fullTextFetcher.data,
    documentId,
    insightUpdatedAt,
    lastRequestedDocumentId: lastRequestedFullTextDocumentId,
    lastRequestedInsightUpdatedAt: lastRequestedFullTextInsightUpdatedAt,
  });

  useEffect(() => {
    if (annotationFetcher.data?.status === "error") {
      setLocalError(annotationFetcher.data.message);
    } else if (annotationFetcher.data?.status === "success") {
      setLocalError(null);
      if (!annotationFetcher.formData) {
        setNote("");
        setExcerptInput("");
      }
    }
  }, [annotationFetcher.data, annotationFetcher.formData]);

  useEffect(() => {
    if (tabValue === "original" && !documentUrl) {
      setTabValue("summary");
    }
  }, [tabValue, documentUrl]);

  const fullText = getCurrentDocumentFullText(fullTextFetcher.data, documentId);

  useEffect(() => {
    if (reviewDraftDocumentId.current !== documentId) {
      reviewDraftDocumentId.current = documentId;
      reviewDraftTouched.current = false;
      reviewDraftPrefilledDocumentId.current = null;
      setReviewDraft("");
    }
  }, [documentId]);

  useEffect(() => {
    if (
      fullText &&
      !reviewDraftTouched.current &&
      reviewDraftPrefilledDocumentId.current !== documentId
    ) {
      reviewDraftPrefilledDocumentId.current = documentId;
      setReviewDraft(fullText);
    }
  }, [documentId, fullText]);

  useEffect(() => {
    const isSubmitting = manualReviewFetcher.state !== "idle";
    if (manualReviewWasSubmitting.current && !isSubmitting) {
      if (manualReviewFetcher.data?.status === "success") {
        toast.success(manualReviewFetcher.data.message);
      } else if (manualReviewFetcher.data?.status === "error") {
        toast.error(manualReviewFetcher.data.message);
      }
    }
    manualReviewWasSubmitting.current = isSubmitting;
  }, [manualReviewFetcher.data, manualReviewFetcher.state]);

  useEffect(() => {
    if (shouldLoadFullText) {
      setLastRequestedFullTextDocumentId(documentId);
      setLastRequestedFullTextInsightUpdatedAt(insightUpdatedAt);
      fullTextFetcher.load(fullTextUrl);
    }
  }, [
    documentId,
    fullTextFetcher.load,
    fullTextUrl,
    insightUpdatedAt,
    shouldLoadFullText,
  ]);

  const handleUseSelection = useCallback(() => {
    if (typeof window === "undefined") return;
    const selection = window.getSelection();
    const text = selection?.toString().trim();
    if (text) {
      setExcerptInput(text.slice(0, 500));
      setLocalError(null);
    }
  }, []);

  const handleAnnotationSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      setLocalError(null);
      const form = event.currentTarget;
      const formData = new FormData(form);
      const bodyValue = (formData.get("body") || "").toString().trim();
      if (!bodyValue) {
        event.preventDefault();
        setLocalError(t.actionMessages.noteRequired);
        return;
      }
      const excerptValue = excerptInput.trim();
      const optimisticId = `optimistic-${Date.now()}`;
      onAddAnnotationOptimistic({
        id: optimisticId,
        body: bodyValue,
        excerpt: excerptValue ? excerptValue : null,
        authorId: currentUserId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    },
    [
      excerptInput,
      currentUserId,
      onAddAnnotationOptimistic,
      t.actionMessages.noteRequired,
    ],
  );
  const isLoadingFullText =
    (tabValue === "full-text" || tabValue === "review") &&
    (fullTextFetcher.state !== "idle" || shouldLoadFullText);
  const isCompletingManualReview = manualReviewFetcher.state !== "idle";

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <PageHeader
          size="md"
          title={
            <span className="inline-flex items-center gap-2">
              <FileTextIcon className="size-5" aria-hidden />
              {documentTitle}
            </span>
          }
          description={`${t.uploaded} ${uploadedAt} · ${t.source} ${sourceType}`}
        />
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs value={tabValue} onValueChange={setTabValue}>
          <div className="border-b bg-muted/5 px-4 py-3">
            <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-2 overflow-x-auto bg-transparent p-0">
              <TabsTrigger
                value="summary"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {t.tabs.summary}
              </TabsTrigger>
              <TabsTrigger
                value="full-text"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {t.tabs.fullText}
              </TabsTrigger>
              {documentUrl ? (
                <TabsTrigger
                  value="original"
                  className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
                >
                  {t.tabs.original}
                </TabsTrigger>
              ) : null}
              {needsManualReview ? (
                <TabsTrigger
                  value="review"
                  className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
                >
                  {t.tabs.review}
                </TabsTrigger>
              ) : null}
            </TabsList>
          </div>
          <TabsContent value="summary" className="space-y-4">
            <ReportMedicalNotice />
            {clinicalImplications ? (
              <div className="rounded-lg border border-border/70 bg-background p-4 text-sm">
                <p className="font-semibold text-foreground text-sm">
                  {t.clinicalNotes}
                </p>
                <Markdown className="mt-2 text-muted-foreground">
                  {clinicalImplications}
                </Markdown>
              </div>
            ) : (
              <p className="p-4 text-muted-foreground text-sm">
                {t.notSummarized}
              </p>
            )}
          </TabsContent>
          <TabsContent value="full-text">
            <div className="rounded-lg border border-border/70 bg-muted/20 p-4">
              {fullText ? (
                <Markdown className="text-foreground">{fullText}</Markdown>
              ) : isLoadingFullText ? (
                <p className="text-muted-foreground text-sm">
                  {common.status.loading}
                </p>
              ) : (
                <p className="text-muted-foreground text-sm">
                  {t.structuredTextNotAvailable}
                </p>
              )}
            </div>
          </TabsContent>
          {documentUrl ? (
            <TabsContent value="original">
              <div className="rounded-lg border border-border/70 bg-muted/10">
                <iframe
                  src={documentUrl}
                  title={t.inlineViewer}
                  className="h-[28rem] w-full rounded-lg border-0 bg-white"
                />
                <div className="border-border/50 border-t bg-background px-4 py-2 text-right text-muted-foreground text-xs">
                  <a
                    href={downloadUrl}
                    className="font-medium text-link underline-offset-4 hover:underline"
                  >
                    {t.downloadOriginal}
                  </a>
                </div>
              </div>
            </TabsContent>
          ) : null}
          {needsManualReview ? (
            <TabsContent value="review">
              <manualReviewFetcher.Form
                method="POST"
                className="space-y-3 rounded-lg border border-amber-300 bg-amber-50/60 p-4 dark:border-amber-700 dark:bg-amber-950/20"
              >
                <input
                  type="hidden"
                  name="intent"
                  value="complete-manual-review"
                />
                {insightSummary ? (
                  <input type="hidden" name="summary" value={insightSummary} />
                ) : null}
                <div className="space-y-1">
                  <Label htmlFor={reviewInputId}>{t.tabs.review}</Label>
                  <p className="text-muted-foreground text-sm">
                    {t.reviewInstructions}
                  </p>
                </div>
                {isLoadingFullText ? (
                  <p className="text-muted-foreground text-sm">
                    {common.status.loading}
                  </p>
                ) : null}
                <Textarea
                  id={reviewInputId}
                  name="markdown"
                  value={reviewDraft}
                  onChange={(event) => {
                    reviewDraftTouched.current = true;
                    setReviewDraft(event.target.value);
                  }}
                  rows={14}
                  className="resize-y bg-background text-sm"
                  placeholder={t.reviewPlaceholder}
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!reviewDraft.trim() || isCompletingManualReview}
                  >
                    {isCompletingManualReview
                      ? t.status.saving
                      : t.markAsReviewed}
                  </Button>
                </div>
              </manualReviewFetcher.Form>
            </TabsContent>
          ) : null}
        </Tabs>
        <section className="space-y-3">
          <annotationFetcher.Form
            method="POST"
            className="space-y-3 rounded-lg border border-border/60 bg-muted/20 p-4"
            onSubmit={handleAnnotationSubmit}
          >
            <input type="hidden" name="intent" value="add-annotation" />
            <textarea
              name="body"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t.addNotePlaceholder}
              className="min-h-24 w-full rounded-md border border-border/70 bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              maxLength={2000}
            />
            <div className="space-y-2">
              <label className="flex items-center justify-between font-medium text-muted-foreground text-xs">
                <span>{t.contextOptional}</span>
                <button
                  type="button"
                  onClick={handleUseSelection}
                  className="rounded-full border border-border/60 px-2 py-1 font-medium text-[11px] text-muted-foreground transition hover:bg-muted/40"
                >
                  {t.useSelectedText}
                </button>
              </label>
              <textarea
                name="excerpt"
                value={excerptInput}
                onChange={(event) => setExcerptInput(event.target.value)}
                placeholder={t.pasteExcerptPlaceholder}
                className="min-h-16 w-full rounded-md border border-border/70 bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                maxLength={500}
              />
              <p className="text-muted-foreground text-xs">{t.maxCharacters}</p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1 text-xs">
                {localError ? (
                  <p className="text-destructive">{localError}</p>
                ) : null}
                {annotationFetcher.data ? (
                  <p
                    className={
                      annotationFetcher.data.status === "success"
                        ? "text-emerald-600"
                        : "text-destructive"
                    }
                  >
                    {annotationFetcher.data.message}
                  </p>
                ) : null}
              </div>
              <Button
                type="submit"
                size="sm"
                disabled={isSavingAnnotation}
                className="min-w-28"
              >
                {isSavingAnnotation ? t.saving : t.saveNote}
              </Button>
            </div>
          </annotationFetcher.Form>
          <div className="space-y-2">
            <p className="font-semibold text-foreground text-sm">
              {t.notesAndHighlights}
            </p>
            {annotations.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t.noAnnotations}</p>
            ) : (
              <ul className="space-y-3">
                {annotations.map((annotation) => (
                  <li
                    key={annotation.id}
                    className="rounded-lg border border-border/60 bg-muted/20 p-3 text-sm"
                  >
                    {annotation.excerpt ? (
                      <blockquote className="border-primary/40 border-s-2 ps-3 text-muted-foreground text-xs italic">
                        "{annotation.excerpt}"
                      </blockquote>
                    ) : null}
                    <Markdown className="[&>*]:overflow-wrap-anywhere mt-2 text-foreground">
                      {annotation.body}
                    </Markdown>
                    <p className="mt-2 text-muted-foreground text-xs">
                      {t.added} {formatRelativeTime(annotation.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </CardContent>
    </Card>
  );
}

function DocumentInfoPanel({
  document,
  metadataFetcher,
  deleteFetcher,
}: {
  document: DocumentDetailData["document"];
  metadataFetcher: FetcherWithComponents<DocumentMutationResponse>;
  deleteFetcher: FetcherWithComponents<DocumentMutationResponse>;
}) {
  const translations = useTranslations();
  const { detail: t, list } = translations.dashboard.documents;
  const timelineStrings = translations.dashboard.timeline;
  const isSavingMetadata = metadataFetcher.state !== "idle";
  const isDeletingDocument = deleteFetcher.state !== "idle";
  const [titleValue, setTitleValue] = useState(document.title ?? "");
  const [typeValue, setTypeValue] = useState(document.documentType ?? "");
  const [documentDateValue, setDocumentDateValue] = useState(() =>
    getInitialDocumentDateInputValue(document),
  );
  const [hasUserEditedDocumentDate, setHasUserEditedDocumentDate] =
    useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const titleInputId = useId();
  const typeInputId = useId();
  const dateInputId = useId();
  const isLowConfidenceUploadFallback =
    isLowConfidenceUploadFallbackDocumentDate(document);
  const documentDateInputState = getDocumentDateInputState({
    documentDate: document.documentDate,
    documentDateSource: document.documentDateSource,
    documentDateConfidence: document.documentDateConfidence,
    currentValue: documentDateValue,
    hasUserEditedDocumentDate,
  });
  const lowConfidenceUploadDetail = document.documentDate
    ? timelineStrings.uploadedDateDetailTemplate.replace(
        "{date}",
        document.documentDate,
      )
    : null;

  useEffect(() => {
    setTitleValue(document.title ?? "");
    setTypeValue(document.documentType ?? "");
    setDocumentDateValue(
      getInitialDocumentDateInputValue({
        documentDate: document.documentDate,
        documentDateConfidence: document.documentDateConfidence,
        documentDateSource: document.documentDateSource,
      }),
    );
    setHasUserEditedDocumentDate(false);
  }, [
    document.documentDate,
    document.documentDateConfidence,
    document.documentDateSource,
    document.documentType,
    document.title,
  ]);

  useEffect(() => {
    if (
      deleteFetcher.state === "idle" &&
      deleteFetcher.data?.status === "success"
    ) {
      setDeleteDialogOpen(false);
    }
  }, [deleteFetcher.state, deleteFetcher.data]);

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <section className="space-y-3">
          <p className="font-semibold text-sm">{t.documentDetails}</p>
          <metadataFetcher.Form
            method="PATCH"
            action={`/api/documents/${document.id}`}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label htmlFor={titleInputId} className="font-medium text-xs">
                {t.titleLabel}
              </Label>
              <Input
                id={titleInputId}
                name="title"
                value={titleValue ?? ""}
                onChange={(event) => setTitleValue(event.target.value)}
                placeholder={t.titlePlaceholder}
                className="h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={typeInputId} className="font-medium text-xs">
                {t.documentTypeLabel}
              </Label>
              <Input
                id={typeInputId}
                name="documentType"
                value={typeValue ?? ""}
                onChange={(event) => setTypeValue(event.target.value)}
                placeholder={t.documentTypePlaceholder}
                className="h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={dateInputId} className="font-medium text-xs">
                {list.table.documentDate}
              </Label>
              <Input
                id={dateInputId}
                type="date"
                name={documentDateInputState.name}
                value={documentDateInputState.value}
                onChange={(event) => {
                  setHasUserEditedDocumentDate(true);
                  setDocumentDateValue(event.target.value);
                }}
                className="h-11"
              />
              {isLowConfidenceUploadFallback ? (
                <DateConfidenceBadge
                  label={timelineStrings.dateUnknown}
                  detail={lowConfidenceUploadDetail}
                  className="pt-1"
                />
              ) : null}
            </div>
            <Button type="submit" size="sm" disabled={isSavingMetadata}>
              {isSavingMetadata ? t.saving : t.saveChanges}
            </Button>
          </metadataFetcher.Form>
        </section>

        <div className="space-y-3 rounded-lg border border-border/70 bg-muted/30 p-4 text-xs">
          <p className="font-semibold text-destructive text-sm">
            {t.dangerZone}
          </p>
          <p className="text-muted-foreground">{t.dangerZoneDescription}</p>
          <AlertDialog
            open={deleteDialogOpen}
            onOpenChange={setDeleteDialogOpen}
          >
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm">
                {t.deleteDocument}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t.deleteDocumentTitle}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t.deleteDocumentDescription}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t.cancel}</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  disabled={isDeletingDocument}
                  onClick={() =>
                    deleteFetcher.submit(null, {
                      method: "DELETE",
                      action: `/api/documents/${document.id}`,
                    })
                  }
                >
                  {isDeletingDocument ? t.deleting : t.delete}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}

function DocumentStatusBadge({
  status,
  needsManualReview = false,
}: {
  status: DocumentDetailData["document"]["status"];
  needsManualReview?: boolean;
}) {
  const statusLabels = useTranslations().dashboard.documents.list.filters;
  const styles: Record<string, string> = {
    pending: "bg-amber-100 text-amber-900",
    processing: "bg-sky-100 text-sky-900",
    manual_review: "bg-amber-100 text-amber-900 border border-amber-300",
    ready: "bg-emerald-100 text-emerald-900",
    failed: "bg-rose-100 text-rose-900",
    archived: "bg-muted text-muted-foreground",
  };
  const isManualReview = needsManualReview || status === "manual_review";
  const resolvedStatus = (
    isManualReview ? "manual_review" : status
  ) as DocumentDetailData["document"]["status"];
  const label = statusLabels[resolvedStatus] ?? resolvedStatus;
  const tone = styles[resolvedStatus];
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 font-medium text-xs capitalize ${tone ?? "bg-muted text-muted-foreground"}`}
    >
      {label}
    </span>
  );
}
