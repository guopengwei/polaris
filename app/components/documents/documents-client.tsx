import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { ArrowUpRightIcon } from "lucide-react";
import { Fragment, useMemo } from "react";
import { Link } from "react-router";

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
import type { PatientDocumentSummary } from "~/lib/services/patient-dashboard.server";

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
  value: string | null,
): value is Exclude<StatusKey, "all"> {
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
  const status =
    initialStatus === "all" || !isDocumentStatus(initialStatus)
      ? undefined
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

  if (documentsError) {
    return (
      <div className="py-12 text-center">
        <p className="mb-4 text-red-500">Failed to load documents</p>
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
      {/* Status Filters */}
      <DocumentStatusFilters
        currentStatus={status || "all"}
        statusSummary={statusSummary}
        patientId={patientId}
      />

      {/* Documents Table */}
      <DocumentsTable documents={documents} />
    </div>
  );
}

function DocumentStatusFilters({
  currentStatus,
  statusSummary,
  patientId,
}: {
  currentStatus?: string;
  statusSummary?: any;
  patientId: string;
}) {
  if (!statusSummary)
    return <div className="h-12 animate-pulse rounded bg-muted" />;

  return (
    <div className="flex flex-wrap gap-2">
      {statuses.map((status) => {
        const count =
          status.key === "all"
            ? Object.values(statusSummary.counts).reduce<number>(
                (sum: number, count: number | unknown) =>
                  sum + (typeof count === "number" ? count : 0),
                0,
              )
            : statusSummary.counts[status.key] || 0;

        const isActive =
          currentStatus === status.key ||
          (!currentStatus && status.key === "all") ||
          (currentStatus === undefined && status.key === "all");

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
}: {
  documents: PatientDocumentSummary[];
}) {
  // Define columns for virtual table
  const columns = useMemo<Column<PatientDocumentSummary>[]>(
    () => [
      {
        key: "title",
        header: "Document",
        width: "1fr",
        minWidth: "200px",
        render: (value, doc) => (
          <div>
            <p className="truncate font-medium text-sm">
              {doc.title || doc.documentType || "Untitled document"}
            </p>
            <p className="truncate text-muted-foreground text-xs">
              {doc.documentType ?? "Unknown type"}
            </p>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        width: "120px",
        render: (value) => (
          <StatusBadge status={value as any}>{value}</StatusBadge>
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
        header: "Latest job",
        width: "160px",
        render: (value, doc) => (
          <span className="text-muted-foreground text-xs">
            {doc.latestJob ? (
              <span className="flex flex-col gap-1">
                <span className="font-medium text-foreground">
                  {doc.latestJob.status}
                </span>
                <span>
                  Queued{" "}
                  {doc.latestJob.queuedAt
                    ? formatDistanceToNowStrict(
                        parseISO(doc.latestJob.queuedAt),
                        { addSuffix: true },
                      )
                    : "n/a"}
                </span>
              </span>
            ) : (
              <span>–</span>
            )}
          </span>
        ),
      },
      {
        key: "insight",
        header: "Insight summary",
        width: "2fr",
        minWidth: "200px",
        render: (value, doc) => (
          <span className="text-xs">
            {doc.insight?.summary ? (
              <span className="line-clamp-2">{doc.insight.summary}</span>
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
            <Button variant="ghost" size="icon" asChild>
              <Link to={`../documents/${doc.id}`}>
                <ArrowUpRightIcon className="size-4" />
                <span className="sr-only">View document detail</span>
              </Link>
            </Button>
          </div>
        ),
      },
    ],
    [],
  );

  const emptyState = (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground text-sm">
      <p>No documents found for this filter.</p>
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
        <StatusBadge status={doc.status as any}>{doc.status}</StatusBadge>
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
          label="Latest job"
          value={
            <div className="text-right">
              <div className="font-medium">{doc.latestJob.status}</div>
              <div className="text-muted-foreground text-xs">
                Queued{" "}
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
          <p className="mb-1 text-muted-foreground text-xs">AI Insight:</p>
          <p className="line-clamp-3 text-sm">{doc.insight.summary}</p>
        </div>
      )}
      <Button variant="outline" size="sm" className="mt-3 w-full" asChild>
        <Link to={`../documents/${doc.id}`}>
          View Details
          <ArrowUpRightIcon className="ml-2 size-4" />
        </Link>
      </Button>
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

function DocumentsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={`status-skeleton-${i}`}
            className="h-8 w-20 animate-pulse rounded bg-muted"
          />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={`doc-skeleton-${i}`}
            className="h-32 animate-pulse rounded bg-muted"
          />
        ))}
      </div>
    </div>
  );
}
