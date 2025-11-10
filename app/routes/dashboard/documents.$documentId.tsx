import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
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

import { WorkspaceViewToggle } from "~/components/patient/workspace/workspace-view-toggle";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { isPatientRole } from "~/lib/constants/roles";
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

import { useTranslations } from "~/lib/i18n/context";

export const meta: Route.MetaFunction = ({ data: loaderData }) => {
  const detail = loaderData as DocumentDetail | undefined;
  const title = detail?.document?.title ?? "Document";
  return [{ title: `${title} · Documents` }];
};

export const handle = {
  breadcrumb: (
    loaderData: DocumentDetail | undefined,
    t: (key: string) => string,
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
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const documentId = params.documentId;

  if (!documentId) {
    throw new Response("Missing document id", { status: 400 });
  }

  const detail = await getPatientDocumentDetail(user.id, documentId);
  if (!detail) {
    throw new Response("Document not found", { status: 404 });
  }

  return data(detail as DocumentDetailData);
}

type DocumentActionResponse = {
  status: "success" | "error";
  message: string;
  annotation?: DocumentAnnotationModel;
};

type DocumentActionFetcher = FetcherWithComponents<DocumentActionResponse>;

export async function action({ request, params, context }: Route.ActionArgs) {
  const { user } = await requireUser(request.headers);

  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const documentId = params.documentId;

  if (!documentId) {
    return data<DocumentActionResponse>(
      { status: "error", message: "Missing document reference." },
      { status: 400 },
    );
  }

  const formData = await request.formData();
  const intent = formData.get("intent");

  try {
    switch (intent) {
      case "retry-ingest": {
        await enqueueDocumentRetry({
          patientId: user.id,
          documentId,
          actorId: user.id,
          env: context.cloudflare.env as DocumentQueueEnv,
        });
        return data<DocumentActionResponse>({
          status: "success",
          message: "Document re-queued for processing.",
        });
      }
      case "set-priority": {
        const priority = formData.get("priority");
        if (priority !== "standard" && priority !== "high") {
          throw new DocumentActionError("Invalid priority value.", 400);
        }
        await updateDocumentPriority(user.id, documentId, priority, user.id);
        return data<DocumentActionResponse>({
          status: "success",
          message: `Priority updated to ${priority}.`,
        });
      }
      case "add-annotation": {
        const body = formData.get("body");
        const excerpt = formData.get("excerpt");
        if (typeof body !== "string") {
          return data<DocumentActionResponse>(
            { status: "error", message: "Note cannot be empty." },
            { status: 400 },
          );
        }
        const annotation = await createDocumentAnnotation({
          patientId: user.id,
          documentId,
          authorId: user.id,
          body,
          excerpt: typeof excerpt === "string" ? excerpt : undefined,
        });
        return data<DocumentActionResponse>({
          status: "success",
          message: "Annotation added.",
          annotation,
        });
      }
      default:
        return data<DocumentActionResponse>(
          { status: "error", message: "Unsupported action." },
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
        message: "We couldn't complete that request. Please try again shortly.",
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
  const { documents: t } = useTranslations().dashboard;
  const { document, jobs, insight, auditTrail, entities, annotations } =
    loaderData;
  const retryFetcher = useFetcher<DocumentActionResponse>();
  const priorityFetcher = useFetcher<DocumentActionResponse>();
  const annotationFetcher = useFetcher<DocumentActionResponse>();
  const metadataFetcher = useFetcher<DocumentMutationResponse>();
  const deleteFetcher = useFetcher<DocumentMutationResponse>();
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

  useEffect(() => {
    setAnnotationList(annotations);
    optimisticAnnotationId.current = null;
  }, [annotations]);

  useEffect(() => {
    const isSubmitting = retryFetcher.state !== "idle";
    if (retryWasSubmitting.current && !isSubmitting) {
      if (retryFetcher.data?.status === "success") {
        revalidator.revalidate();
      }
    }
    retryWasSubmitting.current = isSubmitting;
  }, [retryFetcher.state, retryFetcher.data, revalidator]);

  useEffect(() => {
    const isSubmitting = priorityFetcher.state !== "idle";
    if (priorityWasSubmitting.current && !isSubmitting) {
      if (priorityFetcher.data?.status === "success") {
        revalidator.revalidate();
      }
    }
    priorityWasSubmitting.current = isSubmitting;
  }, [priorityFetcher.state, priorityFetcher.data, revalidator]);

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
        revalidator.revalidate();
      } else if (result?.status === "error" && optimisticAnnotationId.current) {
        setAnnotationList((prev) =>
          prev.filter((item) => item.id !== optimisticAnnotationId.current),
        );
        optimisticAnnotationId.current = null;
      }
    }
    annotationWasSubmitting.current = isSubmitting;
  }, [annotationFetcher.state, annotationFetcher.data, revalidator]);

  useEffect(() => {
    const isSubmitting = metadataFetcher.state !== "idle";
    if (metadataWasSubmitting.current && !isSubmitting) {
      if (metadataFetcher.data?.status === "success") {
        toast.success(metadataFetcher.data.message);
        revalidator.revalidate();
      } else if (metadataFetcher.data?.status === "error") {
        toast.error(metadataFetcher.data.message);
      }
    }
    metadataWasSubmitting.current = isSubmitting;
  }, [metadataFetcher.state, metadataFetcher.data, revalidator]);

  useEffect(() => {
    const isSubmitting = deleteFetcher.state !== "idle";
    if (deleteWasSubmitting.current && !isSubmitting) {
      if (deleteFetcher.data?.status === "success") {
        toast.success(deleteFetcher.data.message || "Document deleted.");
        navigate("/dashboard/documents");
      } else if (deleteFetcher.data?.status === "error") {
        toast.error(deleteFetcher.data.message);
      }
    }
    deleteWasSubmitting.current = isSubmitting;
  }, [deleteFetcher.state, deleteFetcher.data, navigate]);

  const handleAnnotationOptimistic = useCallback(
    (entry: DocumentAnnotationModel) => {
      optimisticAnnotationId.current = entry.id;
      setAnnotationList((prev) => [entry, ...prev]);
    },
    [],
  );

  const uploadedAt = document.uploadedAt
    ? format(parseISO(document.uploadedAt), "PPP p")
    : "Unknown";
  const lastTouched = formatDistanceToNowStrict(
    parseISO(document.updatedAt ?? new Date().toISOString()),
    { addSuffix: true },
  );
  const documentTitle =
    document.title || document.documentType || "Untitled document";
  const documentDownloadUrl = `/api/documents/${document.id}/download`;
  const documentInlineUrl = `${documentDownloadUrl}?disposition=inline`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link to={href("/dashboard/documents")} prefetch="intent">
            <ArrowLeftIcon className="mr-2 size-4" aria-hidden />
            {t.detail.backToDocuments}
          </Link>
        </Button>
        <DocumentStatusBadge status={document.status} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <DocumentPreviewPanel
          documentTitle={documentTitle}
          uploadedAt={uploadedAt}
          insightSummary={insight?.summary ?? null}
          tokenCount={insight?.tokenCount ?? null}
          highlights={insight?.highlights ?? []}
          extractedText={insight?.extractedText ?? null}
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
  extractedText,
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
  extractedText: string | null;
  sourceType: string;
  annotations: DocumentAnnotationModel[];
  annotationFetcher: DocumentActionFetcher;
  onAddAnnotationOptimistic: (annotation: DocumentAnnotationModel) => void;
  currentUserId: string;
  documentUrl?: string;
  downloadUrl: string;
}) {
  const { detail: t } = useTranslations().dashboard.documents;
  const [viewMode, setViewMode] = useState<
    "summary" | "full-text" | "document"
  >("summary");
  const [note, setNote] = useState("");
  const [excerptInput, setExcerptInput] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const viewModes = useMemo(() => {
    const modes: Array<{
      id: "summary" | "full-text" | "document";
      label: string;
      description: string;
    }> = [
      {
        id: "summary",
        label: t.assistantQuickTake,
        description: "Plain language insight",
      },
      {
        id: "full-text",
        label: t.fullText,
        description: t.clinicalNotes,
      },
    ];
    if (documentUrl) {
      modes.push({
        id: "document",
        label: t.original,
        description: t.inlineViewer,
      });
    }
    return modes;
  }, [documentUrl, t]);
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
    if (viewMode === "document" && !documentUrl) {
      setViewMode("summary");
    }
  }, [viewMode, documentUrl]);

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
        setLocalError("Note cannot be empty.");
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
    [excerptInput, currentUserId, onAddAnnotationOptimistic],
  );

  return (
    <Card className="h-full overflow-hidden">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <FileTextIcon className="size-5" />
          {documentTitle}
        </CardTitle>
        <CardDescription>
          {t.uploaded} {uploadedAt} · {t.source} {sourceType}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <WorkspaceViewToggle
          value={viewMode}
          onChange={(mode) =>
            setViewMode(
              mode === "summary" || mode === "full-text" || mode === "document"
                ? mode
                : "summary",
            )
          }
          modes={viewModes}
        />
        {viewMode === "summary" ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-primary text-sm">
              <div className="flex items-center gap-2 font-medium">
                <SparklesIcon className="size-4" aria-hidden />
                {t.assistantQuickTake}
              </div>
              {insightSummary ? (
                <p className="mt-2 text-primary/90 leading-relaxed">
                  {insightSummary}
                </p>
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
                    <li key={item.key}>{item.value}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : viewMode === "full-text" ? (
          <div className="rounded-lg border border-border/70 bg-muted/20">
            {extractedText ? (
              <pre className="max-h-[28rem] overflow-y-auto whitespace-pre-wrap p-4 text-sm leading-relaxed">
                {extractedText}
              </pre>
            ) : (
              <div className="p-6 text-muted-foreground text-sm">
                {t.structuredTextNotAvailable}
              </div>
            )}
          </div>
        ) : documentUrl ? (
          <div className="rounded-lg border border-border/70 bg-muted/10">
            <iframe
              src={documentUrl}
              title="Document viewer"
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
        ) : null}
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
                    <p className="mt-2 text-foreground">{annotation.body}</p>
                    <p className="mt-2 text-muted-foreground text-xs">
                      {t.added}{" "}
                      {formatDistanceToNowStrict(
                        parseISO(annotation.createdAt),
                        {
                          addSuffix: true,
                        },
                      )}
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
}: {
  document: DocumentDetailData["document"];
  uploadedAt: string;
  lastTouched: string;
  retryFetcher: DocumentActionFetcher;
  priorityFetcher: DocumentActionFetcher;
  metadataFetcher: FetcherWithComponents<DocumentMutationResponse>;
  deleteFetcher: FetcherWithComponents<DocumentMutationResponse>;
  downloadUrl: string;
}) {
  const { detail: t } = useTranslations().dashboard.documents;
  const archivedDisplay = document.archivedAt
    ? format(parseISO(document.archivedAt), "PPP p")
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
        </div>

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
                  <Trash className="mr-2 size-4" />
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
            {insight.summary && (
              <p className="leading-relaxed">{insight.summary}</p>
            )}
            {highlightItems.length ? (
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground text-sm">
                {highlightItems.map((item) => (
                  <li key={item.key}>{item.value}</li>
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
                <TableHead>{t.status}</TableHead>
                <TableHead>{t.attempts}</TableHead>
                <TableHead>{t.completed}</TableHead>
                <TableHead>{t.error}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="text-muted-foreground text-xs">
                    {job.queuedAt
                      ? format(parseISO(job.queuedAt), "PPP p")
                      : "–"}
                  </TableCell>
                  <TableCell className="font-medium text-xs">
                    {job.status}
                  </TableCell>
                  <TableCell className="text-xs">{job.attempts}</TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {job.completedAt
                      ? formatDistanceToNowStrict(parseISO(job.completedAt), {
                          addSuffix: true,
                        })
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
                    {entry.createdAt
                      ? format(parseISO(entry.createdAt), "PPP p")
                      : "—"}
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
}: {
  status: DocumentDetailData["document"]["status"];
}) {
  const styles: Record<string, string> = {
    pending: "bg-amber-100 text-amber-900",
    processing: "bg-sky-100 text-sky-900",
    ready: "bg-emerald-100 text-emerald-900",
    failed: "bg-rose-100 text-rose-900",
    archived: "bg-muted text-muted-foreground",
  };
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 font-medium text-xs capitalize ${styles[status] ?? "bg-muted text-muted-foreground"}`}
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
