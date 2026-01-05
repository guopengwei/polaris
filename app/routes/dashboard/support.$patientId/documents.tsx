import { useCallback, useEffect, useState } from "react";
import type { LoaderFunctionArgs } from "react-router";
import { data, Link, useFetcher, useLoaderData, useParams } from "react-router";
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
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import type { PatientDocumentSummary } from "~/lib/services/patient-dashboard.server";
import { canManageSupportPatient } from "~/lib/services/support-patient-access.server";
import {
  getSupportPatientDocuments,
  type SupportDocumentDetail,
} from "~/lib/services/support-patient-documents.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";

type LoaderData = {
  documents: PatientDocumentSummary[];
  canManage: boolean;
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

  const user = await requireSupportWorkspaceUser(request, patientId);
  const canManage = await canManageSupportPatient({
    patientId,
    userId: user.id,
    userRole: user.role as
      | "admin"
      | "patient"
      | "caregiver_support"
      | "caregiver_family_doctor"
      | "caregiver_oncologist",
  });

  const documents = await getSupportPatientDocuments(patientId, { limit: 20 });

  // Log workspace view
  await logWorkspaceView({
    actorId: user.id,
    patientId,
    tab: "documents",
  });

  return data<LoaderData>({ documents, canManage });
}

export default function SupportPatientDocumentsRoute() {
  const { documents, canManage } = useLoaderData<typeof loader>();
  return <DocumentsTab documents={documents} canManage={canManage} />;
}

