import {
  ArrowLeftIcon,
  CalendarClockIcon,
  DownloadIcon,
  FileTextIcon,
  HistoryIcon,
  ListChecksIcon,
  SparklesIcon,
  Trash,
} from "lucide-react";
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
  useRevalidator,
} from "react-router";
import { toast } from "sonner";

import { PageHeader } from "~/components/layout/page-header";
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
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Markdown } from "~/components/ui/markdown";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Textarea } from "~/components/ui/textarea";
import { isPatientRole } from "~/lib/constants/roles";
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
import { getPatientDocumentDetail } from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { DocumentMutationResponse } from "~/types/documents";
import type { Route } from "./+types/documents.$documentId";

type DocumentDetail = Awaited<ReturnType<typeof getPatientDocumentDetail>>;
type DocumentDetailData = Exclude<DocumentDetail, null>;

import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { TranslationDictionary } from "~/lib/i18n/types";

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
    throw redirect("/dashboard/caregiver");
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

  const formatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(language, {
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return new Intl.DateTimeFormat("en", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    }
  }, [language]);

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
    throw redirect("/dashboard/caregiver");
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
      case "retry-ingest": {
        const languageResolution = await resolveEffectiveAiLanguageResolution({
          request,
          user,
        });
        recordAiLanguageResolution({
          env: context.cloudflare.env,
          feature: "documents.retry-ingest",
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
          message: messages.retryQueued,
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
  const formatRelativeTime = useRelativeTimeFormatter();
  const t = translations.dashboard.documents;
  const common = translations.common;
  const { document, jobs, insight, auditTrail, entities, annotations } =
    loaderData;
  const retryFetcher = useFetcher<DocumentActionResponse>();
  const priorityFetcher = useFetcher<DocumentActionResponse>();
  const annotationFetcher = useFetcher<DocumentActionResponse>();
  const metadataFetcher = useFetcher<DocumentMutationResponse>();
  const deleteFetcher = useFetcher<DocumentMutationResponse>();
  const markdownFetcher = useFetcher<DocumentMutationResponse>();
  const reprocessFetcher = useFetcher<DocumentMutationResponse>();
  const revalidator = useRevalidator();
  const navigate = useNavigate();
  const [annotationList, setAnnotationList] =
    useState<DocumentAnnotationModel[]>(annotations);
  const retryWasSubmitting = useRef(false);
  const priorityWasSubmitting = useRef(false);
  const annotationWasSubmitting = useRef(false);
  const metadataWasSubmitting = useRef(false);
  const deleteWasSubmitting = useRef(false);
  const optimisticAnnotationId = useRef<string | null>(null);
  const markdownWasSubmitting = useRef(false);
  const reprocessWasSubmitting = useRef(false);
  const [markdownDraft, setMarkdownDraft] = useState(insight?.markdown ?? "");

  // Auto-revalidate when document is processing
  useEffect(() => {
    const latestJob = jobs[0];
    if (
      latestJob &&
      (latestJob.status === "processing" || latestJob.status === "queued")
    ) {
      const interval = setInterval(() => {
        revalidator.revalidate();
      }, 3000); // Poll every 3 seconds
      return () => clearInterval(interval);
    }
  }, [jobs, revalidator]);

  useEffect(() => {
    setMarkdownDraft(insight?.markdown ?? "");
  }, [insight?.markdown]);

  useEffect(() => {
    setAnnotationList(annotations);
    optimisticAnnotationId.current = null;
  }, [annotations]);

  useEffect(() => {
    const isSubmitting = retryFetcher.state !== "idle";
    if (retryWasSubmitting.current && !isSubmitting) {
      if (
        retryFetcher.data?.status === "success" &&
        deleteFetcher.data?.status !== "success"
      ) {
        revalidator.revalidate();
      }
    }
    retryWasSubmitting.current = isSubmitting;
  }, [retryFetcher.state, retryFetcher.data, revalidator, deleteFetcher.data]);

  useEffect(() => {
    const isSubmitting = priorityFetcher.state !== "idle";
    if (priorityWasSubmitting.current && !isSubmitting) {
      if (
        priorityFetcher.data?.status === "success" &&
        deleteFetcher.data?.status !== "success"
      ) {
        revalidator.revalidate();
      }
    }
    priorityWasSubmitting.current = isSubmitting;
  }, [
    priorityFetcher.state,
    priorityFetcher.data,
    revalidator,
    deleteFetcher.data,
  ]);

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
        navigate("/dashboard/documents", { replace: true });
      } else if (deleteFetcher.data?.status === "error") {
        toast.error(deleteFetcher.data.message);
      }
    }
    deleteWasSubmitting.current = isSubmitting;
  }, [deleteFetcher.state, deleteFetcher.data, navigate]);

  useEffect(() => {
    const isSubmitting = markdownFetcher.state !== "idle";
    if (markdownWasSubmitting.current && !isSubmitting) {
      if (markdownFetcher.data?.status === "success") {
        toast.success(markdownFetcher.data.message);
        if (deleteFetcher.data?.status !== "success") {
          revalidator.revalidate();
        }
      } else if (markdownFetcher.data?.status === "error") {
        toast.error(markdownFetcher.data.message);
      }
    }
    markdownWasSubmitting.current = isSubmitting;
  }, [
    markdownFetcher.state,
    markdownFetcher.data,
    revalidator,
    deleteFetcher.data,
  ]);

  useEffect(() => {
    const isSubmitting = reprocessFetcher.state !== "idle";
    if (reprocessWasSubmitting.current && !isSubmitting) {
      if (reprocessFetcher.data?.status === "success") {
        toast.success(reprocessFetcher.data.message);
        if (deleteFetcher.data?.status !== "success") {
          revalidator.revalidate();
        }
      } else if (reprocessFetcher.data?.status === "error") {
        toast.error(reprocessFetcher.data.message);
      }
    }
    reprocessWasSubmitting.current = isSubmitting;
  }, [
    reprocessFetcher.state,
    reprocessFetcher.data,
    revalidator,
    deleteFetcher.data,
  ]);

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
  const lastTouched = formatRelativeTime(
    document.updatedAt ?? new Date().toISOString(),
  );
  const documentTitle =
    document.title || document.documentType || t.untitledDocument;
  const documentDownloadUrl = `/api/documents/${document.id}/download`;
  const documentInlineUrl = `${documentDownloadUrl}?disposition=inline`;
  const extractionMetadata = insight?.extractionMetadata ?? null;
  const isMarkdownSubmitting = markdownFetcher.state !== "idle";
  const isReprocessing = reprocessFetcher.state !== "idle";
  const markdownHasContent = markdownDraft.trim().length > 0;
  const isMarkdownDirty = markdownDraft !== (insight?.markdown ?? "");
  const canSaveMarkdown = markdownHasContent && isMarkdownDirty;
  const canMarkReviewed = markdownHasContent;
  const isGeminiExtraction =
    insight?.extractionMethod?.startsWith("gemini") ?? false;
  const addMarkdownBeforeSave = t.detail.validation.addMarkdownBeforeSave;
  const addMarkdownBeforeReview = t.detail.validation.addMarkdownBeforeReview;
  const handleMarkdownSave = useCallback(() => {
    if (!markdownHasContent) {
      toast.error(addMarkdownBeforeSave);
      return;
    }
    const formData = new FormData();
    formData.set("markdown", markdownDraft);
    if (insight?.summary) {
      formData.set("summary", insight.summary);
    }
    markdownFetcher.submit(formData, {
      method: "patch",
      action: `/api/documents/${document.id}/markdown`,
    });
  }, [
    addMarkdownBeforeSave,
    document.id,
    insight?.summary,
    markdownDraft,
    markdownFetcher,
    markdownHasContent,
  ]);

  const handleMarkReviewed = useCallback(() => {
    if (!markdownHasContent) {
      toast.error(addMarkdownBeforeReview);
      return;
    }
    const formData = new FormData();
    formData.set("markdown", markdownDraft);
    if (insight?.summary) {
      formData.set("summary", insight.summary);
    }
    markdownFetcher.submit(formData, {
      method: "patch",
      action: `/api/documents/${document.id}/markdown`,
    });
  }, [
    addMarkdownBeforeReview,
    document.id,
    insight?.summary,
    markdownDraft,
    markdownFetcher,
    markdownHasContent,
  ]);

  const handleReprocess = useCallback(() => {
    const formData = new FormData();
    reprocessFetcher.submit(formData, {
      method: "post",
      action: `/api/documents/${document.id}/reprocess`,
    });
  }, [document.id, reprocessFetcher]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link to={href("/dashboard/documents")} prefetch="intent">
            <ArrowLeftIcon className="mr-2 size-4" aria-hidden />
            {t.detail.backToDocuments}
          </Link>
        </Button>
        <DocumentStatusBadge
          status={document.status}
          needsManualReview={jobs.some(
            (job) => job.status === "needs_manual_review",
          )}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <DocumentPreviewPanel
          documentTitle={documentTitle}
          uploadedAt={uploadedAt}
          insightSummary={insight?.summary ?? null}
          tokenCount={insight?.tokenCount ?? null}
          highlights={insight?.highlights ?? []}
          markdown={insight?.markdown ?? null}
          extractedText={insight?.extractedText ?? null}
          clinicalImplications={insight?.clinicalImplications ?? null}
          reviewedAt={insight?.reviewedAt ?? null}
          reviewedBy={insight?.reviewedBy ?? null}
          isGeminiExtraction={isGeminiExtraction}
          markdownDraft={markdownDraft}
          onMarkdownChange={setMarkdownDraft}
          onMarkdownSave={handleMarkdownSave}
          onMarkReviewed={handleMarkReviewed}
          isMarkdownSaving={isMarkdownSubmitting}
          canSaveMarkdown={canSaveMarkdown}
          canMarkReviewed={canMarkReviewed}
          sourceType={document.sourceType}
          annotations={annotationList}
          annotationFetcher={annotationFetcher}
          onAddAnnotationOptimistic={handleAnnotationOptimistic}
          currentUserId={document.patientId}
          documentUrl={documentInlineUrl}
          downloadUrl={documentDownloadUrl}
        />
        <DocumentSummaryPanel
          document={document}
          uploadedAt={uploadedAt}
          lastTouched={lastTouched}
          retryFetcher={retryFetcher}
          priorityFetcher={priorityFetcher}
          metadataFetcher={metadataFetcher}
          deleteFetcher={deleteFetcher}
          insight={insight}
          extractionMetadata={extractionMetadata}
          onRequestReprocess={handleReprocess}
          isReprocessing={isReprocessing}
          downloadUrl={documentDownloadUrl}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <InsightCard insight={insight} />
        <EntitiesCard entities={entities} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <JobHistory jobs={jobs} />
        <RevisionHistoryCard auditTrail={auditTrail} documentId={document.id} />
      </div>
    </div>
  );
}

