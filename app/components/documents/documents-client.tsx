import { ArrowUpRightIcon, MoreVerticalIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Link, useRevalidator } from "react-router";
import { DocumentReviewLink } from "~/components/documents/document-review-link";
import { DocumentRowActions } from "~/components/documents/document-row-actions";
import { DocumentUploadPanel } from "~/components/documents/document-upload-panel";
import { InlineDocumentDate } from "~/components/documents/inline-document-date";
import { Button } from "~/components/ui/button";
import { MobileRecord, MobileRecordField } from "~/components/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "~/components/ui/hover-card";
import { PullToRefresh } from "~/components/ui/pull-to-refresh";
import { StatusBadge } from "~/components/ui/status-badge";
import { type Column, VirtualTable } from "~/components/ui/virtual-table";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useInfiniteDocumentsWithStatusSummary } from "~/lib/hooks/use-documents";
import { useTranslations } from "~/lib/i18n/context";
import type {
  DocumentStatus,
  DocumentStatusSummary,
  PatientDocumentSummary,
} from "~/lib/services/patient-dashboard.server";

const STATUS_KEYS = [
  "all",
  "pending",
  "processing",
  "manual_review",
  "ready",
  "failed",
  "archived",
] as const;

type StatusKey = (typeof STATUS_KEYS)[number];
const TRACKED_STATUSES = [
  "pending",
  "processing",
  "manual_review",
  "ready",
  "failed",
  "archived",
] as const satisfies DocumentStatus[];

function isDocumentStatus(
  value: string | null | undefined,
): value is DocumentStatus {
  return (
    value === "pending" ||
    value === "processing" ||
    value === "manual_review" ||
    value === "ready" ||
    value === "failed" ||
    value === "archived"
  );
}

interface DocumentsClientProps {
  patientId: string;
  initialStatus?: string;
  onPaymentRequired?: () => void;
  onUploadComplete?: () => void;
  documentsBasePath?: string;
  allowUpload?: boolean;
  readOnly?: boolean;
  showDetailLinks?: boolean;
  allowDelete?: boolean;
  allowMetadataEdit?: boolean;
}

