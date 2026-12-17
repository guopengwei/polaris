import { FileTextIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LoaderFunctionArgs } from "react-router";
import {
  data,
  Link,
  useFetcher,
  useLoaderData,
  useParams,
  useRevalidator,
  useSearchParams,
} from "react-router";
import { DocumentUploadPanel } from "~/components/documents/document-upload-panel";
import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet";
import { Textarea } from "~/components/ui/textarea";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { redactAiModelNames } from "~/lib/ai/display";
import { canTransitionDocumentStatus } from "~/lib/documents/status-machine";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { supportPatientRoutes } from "~/lib/routes";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import type { PatientDocumentSummary } from "~/lib/services/patient-dashboard.server";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import {
  getSupportPatientDocuments,
  type SupportDocumentDetail,
} from "~/lib/services/support-patient-documents.server";

type LoaderData = {
  documents: PatientDocumentSummary[];
  canManage: boolean;
  nextCursor: string | null;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).supportWorkspace.messages.errors[
        "patient-id-required"
      ],
      { status: 400 },
    );
  }

  const access = await requirePatientWorkspaceCapability(
    request,
    patientId,
    "document.read",
  );

  const [documents] = await Promise.all([
    getSupportPatientDocuments(patientId, {
      limit: 21,
      after: new URL(request.url).searchParams.get("after") ?? undefined,
    }),
    logWorkspaceView({
      actorId: access.actor.id,
      patientId,
      tab: "documents",
    }),
  ]);

  return data<LoaderData>({
    documents: documents.slice(0, 20),
    nextCursor: documents.length > 20 ? (documents[19]?.id ?? null) : null,
    canManage: access.capabilities["document.write"],
  });
}

export default function SupportPatientDocumentsRoute() {
  const result = useLoaderData<typeof loader>();
  const { patientId } = useParams();
  return <DocumentsTab key={patientId} {...result} />;
}

function DocumentsTab({
  documents,
  canManage,
  nextCursor,
}: {
  documents: PatientDocumentSummary[];
  canManage: boolean;
  nextCursor?: string | null;
}) {
  const revalidator = useRevalidator();
  const [searchParams] = useSearchParams();
  const translations = useTranslations();
  const t = translations.supportWorkspace.documents;
  const previewMessages = translations.supportWorkspace.documentsPreview;
  const formatRelative = useSupportDocumentsRelativeTime();
  const [selected, setSelected] = useState<PatientDocumentSummary | null>(null);
  const params = useParams();
  const patientId = params.patientId ?? null;
  const detailFetcher = useFetcher<{
    detail: SupportDocumentDetail;
    canApprove: boolean;
    canManage: boolean;
  }>();
  const previewPath =
    selected && patientId
      ? supportPatientRoutes.documentPreview(patientId, selected.id)
      : null;

  useEffect(() => {
    if (previewPath) {
      detailFetcher.load(previewPath);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewPath, detailFetcher.load]);

  const loadedDetail = detailFetcher.data?.detail;
  const previewDetail =
    selected && loadedDetail?.document.id === selected.id ? loadedDetail : null;
  const previewManage =
    !!previewDetail && detailFetcher.data?.canManage === true;
  const isDetailLoading =
    !!selected && (!previewDetail || detailFetcher.state !== "idle");

  const refreshPreview = useCallback(() => {
    if (previewPath) void detailFetcher.load(previewPath);
  }, [previewPath, detailFetcher.load]);

  const closePreview = () => setSelected(null);

  return (
    <>
      <div className="space-y-6">
        <PageHeader as="h2" size="md" title={t.title} />
        {canManage && patientId ? (
          <DocumentUploadPanel
            targetPatientId={patientId}
            showDetailLinks={false}
            onUploadComplete={() => revalidator.revalidate()}
          />
        ) : null}
        <Card>
          <CardContent className="space-y-3 text-sm">
            {documents.length === 0 ? (
              <p className="text-muted-foreground">{t.empty}</p>
            ) : (
              documents.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelected(doc)}
                  className="w-full rounded-lg border border-border/60 bg-muted/10 px-3 py-2 text-left transition hover:border-border"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 rounded-md bg-background p-2 ring-1 ring-border/50">
                        <FileTextIcon className="size-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium">{doc.title ?? t.untitled}</p>
                        <div className="mt-1 flex flex-wrap gap-2 text-muted-foreground text-xs">
                          <span>
                            {doc.documentType ?? t.metadata.uncategorized}
                          </span>
                          <span>•</span>
                          <span>{formatRelative(doc.uploadedAt)}</span>
                        </div>
                      </div>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {doc.status}
                    </Badge>
                  </div>
                </button>
              ))
            )}
            <nav className="flex gap-3">
              {searchParams.has("after") ? (
                <Button asChild variant="outline">
                  <Link to="?">{translations.common.actions.back}</Link>
                </Button>
              ) : null}
              {nextCursor ? (
                <Button asChild variant="outline">
                  <Link to={`?after=${encodeURIComponent(nextCursor)}`}>
                    {translations.dashboard.documents.list.actions.loadMore}
                  </Link>
                </Button>
              ) : null}
            </nav>
          </CardContent>
        </Card>
      </div>
      <DocumentPreviewSheet
        key={previewPath}
        document={selected}
        open={selected !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) closePreview();
        }}
        canManage={previewManage}
        canApprove={!!previewDetail && detailFetcher.data?.canApprove === true}
        detail={previewDetail}
        isLoading={isDetailLoading}
        resourcePath={previewPath}
        onRefresh={refreshPreview}
        t={t}
        previewMessages={previewMessages}
      />
    </>
  );
}

