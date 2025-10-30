import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { ArrowUpRightIcon, FilterIcon } from "lucide-react";
import { Fragment, Suspense } from "react";
import { Await, data, Link, useLocation } from "react-router";

import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import {
  getDocumentStatusSummary,
  getPatientDocuments,
  type PatientDocumentSummary,
} from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/index";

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

export const meta: Route.MetaFunction = () => [{ title: "Documents" }];

export const handle = {
  breadcrumb: () => ({ label: "Documents", to: "../documents" }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = requireUser();
  const url = new URL(request.url);
  const statusParam = url.searchParams.get("status");
  const status = isDocumentStatus(statusParam) ? statusParam : null;

  const documentsPromise = getPatientDocuments(user.id, {
    limit: 100,
    status: status ?? undefined,
  });
  const summaryPromise = getDocumentStatusSummary(user.id);

  return data({
    selectedStatus: status ?? "all",
    documentsPromise,
    summaryPromise,
  });
}

export default function DocumentsRoute({
  loaderData: { selectedStatus, documentsPromise, summaryPromise },
}: Route.ComponentProps) {
  const location = useLocation();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-xl">Documents</CardTitle>
            <CardDescription>
              Monitor ingestion progress and track AI insights as they arrive.
            </CardDescription>
          </div>
          <Suspense fallback={<Skeleton className="h-8 w-48" />}>
            <Await resolve={summaryPromise}>
              {(summary) => (
                <StatusFilter
                  summary={summary}
                  selectedStatus={selectedStatus as StatusKey}
                  currentPath={location.pathname}
                />
              )}
            </Await>
          </Suspense>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<DocumentsSkeleton />}>
            <Await resolve={documentsPromise}>
              {(documents: PatientDocumentSummary[]) => (
                <DocumentsTable documents={documents} />
              )}
            </Await>
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

function StatusFilter({
  summary,
  selectedStatus,
  currentPath,
}: {
  summary: Awaited<ReturnType<typeof getDocumentStatusSummary>>;
  selectedStatus: StatusKey;
  currentPath: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterIcon className="size-4 text-muted-foreground" aria-hidden />
      {statuses.map((status) => {
        const count =
          status.key === "all"
            ? summary.total
            : (summary.perStatus[status.key as Exclude<StatusKey, "all">] ?? 0);
        const isActive = selectedStatus === status.key;
        const search = new URLSearchParams(
          status.key === "all" ? {} : { status: status.key },
        );

        return (
          <Button
            key={status.key}
            variant={isActive ? "default" : "outline"}
            size="sm"
            asChild
          >
            <Link
              to={`${currentPath}${search.toString() ? `?${search.toString()}` : ""}`}
              prefetch="intent"
              aria-current={isActive ? "page" : undefined}
            >
              <span className="font-medium text-xs uppercase tracking-wide">
                {status.label}
              </span>
              <span className="ml-2 rounded bg-background/60 px-2 py-0.5 text-foreground text-xs">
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
  if (documents.length === 0) {
    return <EmptyState message="No documents found for this filter." />;
  }

  return (
    <Fragment>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Document</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead>Uploaded</TableHead>
            <TableHead>Latest job</TableHead>
            <TableHead className="w-2/5">Insight summary</TableHead>
            <TableHead aria-hidden />
          </TableRow>
        </TableHeader>
        <TableBody>
          {documents.map((doc) => (
            <TableRow key={doc.id}>
              <TableCell className="max-w-[200px]">
                <p className="truncate font-medium text-sm">
                  {doc.title || doc.documentType || "Untitled document"}
                </p>
                <p className="truncate text-muted-foreground text-xs">
                  {doc.documentType ?? "Unknown type"}
                </p>
              </TableCell>
              <TableCell>
                <DocumentStatusBadge status={doc.status} />
              </TableCell>
              <TableCell className="text-xs capitalize">
                {doc.priority}
              </TableCell>
              <TableCell className="text-muted-foreground text-xs">
                {formatDistanceToNowStrict(parseISO(doc.uploadedAt), {
                  addSuffix: true,
                })}
              </TableCell>
              <TableCell className="text-muted-foreground text-xs">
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
              </TableCell>
              <TableCell className="text-xs">
                {doc.insight?.summary ? (
                  <span className="line-clamp-2">{doc.insight.summary}</span>
                ) : (
                  <span className="text-muted-foreground">
                    Awaiting AI insight
                  </span>
                )}
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="icon" asChild>
                  <Link to={`../documents/${doc.id}`} prefetch="intent">
                    <ArrowUpRightIcon className="size-4" />
                    <span className="sr-only">View document detail</span>
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="mt-4 text-muted-foreground text-xs">
        Showing {documents.length} document{documents.length === 1 ? "" : "s"}.
      </p>
    </Fragment>
  );
}

function DocumentStatusBadge({
  status,
}: {
  status: PatientDocumentSummary["status"];
}) {
  const styles: Record<PatientDocumentSummary["status"], string> = {
    pending: "bg-amber-100 text-amber-900",
    processing: "bg-sky-100 text-sky-900",
    ready: "bg-emerald-100 text-emerald-900",
    failed: "bg-rose-100 text-rose-900",
    archived: "bg-muted text-muted-foreground",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 font-medium text-xs capitalize ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground text-sm">
      {message}
    </div>
  );
}

function DocumentsSkeleton() {
  const placeholders = [
    "doc-skeleton-1",
    "doc-skeleton-2",
    "doc-skeleton-3",
    "doc-skeleton-4",
    "doc-skeleton-5",
    "doc-skeleton-6",
  ];
  return (
    <div className="space-y-3">
      {placeholders.map((key) => (
        <Skeleton key={key} className="h-16 w-full" />
      ))}
    </div>
  );
}