export function DocumentsClient({
  patientId,
  initialStatus,
  onPaymentRequired,
  onUploadComplete,
  documentsBasePath = "/dashboard/documents",
  allowUpload = true,
  readOnly = false,
  showDetailLinks,
  allowDelete,
  allowMetadataEdit,
}: DocumentsClientProps) {
  const translations = useTranslations();
  const { revalidate } = useRevalidator();
  const listStrings = translations.dashboard.documents.list;
  const canViewDetails = showDetailLinks ?? !readOnly;
  const canDeleteDocuments = allowDelete ?? !readOnly;
  const canEditMetadata = allowMetadataEdit ?? !readOnly;

  const status: DocumentStatus | null =
    initialStatus === "all" || !isDocumentStatus(initialStatus)
      ? null
      : initialStatus;

  // Use smart caching hooks
  const {
    data: documents = [],
    isLoading: documentsLoading,
    error: documentsError,
    refetch: refetchDocuments,
    hasMore,
    loadMore,
    isLoadingMore,
    statusSummary,
    isStatusSummaryLoading,
  } = useInfiniteDocumentsWithStatusSummary(patientId, status);

  const lastStatusSummaryRef = useRef<
    { patientId: string; summary: DocumentStatusSummary } | undefined
  >(undefined);

  useEffect(() => {
    if (!statusSummary) return;
    const previous = lastStatusSummaryRef.current;
    lastStatusSummaryRef.current = { patientId, summary: statusSummary };
    if (!previous || previous.patientId !== patientId) return;
    const prev = previous.summary;

    const statusChanged = TRACKED_STATUSES.some((statusKey) => {
      return (
        (prev.perStatus[statusKey] ?? 0) !==
        (statusSummary.perStatus[statusKey] ?? 0)
      );
    });

    if (statusChanged) {
      revalidate();
    }
  }, [patientId, statusSummary, revalidate]);

  const handleDocumentsChanged = useCallback(() => {
    refetchDocuments();
  }, [refetchDocuments]);
  const handleUploadComplete = useCallback(() => {
    handleDocumentsChanged();
    onUploadComplete?.();
  }, [handleDocumentsChanged, onUploadComplete]);

  const handleRefresh = useCallback(async () => {
    await refetchDocuments();
  }, [refetchDocuments]);

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="space-y-6">
        {/* A list refresh must not unmount the patient-scoped upload queue. */}
        {allowUpload ? (
          <DocumentUploadPanel
            disabled={Boolean(documentsError)}
            onUploadComplete={handleUploadComplete}
            onPaymentRequired={onPaymentRequired}
            documentsBasePath={documentsBasePath}
            targetPatientId={patientId}
            showDetailLinks={canViewDetails}
            recoveredReportEndpoint="/api/documents/recovered-reports"
          />
        ) : null}
        {documentsError ? (
          <div className="py-12 text-center">
            <p className="mb-4 text-destructive">{listStrings.error.title}</p>{" "}
            <Button onClick={() => refetchDocuments()} variant="outline">
              {listStrings.error.retryLabel}
            </Button>
          </div>
        ) : documentsLoading && isStatusSummaryLoading ? (
          <DocumentsSkeleton />
        ) : (
          <>
            <DocumentStatusFilters
              currentStatus={status || "all"}
              statusSummary={statusSummary}
            />

            {/* Documents Table */}
            <DocumentsTable
              documents={documents}
              onDocumentsChanged={handleDocumentsChanged}
              documentsBasePath={documentsBasePath}
              canViewDetails={canViewDetails}
              canDelete={canDeleteDocuments}
              canEditMetadata={canEditMetadata}
              isLoading={documentsLoading}
              hasMore={hasMore}
              onLoadMore={loadMore}
              isLoadingMore={isLoadingMore}
            />
          </>
        )}
      </div>
    </PullToRefresh>
  );
}

function DocumentStatusFilters({
  currentStatus,
  statusSummary,
}: {
  currentStatus: StatusKey;
  statusSummary?: DocumentStatusSummary;
}) {
  const listStrings = useTranslations().dashboard.documents.list;

  if (!statusSummary)
    return (
      <div className="h-12 animate-pulse rounded bg-muted motion-reduce:animate-none" />
    );

  return (
    <div className="flex flex-wrap gap-2">
      {STATUS_KEYS.map((statusKey) => {
        const count = isDocumentStatus(statusKey)
          ? (statusSummary.perStatus[statusKey] ?? 0)
          : Object.values(statusSummary.perStatus).reduce<number>(
              (sum, value) => sum + value,
              0,
            );

        const isActive = currentStatus === statusKey;
        const label =
          listStrings.filters[statusKey as keyof typeof listStrings.filters];

        return (
          <Button
            key={statusKey}
            variant={isActive ? "default" : "secondary"}
            size="sm"
            className="gap-1"
            asChild
          >
            <Link to={`?status=${statusKey}`}>
              <span className="font-medium text-xs">{label}</span>
              <span className="rounded bg-background px-2 py-0.5 text-foreground text-xs">
                {count}
              </span>
            </Link>
          </Button>
        );
      })}
    </div>
  );
}