function DocumentPreviewSheet({
  document,
  open,
  onOpenChange,
  canManage,
  detail,
  canApprove,
  isLoading,
  resourcePath,
  onRefresh,
  t,
  previewMessages,
}: {
  document: PatientDocumentSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canManage: boolean;
  canApprove: boolean;
  detail: SupportDocumentDetail | null;
  isLoading: boolean;
  resourcePath: string | null;
  onRefresh: () => void;
  t: ReturnType<typeof useTranslations>["supportWorkspace"]["documents"];
  previewMessages: ReturnType<
    typeof useTranslations
  >["supportWorkspace"]["documentsPreview"];
}) {
  const actionFetcher = useFetcher<{
    status: "success" | "error";
    message?: string;
    code?: string;
    operationId?: string;
    patientId?: string;
    documentId?: string;
  }>();
  const { patientId } = useParams();
  const noteRevision = useRef(0);
  const submittedNote = useRef<{
    operationId: string;
    revision: number;
  } | null>(null);
  const annotations = detail?.annotations ?? [];
  const insight = detail?.insight;
  const latestJob = detail?.jobs?.[0] ?? null;
  const review = insight?.insightMetadata?.summaryReview;
  const reviewedAt =
    review &&
    typeof review === "object" &&
    "scope" in review &&
    review.scope === "summary_and_highlights" &&
    "jobId" in review &&
    review.jobId === insight?.jobId &&
    "reviewedAt" in review &&
    typeof review.reviewedAt === "string"
      ? review.reviewedAt
      : null;
  const formatRelative = useSupportDocumentsRelativeTime();
  const [noteDraft, setNoteDraft] = useState("");
  const consumedResult = useRef<typeof actionFetcher.data>(undefined);

  useEffect(() => {
    if (
      actionFetcher.state === "idle" &&
      actionFetcher.data?.status === "success" &&
      consumedResult.current !== actionFetcher.data
    ) {
      consumedResult.current = actionFetcher.data;
      const receipt = actionFetcher.data;
      const submission = submittedNote.current;
      if (
        receipt.code === "note-added" &&
        submission &&
        receipt.operationId === submission.operationId &&
        receipt.documentId === document?.id &&
        receipt.patientId === patientId
      ) {
        submittedNote.current = null;
        if (submission.revision === noteRevision.current) setNoteDraft("");
      }
      onRefresh();
    }
  }, [
    actionFetcher.state,
    actionFetcher.data,
    onRefresh,
    patientId,
    document?.id,
  ]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-full flex-col gap-0 sm:max-w-xl"
      >
        {document ? (
          <>
            <SheetHeader className="border-border/60 border-b pb-4">
              <SheetTitle>{document.title ?? t.untitled}</SheetTitle>
              <SheetDescription>
                {t.header.uploadedTemplate
                  .replace("{relative}", formatRelative(document.uploadedAt))
                  .replace(
                    "{type}",
                    document.documentType ?? t.metadata.uncategorized,
                  )}
              </SheetDescription>
              <div className="flex gap-2">
                <Badge variant="outline" className="capitalize">
                  {document.status}
                </Badge>
                <Badge variant="secondary">{document.priority}</Badge>
                <Badge variant="secondary">{document.sourceType}</Badge>
              </div>
            </SheetHeader>
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto p-4 text-sm">
                <div className="rounded-lg border border-border/60 p-3">
                  <p className="font-semibold text-muted-foreground text-sm">
                    {t.metadata.title}
                  </p>
                  <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                    <MetadataRow
                      label={t.metadata.type}
                      value={document.documentType ?? t.metadata.uncategorized}
                    />
                    <MetadataRow
                      label={t.metadata.source}
                      value={document.sourceType}
                    />
                    <MetadataRow
                      label={t.metadata.priority}
                      value={document.priority}
                    />
                    <MetadataRow
                      label={t.metadata.uploaded}
                      value={formatRelative(document.uploadedAt)}
                    />
                  </div>
                </div>
                {isLoading && !detail ? (
                  <div className="rounded-lg border border-border/60 p-3 text-muted-foreground">
                    {t.loading}
                  </div>
                ) : null}
                {detail && insight ? (
                  <div className="rounded-lg border border-border/60 p-3">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-muted-foreground text-sm">
                        {t.summary.title}
                      </p>
                      {reviewedAt ? (
                        <Badge variant="secondary" className="text-xs">
                          {t.summary.reviewed}
                        </Badge>
                      ) : null}
                    </div>
                    <Markdown className="[&>*]:overflow-wrap-anywhere mt-2 text-sm">
                      {insight.summary ?? t.summary.pending}
                    </Markdown>
                    {insight.highlights.length > 0 ? (
                      <ul className="mt-3 list-disc space-y-1 ps-4 text-sm">
                        {insight.highlights.map((highlight) => (
                          <li key={highlight}>{highlight}</li>
                        ))}
                      </ul>
                    ) : null}
                    {canApprove &&
                    !reviewedAt &&
                    insight.summary?.trim() &&
                    latestJob?.id === insight.jobId &&
                    resourcePath ? (
                      <div className="mt-3 border-border/60 border-t pt-3">
                        <actionFetcher.Form method="post" action={resourcePath}>
                          <input
                            type="hidden"
                            name="expectedVersion"
                            value={detail.document.statusVersion}
                          />
                          <input
                            type="hidden"
                            name="_intent"
                            value="review-summary"
                          />
                          <input
                            type="hidden"
                            name="expectedInsightRevision"
                            value={insight.reviewRevision}
                          />
                          <input
                            type="hidden"
                            name="jobId"
                            value={insight.jobId}
                          />
                          <Button
                            type="submit"
                            size="sm"
                            variant="outline"
                            disabled={actionFetcher.state !== "idle"}
                          >
                            {t.summary.review}
                          </Button>
                        </actionFetcher.Form>
                        <p className="mt-2 text-muted-foreground text-xs">
                          {t.summary.helper}
                        </p>
                      </div>
                    ) : null}
                    {reviewedAt ? (
                      <p className="mt-2 text-muted-foreground text-xs">
                        {t.summary.reviewedTemplate
                          .replace("{relative}", formatRelative(reviewedAt))
                          .replace("{team}", t.summary.reviewedByTeam)}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {detail && latestJob ? (
                  <div className="rounded-lg border border-border/60 p-3">
                    <p className="font-semibold text-muted-foreground text-sm">
                      {t.processing.title}
                    </p>
                    <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                      <MetadataRow
                        label={t.processing.jobStatus}
                        value={latestJob.status}
                      />
                      <MetadataRow
                        label={t.processing.stage}
                        value={latestJob.currentStage ?? t.processing.queued}
                      />
                      <MetadataRow
                        label={t.processing.queuedAt}
                        value={
                          latestJob.queuedAt
                            ? formatRelative(latestJob.queuedAt)
                            : t.common.notAvailable
                        }
                      />
                      <MetadataRow
                        label={t.processing.completedAt}
                        value={
                          latestJob.completedAt
                            ? formatRelative(latestJob.completedAt)
                            : t.processing.inProgress
                        }
                      />
                    </div>
                    {latestJob.lastError ? (
                      <p className="mt-2 text-destructive text-xs">
                        {t.processing.lastError.replace(
                          "{error}",
                          redactAiModelNames(latestJob.lastError),
                        )}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {detail ? (
                  <div className="rounded-lg border border-border/60 p-3">
                    <p className="font-semibold text-muted-foreground text-sm">
                      {t.notes.title}
                    </p>
                    {canManage && resourcePath ? (
                      <actionFetcher.Form
                        method="post"
                        action={resourcePath}
                        onSubmit={(event) => {
                          event.preventDefault();
                          if (
                            !noteDraft.trim() ||
                            actionFetcher.state !== "idle"
                          )
                            return;
                          const operationId = crypto.randomUUID();
                          submittedNote.current = {
                            operationId,
                            revision: noteRevision.current,
                          };
                          const form = new FormData(event.currentTarget);
                          form.set("operationId", operationId);
                          void actionFetcher.submit(form, {
                            method: "post",
                            action: resourcePath,
                          });
                        }}
                        className="mt-3 space-y-2"
                      >
                        <input type="hidden" name="_intent" value="add-note" />
                        <Textarea
                          name="body"
                          placeholder={t.notes.placeholder}
                          rows={3}
                          value={noteDraft}
                          onChange={(event) => {
                            noteRevision.current += 1;
                            setNoteDraft(event.currentTarget.value);
                          }}
                        />
                        <Button
                          type="submit"
                          size="sm"
                          disabled={
                            actionFetcher.state !== "idle" ||
                            noteDraft.trim().length === 0
                          }
                        >
                          {t.notes.save}
                        </Button>
                      </actionFetcher.Form>
                    ) : null}
                    <div className="mt-3 space-y-3">
                      {annotations.length === 0 ? (
                        <p className="text-muted-foreground text-sm">
                          {t.notes.empty}
                        </p>
                      ) : (
                        annotations.map((annotation) => (
                          <div
                            key={annotation.id}
                            className="rounded-lg border border-border/60 p-2"
                          >
                            <p className="text-sm">{annotation.body}</p>
                            <p className="mt-1 text-muted-foreground text-xs">
                              {annotation.authorId
                                ? t.notes.authorTemplate.replace(
                                    "{author}",
                                    annotation.authorId,
                                  )
                                : t.notes.supportAuthor}{" "}
                              · {formatRelative(annotation.createdAt)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
              <div className="border-border/60 border-t bg-muted/10 p-4">
                {actionFetcher.data?.code || actionFetcher.data?.message ? (
                  <p
                    className={`mb-2 text-xs ${
                      actionFetcher.data.status === "success"
                        ? "text-muted-foreground"
                        : "text-destructive"
                    }`}
                  >
                    {translateActionMessage(
                      actionFetcher.data.code,
                      actionFetcher.data.message,
                      previewMessages,
                    )}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {canManage && resourcePath && detail ? (
                    <>
                      <actionFetcher.Form method="post" action={resourcePath}>
                        <input
                          type="hidden"
                          name="expectedVersion"
                          value={detail.document.statusVersion}
                        />
                        <input
                          type="hidden"
                          name="_intent"
                          value="update-status"
                        />
                        <input type="hidden" name="status" value="ready" />
                        <Button
                          type="submit"
                          variant="secondary"
                          disabled={
                            actionFetcher.state !== "idle" ||
                            !canTransitionDocumentStatus(
                              detail.document.status,
                              "ready",
                            )
                          }
                        >
                          {t.footer.markReady}
                        </Button>
                      </actionFetcher.Form>
                      <actionFetcher.Form method="post" action={resourcePath}>
                        <input
                          type="hidden"
                          name="expectedVersion"
                          value={detail.document.statusVersion}
                        />
                        <input
                          type="hidden"
                          name="_intent"
                          value="update-status"
                        />
                        <input
                          type="hidden"
                          name="status"
                          value="needs_follow_up"
                        />
                        <Button
                          type="submit"
                          variant="outline"
                          disabled={
                            actionFetcher.state !== "idle" ||
                            !canTransitionDocumentStatus(
                              detail.document.status,
                              "failed",
                            )
                          }
                        >
                          {t.footer.flagFollowUp}
                        </Button>
                      </actionFetcher.Form>
                    </>
                  ) : null}
                </div>
                {!canManage ? (
                  <p className="mt-2 text-muted-foreground text-xs">
                    {t.footer.readOnly}
                  </p>
                ) : null}
              </div>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function MetadataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-medium text-muted-foreground text-xs">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function useSupportDocumentsRelativeTime() {
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  return useCallback(
    (value: string | null | undefined) => {
      if (!value) return "unknown";
      const formatted = formatRelativeTime(value);
      return formatted === value ? "recently" : formatted;
    },
    [formatRelativeTime],
  );
}

function translateActionMessage(
  code: string | undefined,
  fallback: string | undefined,
  messages: ReturnType<
    typeof useTranslations
  >["supportWorkspace"]["documentsPreview"],
) {
  if (!code) return fallback;
  const success = messages.success as Record<string, string | undefined>;
  const errors = messages.errors as Record<string, string | undefined>;
  return success[code] ?? errors[code] ?? fallback;
}