function DocumentsTab({
  documents,
  canManage,
}: {
  documents: PatientDocumentSummary[];
  canManage: boolean;
}) {
  const translations = useTranslations();
  const t = translations.supportWorkspace.documents;
  const previewMessages = translations.supportWorkspace.documentsPreview;
  const formatRelative = useSupportDocumentsRelativeTime();
  const [selected, setSelected] = useState<PatientDocumentSummary | null>(null);
  const params = useParams();
  const patientId = params.patientId ?? null;
  const detailFetcher = useFetcher<{
    detail: SupportDocumentDetail;
    canManage: boolean;
  }>();
  const previewPath =
    selected && patientId
      ? `/dashboard/support/${patientId}/documents/${selected.id}/preview`
      : null;

  useEffect(() => {
    if (previewPath) {
      detailFetcher.load(previewPath);
    }
  }, [previewPath, detailFetcher]);

  const previewDetail = detailFetcher.data?.detail ?? null;
  const previewManage = detailFetcher.data?.canManage ?? canManage;
  const isDetailLoading =
    !!selected && (!previewDetail || detailFetcher.state !== "idle");

  const closePreview = () => setSelected(null);

  return (
    <>
      <div className="space-y-6">
        <PageHeader as="h2" size="md" title={t.title} />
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
                    <Badge variant="outline" className="uppercase">
                      {doc.status}
                    </Badge>
                  </div>
                </button>
              ))
            )}
            <Link
              to="/dashboard/documents"
              className="text-primary text-sm underline underline-offset-4"
            >
              {t.goToWorkspace}
            </Link>
          </CardContent>
        </Card>
      </div>
      <DocumentPreviewSheet
        document={selected}
        open={selected !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) closePreview();
        }}
        canManage={previewManage}
        detail={previewDetail}
        isLoading={isDetailLoading}
        resourcePath={previewPath}
        onRefresh={() => {
          if (previewPath) {
            detailFetcher.load(previewPath);
          }
        }}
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
  }>();
  const annotations = detail?.annotations ?? [];
  const insight = detail?.insight;
  const latestJob = detail?.jobs?.[0] ?? null;
  const formatRelative = useSupportDocumentsRelativeTime();
  const [noteDraft, setNoteDraft] = useState("");

  useEffect(() => {
    if (
      actionFetcher.state === "idle" &&
      actionFetcher.data?.status === "success"
    ) {
      onRefresh();
      setNoteDraft("");
    }
  }, [actionFetcher.state, actionFetcher.data, onRefresh]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset note when the document changes
  useEffect(() => {
    setNoteDraft("");
  }, [document?.id]);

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
                <Badge variant="outline" className="uppercase">
                  {document.status}
                </Badge>
                <Badge variant="secondary">{document.priority}</Badge>
                <Badge variant="secondary">{document.sourceType}</Badge>
              </div>
            </SheetHeader>
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto p-4 text-sm">
                <div className="rounded-lg border border-border/60 p-3">
                  <p className="font-semibold text-muted-foreground text-xs uppercase">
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
                      <p className="font-semibold text-muted-foreground text-xs uppercase">
                        {t.summary.title}
                      </p>
                      {insight.reviewedAt ? (
                        <Badge variant="secondary" className="text-xs">
                          {t.summary.approved}
                        </Badge>
                      ) : null}
                    </div>
                    <Markdown className="[&>*]:overflow-wrap-anywhere mt-2 text-sm">
                      {insight.summary ?? t.summary.pending}
                    </Markdown>
                    {insight.highlights.length > 0 ? (
                      <ul className="mt-3 list-disc space-y-1 pl-4 text-sm">
                        {insight.highlights.map((highlight) => (
                          <li key={highlight}>{highlight}</li>
                        ))}
                      </ul>
                    ) : null}
                    {canManage &&
                    !insight.reviewedAt &&
                    latestJob &&
                    resourcePath ? (
                      <div className="mt-3 border-border/60 border-t pt-3">
                        <actionFetcher.Form method="post" action={resourcePath}>
                          <input
                            type="hidden"
                            name="_intent"
                            value="approve-extraction"
                          />
                          <input
                            type="hidden"
                            name="jobId"
                            value={latestJob.id}
                          />
                          <Button
                            type="submit"
                            size="sm"
                            variant="outline"
                            disabled={actionFetcher.state !== "idle"}
                          >
                            {actionFetcher.state !== "idle"
                              ? t.summary.approving
                              : t.summary.approve}
                          </Button>
                        </actionFetcher.Form>
                        <p className="mt-2 text-muted-foreground text-xs">
                          {t.summary.helper}
                        </p>
                      </div>
                    ) : null}
                    {insight.reviewedAt && insight.reviewedBy ? (
                      <p className="mt-2 text-muted-foreground text-xs">
                        {t.summary.reviewedTemplate
                          .replace(
                            "{relative}",
                            formatRelative(insight.reviewedAt),
                          )
                          .replace("{team}", t.summary.reviewedByTeam)}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {detail && latestJob ? (
                  <div className="rounded-lg border border-border/60 p-3">
                    <p className="font-semibold text-muted-foreground text-xs uppercase">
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
                          latestJob.lastError,
                        )}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {detail ? (
                  <div className="rounded-lg border border-border/60 p-3">
                    <p className="font-semibold text-muted-foreground text-xs uppercase">
                      {t.notes.title}
                    </p>
                    {canManage && resourcePath ? (
                      <actionFetcher.Form
                        method="post"
                        action={resourcePath}
                        className="mt-3 space-y-2"
                      >
                        <input type="hidden" name="_intent" value="add-note" />
                        <Textarea
                          name="body"
                          placeholder={t.notes.placeholder}
                          rows={3}
                          value={noteDraft}
                          onChange={(event) =>
                            setNoteDraft(event.currentTarget.value)
                          }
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
                  <Button asChild>
                    <Link to={`/dashboard/documents/${document.id}`}>
                      {t.footer.openDetails}
                    </Link>
                  </Button>
                  {canManage && resourcePath ? (
                    <>
                      <actionFetcher.Form method="post" action={resourcePath}>
                        <input
                          type="hidden"
                          name="_intent"
                          value="update-status"
                        />
                        <input type="hidden" name="status" value="ready" />
                        <Button
                          type="submit"
                          variant="secondary"
                          disabled={actionFetcher.state !== "idle"}
                        >
                          {t.footer.markReady}
                        </Button>
                      </actionFetcher.Form>
                      <actionFetcher.Form method="post" action={resourcePath}>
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
                          disabled={actionFetcher.state !== "idle"}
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
      <span className="text-muted-foreground text-xs uppercase">{label}</span>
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
