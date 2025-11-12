import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { ArrowUpRightIcon } from "lucide-react";
import { useCallback, useMemo } from "react";
import { href, Link } from "react-router";

import { DocumentRowActions } from "~/components/documents/document-row-actions";
import { DocumentUploadPanel } from "~/components/documents/document-upload-panel";
import { Button } from "~/components/ui/button";
import { CardField, ResponsiveCard } from "~/components/ui/data-table";
import { StatusBadge } from "~/components/ui/status-badge";
import {
  type Column,
  VirtualCardView,
  VirtualTable,
} from "~/components/ui/virtual-table";
import {
  useDocumentStatusSummary,
  useDocuments,
} from "~/lib/hooks/use-documents";
import type {
  DocumentStatus,
  DocumentStatusSummary,
  PatientDocumentSummary,
} from "~/lib/services/patient-dashboard.server";

const statuses = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "processing", label: "Processing" },
  { key: "ready", label: "Ready" },
  { key: "failed", label: "Failed" },
  { key: "archived", label: "Archived" },
] as const;

type StatusKey = (typeof statuses)[number]["key"];

function isDocumentStatus(
  value: string | null | undefined,
): value is DocumentStatus {
  return (
    value === "pending" ||
    value === "processing" ||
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
  } = useDocuments(patientId, status);

  const {
    data: statusSummary,
    isLoading: statusLoading,
    refetch: refetchStatusSummary,
  } = useDocumentStatusSummary(patientId);

  const handleDocumentsChanged = useCallback(() => {
    refetchDocuments();
    refetchStatusSummary();
  }, [refetchDocuments, refetchStatusSummary]);

  if (documentsError) {
    return (
      <div className="py-12 text-center">
        <p className="mb-4 text-red-500">
          There was an issue loading your documents.
        </p>
        <Button onClick={() => refetchDocuments()} variant="outline">
          Try Again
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
  if (!statusSummary)
    return <div className="h-12 animate-pulse rounded bg-muted" />;

  return (
    <div className="flex flex-wrap gap-2">
      {statuses.map((status) => {
        const count = isDocumentStatus(status.key)
          ? (statusSummary.perStatus[status.key] ?? 0)
          : Object.values(statusSummary.perStatus).reduce<number>(
              (sum, value) => sum + value,
              0,
            );

        const isActive = currentStatus === status.key;

        return (
          <Button
            key={status.key}
            variant={isActive ? "default" : "secondary"}
            size="sm"
            className="gap-1"
            asChild
          >
            <Link to={`?status=${status.key}`}>
              <span className="font-medium text-xs uppercase tracking-wide">
                {status.label}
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
}: {
  documents: PatientDocumentSummary[];
  onDocumentDeleted: () => void;
}) {
  // Define columns for virtual table
  const columns = useMemo<Column<PatientDocumentSummary>[]>(
    () => [
      {
        key: "title",
        header: "Document",
        width: "1fr",
        minWidth: "200px",
        render: (_value, doc) => (
          <div className="w-full">
            <p
              className="truncate font-medium text-sm"
              title={doc.title || doc.documentType || "Untitled document"}
            >
              {doc.title || doc.documentType || "Untitled document"}
            </p>
            <p
              className="truncate text-muted-foreground text-xs"
              title={doc.documentType ?? "Unknown type"}
            >
              {doc.documentType ?? "Unknown type"}
            </p>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        width: "120px",
        render: (_value, doc) => (
          <StatusBadge status={doc.status}>{doc.status}</StatusBadge>
        ),
      },
      {
        key: "priority",
        header: "Priority",
        width: "100px",
        render: (value) => <span className="text-xs capitalize">{value}</span>,
      },
      {
        key: "uploadedAt",
        header: "Uploaded",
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
        header: "Queue Status",
        width: "160px",
        render: (_value, doc) => {
          const queueText = doc.latestJob?.queuedAt
            ? formatDistanceToNowStrict(parseISO(doc.latestJob.queuedAt), {
                addSuffix: true,
              })
            : "n/a";
          const fullText = doc.latestJob
            ? `${doc.latestJob.status} - Waiting for analysis ${queueText}`
            : "No pending jobs";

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
                  <span className="truncate">
                    Waiting for analysis {queueText}
                  </span>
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
        header: "Summary",
        width: "2fr",
        minWidth: "200px",
        render: (_value, doc) => (
          <span className="block w-full text-xs">
            {doc.insight?.summary ? (
              <span className="line-clamp-2" title={doc.insight.summary}>
                {doc.insight.summary}
              </span>
            ) : (
              <span className="text-muted-foreground">Awaiting AI insight</span>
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
    [onDocumentDeleted],
  );

  const emptyState = (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground text-sm">
      <p>
        No documents match your current filter. Try selecting another status.
      </p>
    </div>
  );

  if (documents.length === 0) {
    return emptyState;
  }

  // Mobile card renderer for virtual view
  const renderMobileCard = (doc: PatientDocumentSummary) => (
    <ResponsiveCard>
      <div className="mb-3 flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-foreground">
            {doc.title || doc.documentType || "Untitled document"}
          </h3>
          <p className="truncate text-muted-foreground text-xs">
            {doc.documentType ?? "Unknown type"}
          </p>
        </div>
        <StatusBadge status={doc.status}>{doc.status}</StatusBadge>
      </div>

      <CardField
        label="Priority"
        value={<span className="capitalize">{doc.priority}</span>}
      />
      <CardField
        label="Uploaded"
        value={formatDistanceToNowStrict(parseISO(doc.uploadedAt), {
          addSuffix: true,
        })}
      />
      {doc.latestJob && (
        <CardField
          label="AI Status"
          value={
            <div className="text-right">
              <div className="font-medium">{doc.latestJob.status}</div>
              <div className="text-muted-foreground text-xs">
                Waiting for analysis{" "}
                {doc.latestJob.queuedAt
                  ? formatDistanceToNowStrict(
                      parseISO(doc.latestJob.queuedAt),
                      { addSuffix: true },
                    )
                  : "n/a"}
              </div>
            </div>
          }
        />
      )}
      {doc.insight?.summary && (
        <div className="mt-3 border-t pt-3">
          <p className="mb-1 text-muted-foreground text-xs">AI Insight</p>
          <p className="line-clamp-3 text-sm">{doc.insight.summary}</p>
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
              View Details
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
            Download
          </a>
        </Button>
      </div>
    </ResponsiveCard>
  );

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
        />
        <p className="mt-4 text-center text-muted-foreground text-xs">
          Showing {documents.length} document{documents.length === 1 ? "" : "s"}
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
        />
        <p className="mt-4 text-center text-muted-foreground text-xs">
          Showing {documents.length} document{documents.length === 1 ? "" : "s"}
        </p>
      </div>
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