function DocumentPreviewPanel({
  documentTitle,
  uploadedAt,
  insightSummary,
  tokenCount,
  highlights,
  markdown,
  extractedText,
  clinicalImplications,
  reviewedAt,
  reviewedBy,
  isGeminiExtraction,
  markdownDraft,
  onMarkdownChange,
  onMarkdownSave,
  onMarkReviewed,
  isMarkdownSaving,
  canSaveMarkdown,
  canMarkReviewed,
  sourceType,
  annotations,
  annotationFetcher,
  onAddAnnotationOptimistic,
  currentUserId,
  documentUrl,
  downloadUrl,
}: {
  documentTitle: string;
  uploadedAt: string;
  insightSummary: string | null;
  tokenCount: number | null;
  highlights: string[];
  markdown: string | null;
  extractedText: string | null;
  clinicalImplications: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  isGeminiExtraction: boolean;
  markdownDraft: string;
  onMarkdownChange: (value: string) => void;
  onMarkdownSave: () => void;
  onMarkReviewed: () => void;
  isMarkdownSaving: boolean;
  canSaveMarkdown: boolean;
  canMarkReviewed: boolean;
  sourceType: string;
  annotations: DocumentAnnotationModel[];
  annotationFetcher: DocumentActionFetcher;
  onAddAnnotationOptimistic: (annotation: DocumentAnnotationModel) => void;
  currentUserId: string;
  documentUrl?: string;
  downloadUrl: string;
}) {
  const { detail: t } = useTranslations().dashboard.documents;
  const formatRelativeTime = useRelativeTimeFormatter();
  const [tabValue, setTabValue] = useState("quick-take");
  const [note, setNote] = useState("");
  const [excerptInput, setExcerptInput] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const highlightItems = useMemo(
    () => buildHighlightItems(highlights),
    [highlights],
  );
  const isSavingAnnotation = annotationFetcher.state !== "idle";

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
      setTabValue("quick-take");
    }
  }, [tabValue, documentUrl]);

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

  const reviewedLabel = useMemo(() => {
    if (!reviewedAt) return t.status.notReviewed;
    const distance = formatRelativeTime(reviewedAt);
    const reviewer =
      reviewedBy && reviewedBy !== currentUserId
        ? t.status.reviewedByCareTeam
        : "";
    return t.status.reviewedTemplate
      .replace("{relative}", distance)
      .replace("{reviewer}", reviewer);
  }, [t.status, reviewedAt, reviewedBy, currentUserId, formatRelativeTime]);

  return (
    <Card className="h-full overflow-hidden">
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
                value="quick-take"
                className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
              >
                {t.tabs.quickTake}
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
              {isGeminiExtraction ? (
                <TabsTrigger
                  value="review"
                  className="min-w-[110px] flex-shrink-0 whitespace-nowrap text-xs sm:min-w-[140px] sm:text-sm"
                >
                  {t.tabs.review}
                </TabsTrigger>
              ) : null}
            </TabsList>
          </div>
          <TabsContent value="quick-take" className="space-y-4">
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-primary text-sm">
              <div className="flex items-center gap-2 font-medium">
                <SparklesIcon className="size-4" aria-hidden />
                {t.assistantQuickTake}
              </div>
              {insightSummary ? (
                <Markdown className="mt-2 text-primary/90">
                  {insightSummary}
                </Markdown>
              ) : (
                <p className="mt-2 text-primary/80">{t.notSummarized}</p>
              )}
              {tokenCount ? (
                <p className="mt-2 text-primary/70 text-xs">
                  {t.tokensProcessed.replace(
                    "{count}",
                    tokenCount.toLocaleString(),
                  )}
                </p>
              ) : null}
            </div>
            {highlightItems.length ? (
              <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-sm">
                <p className="font-semibold text-foreground text-sm">
                  {t.highlightedFindings}
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground text-sm">
                  {highlightItems.map((item) => (
                    <li key={item.key}>
                      <Markdown className="[&>*]:overflow-wrap-anywhere inline">
                        {item.value}
                      </Markdown>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {clinicalImplications ? (
              <div className="rounded-lg border border-border/70 bg-background p-4 text-sm">
                <p className="font-semibold text-foreground text-sm">
                  {t.clinicalNotes}
                </p>
                <Markdown className="mt-2 text-muted-foreground">
                  {clinicalImplications}
                </Markdown>
              </div>
            ) : null}
          </TabsContent>
          <TabsContent value="full-text">
            <div className="rounded-lg border border-border/70 bg-muted/20 p-4">
              {markdown || extractedText ? (
                <Markdown className="text-foreground">
                  {markdown ?? extractedText ?? ""}
                </Markdown>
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
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {t.downloadOriginal}
                  </a>
                </div>
              </div>
            </TabsContent>
          ) : null}
          {isGeminiExtraction ? (
            <TabsContent value="review">
              <div className="space-y-3 rounded-lg border border-border/70 bg-muted/20 p-4">
                <p className="text-muted-foreground text-sm">
                  {t.reviewInstructions}
                </p>
                <Textarea
                  value={markdownDraft}
                  onChange={(event) => onMarkdownChange(event.target.value)}
                  rows={14}
                  className="resize-none text-sm"
                  placeholder={t.reviewPlaceholder}
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-muted-foreground text-xs">
                    {reviewedLabel}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <div className="flex flex-col gap-1">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={onMarkReviewed}
                        disabled={!canMarkReviewed || isMarkdownSaving}
                      >
                        {isMarkdownSaving ? t.status.saving : t.markAsReviewed}
                      </Button>
                      <span className="font-semibold text-[11px] text-muted-foreground uppercase tracking-wide">
                        {t.reviewOptionalLabel}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      onClick={onMarkdownSave}
                      disabled={!canSaveMarkdown || isMarkdownSaving}
                    >
                      {isMarkdownSaving ? t.status.saving : t.saveChanges}
                    </Button>
                  </div>
                </div>
              </div>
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
                  className="rounded-full border border-border/60 px-2 py-1 text-[11px] text-muted-foreground uppercase tracking-wide transition hover:bg-muted/40"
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
                      <blockquote className="border-primary/40 border-l-2 pl-3 text-muted-foreground text-xs italic">
                        “{annotation.excerpt}”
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

function DocumentSummaryPanel({
  document,
  uploadedAt,
  lastTouched,
  retryFetcher,
  priorityFetcher,
  metadataFetcher,
  deleteFetcher,
  downloadUrl,
  insight,
  extractionMetadata,
  onRequestReprocess,
  isReprocessing,
}: {
  document: DocumentDetailData["document"];
  uploadedAt: string;
  lastTouched: string;
  retryFetcher: DocumentActionFetcher;
  priorityFetcher: DocumentActionFetcher;
  metadataFetcher: FetcherWithComponents<DocumentMutationResponse>;
  deleteFetcher: FetcherWithComponents<DocumentMutationResponse>;
  downloadUrl: string;
  insight: DocumentDetailData["insight"];
  extractionMetadata: Record<string, unknown> | null;
  onRequestReprocess: () => void;
  isReprocessing: boolean;
}) {
  const { detail: t } = useTranslations().dashboard.documents;
  const formatRelativeTime = useRelativeTimeFormatter();
  const formatDateTime = useDateTimeFormatter();
  const archivedDisplay = document.archivedAt
    ? formatDateTime(document.archivedAt)
    : null;
  const nextPriority = document.priority === "high" ? "standard" : "high";
  const priorityLabel =
    document.priority === "high"
      ? t.returnToStandardPriority
      : t.escalateToHighPriority;
  const priorityHelp =
    document.priority === "high"
      ? t.standardPriorityDescription
      : t.highPriorityDescription;
  const isRetrying = retryFetcher.state !== "idle";
  const isUpdatingPriority = priorityFetcher.state !== "idle";
  const isSavingMetadata = metadataFetcher.state !== "idle";
  const isDeletingDocument = deleteFetcher.state !== "idle";
  const inlineUrl = `${downloadUrl}?disposition=inline`;
  const extractionInfo = extractionMetadata as {
    latencyMs?: number;
    sizeBytes?: number;
    model?: string;
    ingestStrategy?: string;
  } | null;
  const extractionLatency =
    typeof extractionInfo?.latencyMs === "number"
      ? formatLatency(extractionInfo.latencyMs)
      : null;
  const extractionSize =
    typeof extractionInfo?.sizeBytes === "number"
      ? formatFileSize(extractionInfo.sizeBytes)
      : null;
  const extractionModel =
    typeof extractionInfo?.model === "string" ? extractionInfo.model : null;
  const extractionStrategy =
    typeof extractionInfo?.ingestStrategy === "string"
      ? extractionInfo.ingestStrategy
      : null;
  const extractionUpdated = insight?.updatedAt
    ? formatRelativeTime(insight.updatedAt)
    : null;
  const reviewedDistance = insight?.reviewedAt
    ? formatRelativeTime(insight.reviewedAt)
    : null;
  const [titleValue, setTitleValue] = useState(document.title ?? "");
  const [typeValue, setTypeValue] = useState(document.documentType ?? "");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const titleInputId = useId();
  const typeInputId = useId();

  useEffect(() => {
    setTitleValue(document.title ?? "");
    setTypeValue(document.documentType ?? "");
  }, [document.documentType, document.title]);

  useEffect(() => {
    if (
      deleteFetcher.state === "idle" &&
      deleteFetcher.data?.status === "success"
    ) {
      setDeleteDialogOpen(false);
    }
  }, [deleteFetcher.state, deleteFetcher.data]);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarClockIcon className="size-4" />
          {t.documentMetadata}
        </CardTitle>
        <CardDescription>{t.operationalDetails}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="uppercase tracking-wide">
            {document.priority} {t.priority}
          </Badge>
          <Badge variant="outline" className="uppercase tracking-wide">
            {t.version.replace("{version}", document.version.toString())}
          </Badge>
        </div>
        <div className="grid gap-3 text-sm">
          <MetadataItem label={t.uploadedLabel} value={uploadedAt} />
          <MetadataItem
            label={t.checksum}
            value={document.checksum.slice(0, 12)}
          />
          <MetadataItem label={t.lastUpdate} value={lastTouched} />
          {archivedDisplay ? (
            <MetadataItem label={t.archived} value={archivedDisplay} />
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" asChild>
            <a href={downloadUrl} download>
              <DownloadIcon className="mr-2 size-4" />
              {t.downloadOriginalButton}
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={inlineUrl} target="_blank" rel="noreferrer">
              {t.openInNewTab}
            </a>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onRequestReprocess}
            disabled={isReprocessing}
          >
            {isReprocessing ? t.reprocessing : t.reprocessWithGemini}
          </Button>
        </div>

        {insight ? (
          <section className="space-y-3 rounded-lg border border-border/70 bg-muted/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="outline">
                {formatExtractionMethodLabel(insight.extractionMethod, t)}
              </Badge>
              {extractionUpdated ? (
                <p className="text-muted-foreground text-xs">
                  {t.updatedTemplate.replace("{relative}", extractionUpdated)}
                </p>
              ) : null}
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {extractionModel ? (
                <div>
                  <dt className="text-muted-foreground text-xs uppercase tracking-[0.2em]">
                    {t.extractionModelLabel}
                  </dt>
                  <dd className="font-medium text-foreground">
                    {extractionModel}
                  </dd>
                </div>
              ) : null}
              {extractionLatency ? (
                <div>
                  <dt className="text-muted-foreground text-xs uppercase tracking-[0.2em]">
                    {t.extractionLatencyLabel}
                  </dt>
                  <dd className="font-medium text-foreground">
                    {extractionLatency}
                  </dd>
                </div>
              ) : null}
              {extractionSize ? (
                <div>
                  <dt className="text-muted-foreground text-xs uppercase tracking-[0.2em]">
                    {t.extractionFileSizeLabel}
                  </dt>
                  <dd className="font-medium text-foreground">
                    {extractionSize}
                  </dd>
                </div>
              ) : null}
              {extractionStrategy ? (
                <div>
                  <dt className="text-muted-foreground text-xs uppercase tracking-[0.2em]">
                    {t.extractionStrategyLabel}
                  </dt>
                  <dd className="font-medium text-foreground">
                    {formatExtractionMethodLabel(extractionStrategy, t)}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-muted-foreground text-xs uppercase tracking-[0.2em]">
                  {t.extractionReviewedLabel}
                </dt>
                <dd className="font-medium text-foreground">
                  {reviewedDistance ?? t.status.notReviewed}
                </dd>
              </div>
            </dl>
          </section>
        ) : null}

        <section className="space-y-3 rounded-lg border border-border/70 bg-muted/20 p-4">
          <p className="font-semibold text-sm">{t.documentDetails}</p>
          <metadataFetcher.Form
            method="PATCH"
            action={`/api/documents/${document.id}`}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label htmlFor={titleInputId} className="text-xs uppercase">
                {t.titleLabel}
              </Label>
              <Input
                id={titleInputId}
                name="title"
                value={titleValue ?? ""}
                onChange={(event) => setTitleValue(event.target.value)}
                placeholder={t.titlePlaceholder}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={typeInputId} className="text-xs uppercase">
                {t.documentTypeLabel}
              </Label>
              <Input
                id={typeInputId}
                name="documentType"
                value={typeValue ?? ""}
                onChange={(event) => setTypeValue(event.target.value)}
                placeholder={t.documentTypePlaceholder}
              />
            </div>
            <Button type="submit" size="sm" disabled={isSavingMetadata}>
              {isSavingMetadata ? t.saving : t.saveChanges}
            </Button>
          </metadataFetcher.Form>
        </section>

        <div className="space-y-3 rounded-lg border border-border/70 bg-muted/30 p-4 text-xs">
          <div className="space-y-2">
            <retryFetcher.Form method="POST" className="flex flex-col gap-2">
              <input type="hidden" name="intent" value="retry-ingest" />
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="justify-start gap-2"
                disabled={isRetrying}
              >
                {isRetrying ? t.requeuing : t.retryIngestion}
              </Button>
              <p className="text-muted-foreground text-xs">
                {t.retryIngestionDescription}
              </p>
            </retryFetcher.Form>
            {retryFetcher.data ? (
              <p
                className={`text-xs ${
                  retryFetcher.data.status === "success"
                    ? "text-emerald-600"
                    : "text-destructive"
                }`}
              >
                {retryFetcher.data.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <priorityFetcher.Form method="POST" className="flex flex-col gap-2">
              <input type="hidden" name="intent" value="set-priority" />
              <input type="hidden" name="priority" value={nextPriority} />
              <Button
                type="submit"
                variant={nextPriority === "high" ? "default" : "outline"}
                size="sm"
                className="justify-start gap-2"
                disabled={isUpdatingPriority}
              >
                {isUpdatingPriority ? t.updating : priorityLabel}
              </Button>
              <p className="text-muted-foreground text-xs">{priorityHelp}</p>
            </priorityFetcher.Form>
            {priorityFetcher.data ? (
              <p
                className={`text-xs ${
                  priorityFetcher.data.status === "success"
                    ? "text-emerald-600"
                    : "text-destructive"
                }`}
              >
                {priorityFetcher.data.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-destructive">{t.dangerZone}</p>
              <p className="text-destructive/80 text-xs">
                {t.dangerZoneDescription}
              </p>
            </div>
            <AlertDialog
              open={deleteDialogOpen}
              onOpenChange={setDeleteDialogOpen}
            >
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-destructive/40 text-destructive hover:bg-destructive/10"
                >
                  <span className="flex items-center">
                    <Trash className="mr-2 size-4" />
                    {t.deleteDocument}
                  </span>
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
                  <AlertDialogCancel disabled={isDeletingDocument}>
                    {t.cancel}
                  </AlertDialogCancel>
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
        </div>
      </CardContent>
    </Card>
  );
}

function MetadataItem({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex flex-col rounded-lg border border-border/60 bg-muted/40 p-3">
      <p className="text-muted-foreground text-xs uppercase tracking-[0.2em]">
        {label}
      </p>
      <p className="mt-1 break-words font-medium text-foreground text-sm">
        {value}
      </p>
    </div>
  );
}

type DocumentDetailTranslations =
  TranslationDictionary["dashboard"]["documents"]["detail"];

function formatExtractionMethodLabel(
  method: string | null | undefined,
  t: DocumentDetailTranslations,
) {
  if (!method) return t.manualReviewLabel;
  switch (method) {
    case "gemini_pdf":
      return t.geminiPdfLabel;
    case "gemini_image":
      return t.geminiImageLabel;
    case "manual_review":
      return t.manualReviewLabel;
    default:
      return method
        .split("_")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
  }
}

function formatLatency(latencyMs: number) {
  if (latencyMs < 1_000) {
    return `${latencyMs.toFixed(0)} ms`;
  }
  return `${(latencyMs / 1_000).toFixed(1)} s`;
}

function formatFileSize(bytes: number) {
  if (bytes < 1_024) {
    return `${bytes.toFixed(0)} B`;
  }
  if (bytes < 1_048_576) {
    return `${(bytes / 1_024).toFixed(1)} KB`;
  }
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

function InsightCard({ insight }: { insight: DocumentDetailData["insight"] }) {
  const { detail: t } = useTranslations().dashboard.documents;
  const highlightItems = insight?.highlights
    ? buildHighlightItems(insight.highlights)
    : [];
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <SparklesIcon className="size-4" /> {t.aiInsight}
        </CardTitle>
        <CardDescription>{t.summariesGenerated}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {!insight ? (
          <p className="text-muted-foreground">{t.notProcessed}</p>
        ) : (
          <>
            {insight.summary && <Markdown>{insight.summary}</Markdown>}
            {highlightItems.length ? (
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground text-sm">
                {highlightItems.map((item) => (
                  <li key={item.key}>
                    <Markdown className="[&>*]:overflow-wrap-anywhere inline">
                      {item.value}
                    </Markdown>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="text-muted-foreground text-xs">
              {t.tokensProcessedLabel.replace(
                "{count}",
                (insight.tokenCount ?? 0).toString(),
              )}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function JobHistory({ jobs }: { jobs: DocumentDetailData["jobs"] }) {
  const { detail: t } = useTranslations().dashboard.documents;
  const formatRelativeTime = useRelativeTimeFormatter();
  const formatDateTime = useDateTimeFormatter();

  const formatJobStatus = (
    status: string,
    currentStage?: string | null,
  ): string => {
    if (status === "completed") return t.jobStatus.completed;
    if (status === "failed") return t.jobStatus.failed;
    if (status === "canceled") return t.jobStatus.canceled;
    if (status === "needs_manual_review") return t.jobStatus.needsManualReview;
    if (status === "queued") return t.jobStatus.queued;
    if (status === "processing") {
      if (currentStage === "content_ingestion")
        return t.jobStatus.contentIngestion;
      if (currentStage === "gemini_extraction")
        return t.jobStatus.geminiExtraction;
      if (currentStage === "structured_extraction")
        return t.jobStatus.structuredExtraction;
      if (currentStage === "entity_persistence")
        return t.jobStatus.entityPersistence;
      return t.jobStatus.processing;
    }
    return status;
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ListChecksIcon className="size-4" /> {t.processingHistory}
        </CardTitle>
        <CardDescription>{t.queueAttempts}</CardDescription>
      </CardHeader>
      <CardContent>
        {jobs.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t.noJobs}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.queued}</TableHead>
                <TableHead>{t.statusLabel}</TableHead>
                <TableHead>{t.attempts}</TableHead>
                <TableHead>{t.completed}</TableHead>
                <TableHead>{t.error}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="text-muted-foreground text-xs">
                    {job.queuedAt ? formatDateTime(job.queuedAt) : "–"}
                  </TableCell>
                  <TableCell className="font-medium text-xs">
                    {formatJobStatus(job.status, job.currentStage)}
                  </TableCell>
                  <TableCell className="text-xs">{job.attempts}</TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {job.completedAt
                      ? formatRelativeTime(job.completedAt)
                      : "—"}
                  </TableCell>
                  <TableCell className="max-w-[180px] truncate text-destructive/80 text-xs">
                    {job.lastError ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function EntitiesCard({
  entities,
}: {
  entities: DocumentDetailData["entities"];
}) {
  const { detail: t } = useTranslations().dashboard.documents;
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">{t.extractedEntities}</CardTitle>
        <CardDescription>{t.structuredValues}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {entities.length === 0 ? (
          <p className="text-muted-foreground">{t.noEntities}</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {entities.map((entity) => (
                <Badge
                  key={entity.id}
                  variant="outline"
                  className="gap-1 rounded-full px-3 py-1 text-xs capitalize"
                >
                  <span className="font-semibold">{entity.entityType}</span>
                  <span aria-hidden>·</span>
                  <span>{entity.value}</span>
                </Badge>
              ))}
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.type}</TableHead>
                  <TableHead>{t.value}</TableHead>
                  <TableHead>{t.confidence}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entities.map((entity) => (
                  <TableRow key={`${entity.id}-row`}>
                    <TableCell className="text-xs capitalize">
                      {entity.entityType}
                    </TableCell>
                    <TableCell className="text-xs">{entity.value}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {entity.confidence
                        ? `${Math.round(entity.confidence * 100)}%`
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function RevisionHistoryCard({
  auditTrail,
  documentId,
}: {
  auditTrail: DocumentDetailData["auditTrail"];
  documentId: string;
}) {
  const { detail: t } = useTranslations().dashboard.documents;
  const formatDateTime = useDateTimeFormatter();
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <HistoryIcon className="size-4" />
              {t.revisionHistory}
            </CardTitle>
            <CardDescription>{t.loggedActions}</CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <a href={`/api/documents/${documentId}/export?format=csv`} download>
              {t.exportAudit}
            </a>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {auditTrail.length === 0 ? (
          <p className="text-muted-foreground">{t.noRevisions}</p>
        ) : (
          <ol className="relative space-y-4 border-border/60 border-s pl-5">
            {auditTrail.map((entry) => (
              <li key={entry.id} className="relative pl-4">
                <span className="absolute top-1 left-[-0.53rem] size-2 rounded-full bg-primary" />
                <div className="flex flex-col gap-1">
                  <span className="font-semibold text-foreground">
                    {entry.action}
                  </span>
                  {entry.notes ? (
                    <span className="text-muted-foreground text-xs leading-relaxed">
                      {entry.notes}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1 text-muted-foreground text-xs">
                    <CalendarClockIcon className="size-3" aria-hidden />
                    {entry.createdAt ? formatDateTime(entry.createdAt) : "—"}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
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

function buildHighlightItems(highlights: string[]) {
  const counts = new Map<string, number>();
  return highlights.map((value) => {
    const occurrence = counts.get(value) ?? 0;
    counts.set(value, occurrence + 1);
    const key = occurrence === 0 ? value : `${value}-${occurrence}`;
    return { key, value };
  });
}
