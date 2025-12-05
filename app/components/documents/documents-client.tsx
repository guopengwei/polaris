import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { ArrowUpRightIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { href, Link } from "react-router";
import { Streamdown } from "streamdown";

import { DocumentRowActions } from "~/components/documents/document-row-actions";
import { DocumentUploadPanel } from "~/components/documents/document-upload-panel";
import { Button } from "~/components/ui/button";
import { CardField, ResponsiveCard } from "~/components/ui/data-table";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "~/components/ui/hover-card";
import { StatusBadge } from "~/components/ui/status-badge";
import {
  type Column,
  VirtualCardView,
  VirtualTable,
} from "~/components/ui/virtual-table";
import { getDocumentStatusLabel } from "~/lib/documents/status";
import {
  useDocumentStatusSummary,
  useInfiniteDocuments,
} from "~/lib/hooks/use-documents";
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
type TranslatableStatusKey = Exclude<StatusKey, "manual_review">;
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
}

export function DocumentsClient({
  patientId,
  initialStatus,
}: DocumentsClientProps) {
  const listStrings = useTranslations().dashboard.documents.list;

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
  } = useInfiniteDocuments(patientId, status);

  const {
    data: statusSummary,
    isLoading: statusLoading,
    refetch: refetchStatusSummary,
  } = useDocumentStatusSummary(patientId);

  const lastStatusSummaryRef = useRef<DocumentStatusSummary | undefined>(
    undefined,
  );

  // Reset ref when status filter changes to avoid spurious refetches
  useEffect(() => {
    lastStatusSummaryRef.current = undefined;
  }, []);

  useEffect(() => {
    if (!statusSummary) return;
    const prev = lastStatusSummaryRef.current;
    lastStatusSummaryRef.current = statusSummary;
    if (!prev) return;

    const statusChanged = TRACKED_STATUSES.some((statusKey) => {
      return (
        (prev.perStatus[statusKey] ?? 0) !==
        (statusSummary.perStatus[statusKey] ?? 0)
      );
    });

    if (statusChanged) {
      refetchDocuments();
    }
  }, [statusSummary, refetchDocuments]);

  const handleDocumentsChanged = useCallback(() => {
    refetchDocuments();
    refetchStatusSummary();
  }, [refetchDocuments, refetchStatusSummary]);

  if (documentsError) {
    return (
      <div className="py-12 text-center">
        <p className="mb-4 text-red-500">
          {listStrings?.error?.title ??
            "There was an issue loading your documents."}
        </p>
        <Button onClick={() => refetchDocuments()} variant="outline">
          {listStrings?.error?.retryLabel ?? "Try Again"}
        </Button>
      </div>
    );
  }

  if (documentsLoading && statusLoading) {
    return <DocumentsSkeleton />;
  }

  return (
    <div className="space-y-6">
      <DocumentUploadPanel onUploadComplete={handleDocumentsChanged} />
      {/* Status Filters */}
      <DocumentStatusFilters
        currentStatus={status || "all"}
        statusSummary={statusSummary}
      />

      {/* Documents Table */}
      <DocumentsTable
        documents={documents}
        onDocumentDeleted={handleDocumentsChanged}
        isLoading={documentsLoading}
        hasMore={hasMore}
        onLoadMore={loadMore}
        isLoadingMore={isLoadingMore}
      />
    </div>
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
  const fallbackLabels: Record<StatusKey, string> = {
    all: "All",
    pending: "Pending",
    processing: "Processing",
    manual_review: "Manual review",
    ready: "Ready",
    failed: "Failed",
    archived: "Archived",
  };

  if (!statusSummary)
    return <div className="h-12 animate-pulse rounded bg-muted" />;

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
        const localizedLabel =
          statusKey === "manual_review"
            ? undefined
            : listStrings?.filters?.[statusKey as TranslatableStatusKey];
        const label =
          localizedLabel ??
          fallbackLabels[statusKey] ??
          (isDocumentStatus(statusKey)
            ? getDocumentStatusLabel(statusKey)
            : statusKey);

        return (
          <Button
            key={statusKey}
            variant={isActive ? "default" : "secondary"}
            size="sm"
            className="gap-1"
            asChild
          >
            <Link to={`?status=${statusKey}`}>
              <span className="font-medium text-xs uppercase tracking-wide">
                {label}
              </span>
              <span className="rounded bg-background/60 px-2 py-0.5 text-foreground text-xs">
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
  onDocumentDeleted,
  isLoading,
  hasMore,
  onLoadMore,
  isLoadingMore,
}: {
  documents: PatientDocumentSummary[];
  onDocumentDeleted: () => void;
  isLoading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  isLoadingMore: boolean;
}) {
  const listStrings = useTranslations().dashboard.documents.list;

  // Define columns for virtual table
  const columns = useMemo<Column<PatientDocumentSummary>[]>(
    () => [
      {
        key: "title",
        header: listStrings?.table?.document ?? "Document",
        width: "1fr",
        minWidth: "200px",
        render: (_value, doc) => {
          const untitled =
            listStrings?.table?.documentUntitled ?? "Untitled document";
          const unknownType =
            listStrings?.table?.documentUnknownType ?? "Unknown type";

          const title = doc.title || doc.documentType || untitled;
          const type = doc.documentType ?? unknownType;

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
            </div>
          );
        },
      },
      {
        key: "status",
        header: listStrings?.table?.status ?? "Status",
        width: "120px",
        render: (_value, doc) => {
          return (
            <StatusBadge status={doc.status}>
              {getDocumentStatusLabel(doc.status)}
            </StatusBadge>
          );
        },
      },
      {
        key: "priority",
        header: listStrings?.table?.priority ?? "Priority",
        width: "100px",
        render: (value) => <span className="text-xs capitalize">{value}</span>,
      },
      {
        key: "uploadedAt",
        header: listStrings?.table?.uploaded ?? "Uploaded",
        width: "120px",
        render: (value) => (
          <span className="text-muted-foreground text-xs">
            {formatDistanceToNowStrict(parseISO(value as string), {
              addSuffix: true,
            })}
          </span>
        ),
      },
      {
        key: "latestJob",
        header: listStrings?.table?.queueStatus ?? "Queue Status",
        width: "160px",
        render: (_value, doc) => {
          const notAvailable =
            listStrings?.table?.queueStatusNotAvailable ?? "n/a";
          const queueText = doc.latestJob?.queuedAt
            ? formatDistanceToNowStrict(parseISO(doc.latestJob.queuedAt), {
                addSuffix: true,
              })
            : notAvailable;
          const waitingTemplate =
            listStrings?.table?.queueStatusWaitingTemplate ??
            "Waiting for analysis {time}";
          const waitingText = waitingTemplate.replace("{time}", queueText);
          const fullText = doc.latestJob
            ? `${doc.latestJob.status} - ${waitingText}`
            : (listStrings?.table?.queueStatusNoJobs ?? "No pending jobs");

          return (
            <span className="block w-full text-muted-foreground text-xs">
              {doc.latestJob ? (
                <span
                  className="flex flex-col gap-1 overflow-hidden"
                  title={fullText}
                >
                  <span className="truncate font-medium text-foreground">
                    {doc.latestJob.status}
                  </span>
                  <span className="truncate">{waitingText}</span>
                </span>
              ) : (
                <span title={fullText}>–</span>
              )}
            </span>
          );
        },
      },
      {
        key: "insight",
        header: listStrings?.table?.summary ?? "Summary",
        width: "2fr",
        minWidth: "200px",
        render: (_value, doc) => (
          <span className="block w-full text-xs">
            {doc.insight?.summary ? (
              <HoverCard>
                <HoverCardTrigger asChild>
                  <button
                    type="button"
                    className="w-full cursor-help text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    aria-label={`View summary for ${doc.title ?? "document"}`}
                  >
                    <Streamdown className="line-clamp-2 text-foreground text-xs [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                      {doc.insight.summary}
                    </Streamdown>
                  </button>
                </HoverCardTrigger>
                <HoverCardContent className="w-80 sm:w-96">
                  <div className="prose dark:prose-invert max-h-80 overflow-y-auto text-xs">
                    <Streamdown>{doc.insight.summary}</Streamdown>
                  </div>
                </HoverCardContent>
              </HoverCard>
            ) : (
              <span className="text-muted-foreground">
                {listStrings?.table?.summaryAwaiting ?? "Awaiting AI insight"}
              </span>
            )}
          </span>
        ),
      },
      {
        key: "actions" as keyof PatientDocumentSummary,
        header: "",
        width: "60px",
        render: (_, doc) => (
          <div className="text-right">
            <DocumentRowActions
              documentId={doc.id}
              onDeleted={onDocumentDeleted}
            />
          </div>
        ),
      },
    ],
    [listStrings, onDocumentDeleted],
  );

  const emptyState = (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground text-sm">
      <p>
        {listStrings?.empty?.message ??
          "No documents match your current filter. Try selecting another status."}
      </p>
    </div>
  );

  if (documents.length === 0) {
    return emptyState;
  }

  // Mobile card renderer for virtual view
  const renderMobileCard = (doc: PatientDocumentSummary) => {
    const untitled =
      listStrings?.table?.documentUntitled ?? "Untitled document";
    const unknownType =
      listStrings?.table?.documentUnknownType ?? "Unknown type";

    const title = doc.title || doc.documentType || untitled;
    const type = doc.documentType ?? unknownType;

    return (
      <ResponsiveCard>
        <div className="mb-3 flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold text-foreground">{title}</h3>
            <p className="truncate text-muted-foreground text-xs">{type}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <StatusBadge status={doc.status}>
              {getDocumentStatusLabel(doc.status)}
            </StatusBadge>
          </div>
        </div>

        <CardField
          label={listStrings?.table?.priority ?? "Priority"}
          value={<span className="capitalize">{doc.priority}</span>}
        />
        <CardField
          label={listStrings?.table?.uploaded ?? "Uploaded"}
          value={formatDistanceToNowStrict(parseISO(doc.uploadedAt), {
            addSuffix: true,
          })}
        />
        {doc.latestJob && (
          <CardField
            label={listStrings?.table?.aiStatus ?? "AI Status"}
            value={
              <div className="text-right">
                <div className="font-medium">{doc.latestJob.status}</div>
                <div className="text-muted-foreground text-xs">
                  {(() => {
                    const notAvailable =
                      listStrings?.table?.queueStatusNotAvailable ?? "n/a";
                    const queueText = doc.latestJob?.queuedAt
                      ? formatDistanceToNowStrict(
                          parseISO(doc.latestJob.queuedAt),
                          { addSuffix: true },
                        )
                      : notAvailable;
                    const waitingTemplate =
                      listStrings?.table?.queueStatusWaitingTemplate ??
                      "Waiting for analysis {time}";
                    return waitingTemplate.replace("{time}", queueText);
                  })()}
                </div>
              </div>
            }
          />
        )}
        {doc.insight?.summary && (
          <div className="mt-3 border-t pt-3">
            <p className="mb-1 text-muted-foreground text-xs">
              {listStrings?.table?.aiInsight ?? "AI Insight"}
            </p>
            <Streamdown className="prose prose-sm line-clamp-3 max-w-none text-foreground text-sm [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
              {doc.insight.summary}
            </Streamdown>
          </div>
        )}
        <div className="mt-3 flex gap-2">
          <Button variant="outline" size="sm" className="flex-1" asChild>
            <Link
              to={href("/dashboard/documents/:documentId", {
                documentId: doc.id,
              })}
            >
              <span className="flex items-center">
                {listStrings?.table?.mobileViewDetails ?? "View Details"}
                <ArrowUpRightIcon className="ml-2 size-4" />
              </span>
            </Link>
          </Button>
          <Button variant="ghost" size="sm" className="flex-1" asChild>
            <a
              href={`/api/documents/${doc.id}/download`}
              target="_blank"
              rel="noreferrer"
            >
              {listStrings?.table?.mobileDownload ?? "Download"}
            </a>
          </Button>
        </div>
      </ResponsiveCard>
    );
  };

  return (
    <div className="space-y-4">
      {/* Mobile: Virtual card layout */}
      <div className="sm:hidden">
        <VirtualCardView
          data={documents}
          renderItem={renderMobileCard}
          itemHeight={200}
          height="600px"
          emptyState={emptyState}
          loading={isLoading}
        />
        <p className="mt-4 text-center text-muted-foreground text-xs">
          {(() => {
            const template = listStrings?.table?.mobileShowingTemplate;
            if (template) {
              return template.replace("{count}", String(documents.length));
            }
            return `Showing ${documents.length} document${
              documents.length === 1 ? "" : "s"
            }`;
          })()}
        </p>
      </div>

      {/* Desktop: Virtual table layout */}
      <div className="hidden sm:block">
        <VirtualTable
          data={documents}
          columns={columns}
          itemHeight={80}
          height="600px"
          emptyState={emptyState}
          loading={isLoading}
        />
        <p className="mt-4 text-center text-muted-foreground text-xs">
          {(() => {
            const template = listStrings?.table?.mobileShowingTemplate;
            if (template) {
              return template.replace("{count}", String(documents.length));
            }
            return `Showing ${documents.length} document${
              documents.length === 1 ? "" : "s"
            }`;
          })()}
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
            {isLoadingMore ? "Loading…" : "Load more documents"}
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
          <div key={key} className="h-8 w-20 animate-pulse rounded bg-muted" />
        ))}
      </div>
      <div className="space-y-3">
        {DOCUMENT_SKELETON_KEYS.map((key) => (
          <div key={key} className="h-32 animate-pulse rounded bg-muted" />
        ))}
      </div>
    </div>
  );
}
