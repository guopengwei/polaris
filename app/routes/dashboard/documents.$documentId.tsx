import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import {
  ArrowLeftIcon,
  FileTextIcon,
  ListChecksIcon,
  SparklesIcon,
} from "lucide-react";
import { data, href, Link } from "react-router";

import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { getPatientDocumentDetail } from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/documents.$documentId";

type DocumentDetail = Awaited<ReturnType<typeof getPatientDocumentDetail>>;
type DocumentDetailData = Exclude<DocumentDetail, null>;

export const meta: Route.MetaFunction = ({ data: loaderData }) => {
  const detail = loaderData as DocumentDetail | undefined;
  const title = detail?.document?.title ?? "Document";
  return [{ title: `${title} · Documents` }];
};

export const handle = {
  breadcrumb: (loaderData: DocumentDetail | undefined) => {
    const label = loaderData?.document?.title ?? "Document detail";
    return [
      { label: "Documents", to: href("/dashboard/documents") },
      { label },
    ];
  },
};

export async function loader({ params }: Route.LoaderArgs) {
  const { user } = requireUser();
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

export default function DocumentDetailRoute({
  loaderData,
}: {
  loaderData: DocumentDetailData;
}) {
  const { document, jobs, insight, auditTrail, entities } = loaderData;
  const uploadedAt = document.uploadedAt
    ? format(parseISO(document.uploadedAt), "PPP p")
    : "Unknown";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link to={href("/dashboard/documents")} prefetch="intent">
            <ArrowLeftIcon className="mr-2 size-4" aria-hidden />
            Back to documents
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <FileTextIcon className="size-5" />
              {document.title || document.documentType || "Untitled document"}
            </CardTitle>
            <CardDescription>
              Uploaded {uploadedAt} · Source {document.sourceType}
            </CardDescription>
          </div>
          <DocumentStatusBadge status={document.status} />
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <MetadataItem label="Priority" value={document.priority} />
          <MetadataItem
            label="Checksum"
            value={document.checksum.slice(0, 12)}
          />
          <MetadataItem
            label="Latest update"
            value={formatDistanceToNowStrict(
              parseISO(document.updatedAt ?? new Date().toISOString()),
              { addSuffix: true },
            )}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <InsightCard insight={insight} />
        <JobHistory jobs={jobs} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <EntitiesCard entities={entities} />
        <AuditTrailCard auditTrail={auditTrail} />
      </div>
    </div>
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
    <div className="rounded-lg border border-border/60 bg-muted/40 p-4 text-sm">
      <p className="text-muted-foreground text-xs uppercase tracking-wide">
        {label}
      </p>
      <p className="mt-2 break-words font-medium text-foreground">{value}</p>
    </div>
  );
}

function InsightCard({ insight }: { insight: DocumentDetailData["insight"] }) {
  const highlightItems = insight?.highlights
    ? buildHighlightItems(insight.highlights)
    : [];
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <SparklesIcon className="size-4" /> AI insight
        </CardTitle>
        <CardDescription>
          Summaries generated from the enriched document contents.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {!insight ? (
          <p className="text-muted-foreground">
            This document has not been processed by the assistant yet.
          </p>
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
              Tokens processed: {insight.tokenCount ?? 0}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function JobHistory({ jobs }: { jobs: DocumentDetailData["jobs"] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ListChecksIcon className="size-4" /> Processing history
        </CardTitle>
        <CardDescription>
          Queue attempts, retries, and error information.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {jobs.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No jobs have been recorded for this document yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Queued</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Attempts</TableHead>
                <TableHead>Completed</TableHead>
                <TableHead>Error</TableHead>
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
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Extracted entities</CardTitle>
        <CardDescription>
          Structured values captured during analysis.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {entities.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No structured entities were extracted.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Confidence</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entities.map((entity) => (
                <TableRow key={entity.id}>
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
        )}
      </CardContent>
    </Card>
  );
}

function AuditTrailCard({
  auditTrail,
}: {
  auditTrail: DocumentDetailData["auditTrail"];
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Audit trail</CardTitle>
        <CardDescription>System actions for compliance review.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-xs">
        {auditTrail.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No audit events recorded yet.
          </p>
        ) : (
          auditTrail.map((entry) => (
            <div
              key={entry.id}
              className="rounded-md border border-border/60 bg-muted/40 p-3"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-foreground">
                  {entry.action}
                </span>
                <span className="text-muted-foreground">
                  {entry.createdAt
                    ? format(parseISO(entry.createdAt), "PPP p")
                    : "—"}
                </span>
              </div>
              {entry.notes && (
                <p className="mt-2 text-muted-foreground text-sm">
                  {entry.notes}
                </p>
              )}
            </div>
          ))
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
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 font-medium text-xs capitalize ${styles[status] ?? "bg-muted text-muted-foreground"}`}
    >
      {status}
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