function DocumentsTable({
  documents,
  onDocumentsChanged,
  documentsBasePath,
  canViewDetails,
  canDelete,
  canEditMetadata,
  isLoading,
  hasMore,
  onLoadMore,
  isLoadingMore,
}: {
  documents: PatientDocumentSummary[];
  onDocumentsChanged: () => void;
  documentsBasePath: string;
  canViewDetails: boolean;
  canDelete: boolean;
  canEditMetadata: boolean;
  isLoading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  isLoadingMore: boolean;
}) {
  const translations = useTranslations();
  const listStrings = translations.dashboard.documents.list;
  const jobStatusStrings = translations.dashboard.documents.detail.jobStatus;
  const formatRelativeTime = useRelativeTimeFormatter();

  // Define columns for virtual table
  const columns = useMemo<Column<PatientDocumentSummary>[]>(
    () => [
      {
        key: "title",
        header: listStrings.table.document,
        width: "1fr",
        minWidth: "200px",
        render: (_value, doc) => {
          const untitled = listStrings.table.documentUntitled;
          const unknownType = listStrings.table.documentUnknownType;

          const title = doc.title || doc.documentType || untitled;
          const type = doc.documentType ?? unknownType;
          const recoveredPageCount =
            doc.sourceType === "recovered_report" && doc.pageCount
              ? listStrings.recoveredReport.pageCountTemplate.replace(
                  "{count}",
                  String(doc.pageCount),
                )
              : null;

          return (
            <div className="w-full">
              <p className="truncate font-medium text-sm" title={title}>
                {title}
              </p>
              <p
                className="truncate text-muted-foreground text-xs"
                title={type}
              >
                {type}
              </p>
              {recoveredPageCount ? (
                <p className="truncate text-muted-foreground text-xs">
                  {recoveredPageCount}
                </p>
              ) : null}
            </div>
          );
        },
      },
      {
        key: "status",
        header: listStrings.table.status,
        width: "160px",
        render: (_value, doc) => {
          return (
            <div className="flex flex-col items-start gap-1">
              <StatusBadge status={doc.status}>
                {listStrings.filters[doc.status]}
              </StatusBadge>
              {doc.latestJob &&
                ["queued", "processing"].includes(doc.latestJob.status) && (
                  <span className="text-muted-foreground text-xs">
                    {jobLabel(doc, jobStatusStrings)}
                  </span>
                )}
              {(doc.status === "manual_review" || doc.status === "failed") &&
                canViewDetails && (
                  <DocumentReviewLink
                    documentId={doc.id}
                    title={doc.title}
                    reason={
                      doc.status === "failed"
                        ? "technical_failure"
                        : doc.insight?.manualReviewReason
                    }
                  />
                )}
            </div>
          );
        },
      },
      {
        key: "documentDate",
        header: listStrings.table.documentDate,
        width: "200px",
        render: (_value, doc) => (
          <InlineDocumentDate
            documentId={doc.id}
            documentDate={doc.documentDate}
            documentStatus={doc.status}
            dateSource={doc.dateSource}
            dateConfidence={doc.dateConfidence}
            dateNote={doc.dateNote}
            dateLabel={doc.dateLabel}
            dateDetail={doc.dateDetail}
            onUpdated={onDocumentsChanged}
            editable={canEditMetadata}
            className="w-full justify-start"
          />
        ),
      },
      {
        key: "insight",
        header: listStrings.table.summary,
        width: "2fr",
        minWidth: "200px",
        render: (_value, doc) => {
          const title =
            doc.title || doc.documentType || listStrings.table.documentUntitled;
          const ariaLabel = listStrings.table.viewSummaryAriaTemplate.replace(
            "{title}",
            title,
          );
          return (
            <span className="block w-full text-xs">
              {doc.insight?.summary ? (
                <HoverCard>
                  <HoverCardTrigger asChild>
                    <button
                      type="button"
                      className="w-full cursor-help text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      aria-label={ariaLabel}
                    >
                      <span className="line-clamp-2 whitespace-pre-line break-words text-foreground text-xs">
                        {doc.insight.summary}
                      </span>
                    </button>
                  </HoverCardTrigger>
                  <HoverCardContent className="w-80 sm:w-96">
                    <div className="max-h-80 overflow-y-auto whitespace-pre-wrap break-words text-xs">
                      {doc.insight.summary}
                    </div>
                  </HoverCardContent>
                </HoverCard>
              ) : (
                <span className="text-muted-foreground">
                  {listStrings.table.summaryAwaiting}
                </span>
              )}
            </span>
          );
        },
      },
      {
        key: "actions" as keyof PatientDocumentSummary,
        header: "",
        width: "60px",
        render: (_, doc) => (
          <div className="text-right">
            <DocumentRowActions
              documentId={doc.id}
              onDeleted={onDocumentsChanged}
              documentsBasePath={documentsBasePath}
              canDelete={canDelete}
              showDetailLink={canViewDetails}
            />
          </div>
        ),
      },
    ],
    [
      canDelete,
      canEditMetadata,
      canViewDetails,
      documentsBasePath,
      listStrings,
      jobStatusStrings,
      onDocumentsChanged,
    ],
  );

  const emptyState = (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground text-sm">
      <p>{listStrings.empty.message}</p>
    </div>
  );

  if (documents.length === 0) {
    return emptyState;
  }

  // Mobile card renderer for virtual view
  const renderMobileCard = (doc: PatientDocumentSummary) => {
    const untitled = listStrings.table.documentUntitled;
    const unknownType = listStrings.table.documentUnknownType;

    const title = doc.title || doc.documentType || untitled;
    const type = doc.documentType ?? unknownType;
    const recoveredPageCount =
      doc.sourceType === "recovered_report" && doc.pageCount
        ? listStrings.recoveredReport.pageCountTemplate.replace(
            "{count}",
            String(doc.pageCount),
          )
        : null;

    return (
      <MobileRecord>
        <div className="mb-3 flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold text-foreground">{title}</h3>
            <p className="truncate text-muted-foreground text-xs">{type}</p>
            {recoveredPageCount ? (
              <p className="truncate text-muted-foreground text-xs">
                {recoveredPageCount}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex flex-col items-start gap-1">
              <StatusBadge status={doc.status}>
                {listStrings.filters[doc.status]}
              </StatusBadge>
              {(doc.status === "manual_review" || doc.status === "failed") &&
                canViewDetails && (
                  <DocumentReviewLink
                    documentId={doc.id}
                    title={doc.title}
                    reason={
                      doc.status === "failed"
                        ? "technical_failure"
                        : doc.insight?.manualReviewReason
                    }
                  />
                )}
            </div>
          </div>
        </div>

        <MobileRecordField
          label={listStrings.table.documentDate}
          className="items-center"
          value={
            <InlineDocumentDate
              documentId={doc.id}
              documentDate={doc.documentDate}
              documentStatus={doc.status}
              dateSource={doc.dateSource}
              dateConfidence={doc.dateConfidence}
              dateNote={doc.dateNote}
              dateLabel={doc.dateLabel}
              dateDetail={doc.dateDetail}
              onUpdated={onDocumentsChanged}
              editable={canEditMetadata}
              className="w-full justify-end"
            />
          }
        />
        {doc.latestJob && (
          <MobileRecordField
            label={listStrings.table.aiStatus}
            value={
              <div className="text-right">
                <div className="font-medium">
                  {jobLabel(doc, jobStatusStrings)}
                </div>
                <div className="text-muted-foreground text-xs">
                  {(() => {
                    const notAvailable =
                      listStrings.table.queueStatusNotAvailable;
                    const queueText = doc.latestJob?.queuedAt
                      ? formatRelativeTime(doc.latestJob.queuedAt)
                      : notAvailable;
                    return listStrings.table.queueStatusWaitingTemplate.replace(
                      "{time}",
                      queueText,
                    );
                  })()}
                </div>
              </div>
            }
          />
        )}
        {doc.insight?.summary && (
          <div className="mt-3 border-t pt-3">
            <p className="mb-1 text-muted-foreground text-xs">
              {listStrings.table.aiInsight}
            </p>
            <p className="line-clamp-3 whitespace-pre-line break-words text-foreground text-sm">
              {doc.insight.summary}
            </p>
          </div>
        )}
        <div className="mt-2 flex items-center justify-between gap-2 border-t pt-2">
          {canViewDetails ? (
            <Button variant="ghost" size="sm" className="min-h-11" asChild>
              <Link to={`${documentsBasePath}/${doc.id}`}>
                <span className="flex items-center">
                  {listStrings.table.mobileViewDetails}
                  <ArrowUpRightIcon className="ml-2 size-4" />
                </span>
              </Link>
            </Button>
          ) : null}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-11 shrink-0"
                aria-label={translations.common.actions.more}
              >
                <MoreVerticalIcon className="size-5" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <a
                  href={`/api/documents/${doc.id}/download`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {listStrings.table.mobileDownload}
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </MobileRecord>
    );
  };

  return (
    <div className="space-y-4">
      {/* Mobile: Card layout */}
      <div className="md:hidden">
        {isLoading ? (
          <div className="flex h-96 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-primary border-b-2 motion-reduce:animate-none" />
          </div>
        ) : documents.length === 0 && emptyState ? (
          <div className="flex h-96 items-center justify-center">
            {emptyState}
          </div>
        ) : (
          <div className="max-h-[min(70svh,38rem)] space-y-3 overflow-y-auto p-4">
            {documents.map((doc) => (
              <div key={doc.id}>{renderMobileCard(doc)}</div>
            ))}
          </div>
        )}
        <p className="mt-4 text-center text-muted-foreground text-xs">
          {listStrings.table.mobileShowingTemplate.replace(
            "{count}",
            String(documents.length),
          )}
        </p>
      </div>

      {/* Desktop: Virtual table layout */}
      <div className="hidden md:block">
        <VirtualTable
          data={documents}
          columns={columns}
          itemHeight={80}
          height="min(70svh, 38rem)"
          emptyState={emptyState}
          loading={isLoading}
        />
        <p className="mt-4 text-center text-muted-foreground text-xs">
          {listStrings.table.mobileShowingTemplate.replace(
            "{count}",
            String(documents.length),
          )}
        </p>
      </div>

      {hasMore ? (
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="sm"
            onClick={onLoadMore}
            disabled={isLoadingMore}
          >
            {isLoadingMore
              ? listStrings.actions.loadingMore
              : listStrings.actions.loadMore}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

const STATUS_SKELETON_KEYS = [
  "status-1",
  "status-2",
  "status-3",
  "status-4",
  "status-5",
  "status-6",
] as const;

const DOCUMENT_SKELETON_KEYS = [
  "doc-1",
  "doc-2",
  "doc-3",
  "doc-4",
  "doc-5",
] as const;

function DocumentsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {STATUS_SKELETON_KEYS.map((key) => (
          <div
            key={key}
            className="h-8 w-20 animate-pulse rounded bg-muted motion-reduce:animate-none"
          />
        ))}
      </div>
      <div className="space-y-3">
        {DOCUMENT_SKELETON_KEYS.map((key) => (
          <div
            key={key}
            className="h-32 animate-pulse rounded bg-muted motion-reduce:animate-none"
          />
        ))}
      </div>
    </div>
  );
}

function jobLabel(
  doc: PatientDocumentSummary,
  jobStatusStrings: ReturnType<
    typeof useTranslations
  >["dashboard"]["documents"]["detail"]["jobStatus"],
) {
  const status = doc.latestJob?.status;
  const stage = doc.latestJob?.currentStage;
  if (status === "completed") return jobStatusStrings.completed;
  if (status === "failed") return jobStatusStrings.failed;
  if (status === "canceled") return jobStatusStrings.canceled;
  if (status === "needs_manual_review")
    return jobStatusStrings.needsManualReview;
  if (
    stage === "waiting_capacity" &&
    (status === "queued" || status === "processing")
  )
    return jobStatusStrings.waitingCapacity;
  if (status === "queued") return jobStatusStrings.queued;
  if (status === "processing") {
    if (stage === "checking_dates") return jobStatusStrings.checkingDates;
    if (stage === "content_ingestion") return jobStatusStrings.readingDocument;
    if (stage === "gemini_extraction") return jobStatusStrings.geminiExtraction;
    if (stage === "structured_extraction")
      return jobStatusStrings.extractingFindings;
    if (stage === "entity_persistence")
      return jobStatusStrings.entityPersistence;
    return jobStatusStrings.processing;
  }
  return status;
}
