import { DownloadIcon, XIcon } from "lucide-react";
import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  data,
  Form,
  type MetaFunction,
  useActionData,
  useLoaderData,
  useSearchParams,
} from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { MobileRecord, MobileRecordField } from "~/components/ui/data-table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { MetricStrip, MetricStripItem } from "~/components/ui/metric-strip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { useWorkflowControlsCopy } from "~/lib/i18n/workflow-controls-copy";
import {
  type AdminAuditResult,
  exportAuditToCSV,
  exportAuditToJSON,
  getAdminAuditEntries,
  getAuditActions,
  getAuditActors,
  getAuditResourceTypes,
  getAuditStats,
} from "~/lib/services/admin-audit.server";
import { requireUser } from "~/middlewares/auth-guard";

const ALL_SELECT_VALUE = "__all__" as const;

function normalizeSelectValue(value: string | null) {
  if (!value || value === ALL_SELECT_VALUE) {
    return undefined;
  }
  return value;
}

function utcDateBoundary(value: string | null, inclusiveEnd = false) {
  if (!value) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value))
    throw new Response("invalid_audit_date", { status: 400 });
  const boundary = new Date(`${value}T00:00:00Z`);
  if (
    !Number.isFinite(boundary.valueOf()) ||
    boundary.toISOString().slice(0, 10) !== value
  )
    throw new Response("invalid_audit_date", { status: 400 });
  if (inclusiveEnd) boundary.setUTCDate(boundary.getUTCDate() + 1);
  return boundary;
}

type LoaderData = {
  result: AdminAuditResult;
  stats: Awaited<ReturnType<typeof getAuditStats>>;
  actors: Awaited<ReturnType<typeof getAuditActors>>;
  actions: string[];
  resourceTypes: string[];
};

export const meta: MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.admin?.auditLog?.metaTitle);

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("admin.auditLog.breadcrumb"),
    to: "/admin/audit-log",
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);

  // Only admins can access this route
  if (user.role !== "admin") {
    throw new Response(null, { status: 403 });
  }

  const url = new URL(request.url);
  const limit = Math.max(
    1,
    Math.min(100, Math.trunc(Number(url.searchParams.get("limit"))) || 50),
  );
  const offset = Math.max(
    0,
    Math.min(100_000, Math.trunc(Number(url.searchParams.get("offset"))) || 0),
  );
  const action = normalizeSelectValue(url.searchParams.get("action"));
  const resourceType = normalizeSelectValue(
    url.searchParams.get("resourceType"),
  );
  const actorId = normalizeSelectValue(url.searchParams.get("actorId"));
  const patientId = url.searchParams.get("patientId") || undefined;
  const startDate = url.searchParams.get("startDate");
  const endDate = url.searchParams.get("endDate");

  const [result, stats, actors, actions, resourceTypes] = await Promise.all([
    getAdminAuditEntries(
      {
        limit,
        offset,
        action,
        resourceType,
        actorId,
        patientId,
        startDate: utcDateBoundary(startDate),
        endDateExclusive: utcDateBoundary(endDate, true),
      },
      { descriptionCopy: uiCopy.common.auditLog.descriptions },
    ),
    getAuditStats(),
    getAuditActors(),
    getAuditActions(),
    getAuditResourceTypes(),
  ]);

  return data<LoaderData>({
    result,
    stats,
    actors,
    actions,
    resourceTypes,
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);

  if (user.role !== "admin") {
    return data({ error: "unauthorized" }, { status: 403 });
  }

  const formData = await request.formData();
  const intent = formData.get("_intent");
  const format = formData.get("format");

  if (intent === "export") {
    // Get filters from form
    const action = normalizeSelectValue(
      formData.get("action") as string | null,
    );
    const resourceType = normalizeSelectValue(
      formData.get("resourceType") as string | null,
    );
    const actorId = normalizeSelectValue(
      formData.get("actorId") as string | null,
    );
    const patientId = formData.get("patientId") as string | null;
    const startDate = formData.get("startDate") as string | null;
    const endDate = formData.get("endDate") as string | null;

    // Reject incomplete exports rather than sending a silent truncation.
    const result = await getAdminAuditEntries(
      {
        action,
        resourceType,
        actorId,
        patientId: patientId || undefined,
        startDate: utcDateBoundary(startDate),
        endDateExclusive: utcDateBoundary(endDate, true),
        limit: 10000, // Max export limit
      },
      { descriptionCopy: uiCopy.common.auditLog.descriptions },
    );

    if (result.hasMore)
      return data({ error: "audit_export_narrow_filters" }, { status: 413 });
    // Generate export
    let content: string;
    let contentType: string;
    let filename: string;

    if (format === "csv") {
      content = exportAuditToCSV(
        result.entries,
        uiCopy.common.auditLog.csvHeaders,
      );
      contentType = "text/csv";
      filename = `audit-log-${new Date().toISOString().split("T")[0]}.csv`;
    } else {
      content = exportAuditToJSON(result.entries);
      contentType = "application/json";
      filename = `audit-log-${new Date().toISOString().split("T")[0]}.json`;
    }

    return new Response(content, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  return data({ error: "invalid-action" }, { status: 400 });
}

export default function AdminAuditLogRoute() {
  const translations = useTranslations();
  const t = translations.admin.auditLog;
  const actionResult = useActionData<typeof action>();
  const workflowCopy = useWorkflowControlsCopy();
  const commonT = translations.common;
  const paginationT = translations.common.pagination;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const { result, stats, actors, actions, resourceTypes } =
    useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showExportDialog, setShowExportDialog] = useState(false);

  const currentPage = Math.floor(result.offset / result.limit) + 1;
  const totalPages = Math.ceil(result.total / result.limit);

  const actorIdValue = searchParams.get("actorId") ?? ALL_SELECT_VALUE;
  const actionValue = searchParams.get("action") ?? ALL_SELECT_VALUE;
  const resourceTypeValue =
    searchParams.get("resourceType") ?? ALL_SELECT_VALUE;

  const hasActiveFilters =
    searchParams.has("action") ||
    searchParams.has("resourceType") ||
    searchParams.has("actorId") ||
    searchParams.has("patientId");

  const handleFilterChange = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    newParams.set("offset", "0"); // Reset to first page
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const handlePageChange = (newOffset: number) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("offset", newOffset.toString());
    setSearchParams(newParams);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        size="lg"
        title={t.title}
        description={t.description}
        actions={
          <Button onClick={() => setShowExportDialog(true)} variant="outline">
            <DownloadIcon className="mr-2 h-4 w-4" />
            {commonT.actions.export}
          </Button>
        }
      />

      <MetricStrip>
        <MetricStripItem
          label={t.stats.totalEntries}
          value={stats.totalEntries.toLocaleString()}
        />
        <MetricStripItem
          label={t.stats.last24Hours}
          value={stats.entriesLast24h.toLocaleString()}
        />
        <MetricStripItem
          label={t.stats.uniqueActors}
          value={stats.uniqueActors.toLocaleString()}
        />
        <MetricStripItem
          label={t.stats.uniquePatients}
          value={stats.uniquePatients.toLocaleString()}
        />
      </MetricStrip>

      {actionResult?.error === "audit_export_narrow_filters" && (
        <p role="alert" className="text-destructive text-sm">
          {workflowCopy.auditExportLimit}
        </p>
      )}
      {/* Export Dialog */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t.export.title}</DialogTitle>
          </DialogHeader>
          <Form
            method="post"
            className="space-y-4"
            onSubmit={() => setShowExportDialog(false)}
          >
            <input type="hidden" name="_intent" value="export" />
            <input
              type="hidden"
              name="patientId"
              value={searchParams.get("patientId") ?? ""}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="export-format">{t.export.fields.format}</Label>
                <Select name="format" defaultValue="csv">
                  <SelectTrigger id="export-format">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="csv">{t.export.formats.csv}</SelectItem>
                    <SelectItem value="json">
                      {t.export.formats.json}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="export-actor">{t.export.fields.actor}</Label>
                <Select name="actorId" defaultValue={actorIdValue}>
                  <SelectTrigger id="export-actor">
                    <SelectValue placeholder={t.common.allActors} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_SELECT_VALUE}>
                      {t.common.allActors}
                    </SelectItem>
                    {actors.map((actor) => (
                      <SelectItem key={actor.id} value={actor.id}>
                        {actor.name ?? actor.email ?? actor.id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="export-action">{t.export.fields.action}</Label>
                <Select name="action" defaultValue={actionValue}>
                  <SelectTrigger id="export-action">
                    <SelectValue placeholder={t.common.allActions} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_SELECT_VALUE}>
                      {t.common.allActions}
                    </SelectItem>
                    {actions.map((action) => (
                      <SelectItem key={action} value={action}>
                        {action}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="export-resource">
                  {t.export.fields.resourceType}
                </Label>
                <Select name="resourceType" defaultValue={resourceTypeValue}>
                  <SelectTrigger id="export-resource">
                    <SelectValue placeholder={t.common.allResourceTypes} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_SELECT_VALUE}>
                      {t.common.allResourceTypes}
                    </SelectItem>
                    {resourceTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="export-start">
                  {t.export.fields.startDate}
                </Label>
                <Input
                  type="date"
                  id="export-start"
                  name="startDate"
                  defaultValue={searchParams.get("startDate") ?? ""}
                  className="w-full"
                />
              </div>

              <div>
                <Label htmlFor="export-end">{t.export.fields.endDate}</Label>
                <Input
                  type="date"
                  id="export-end"
                  name="endDate"
                  defaultValue={searchParams.get("endDate") ?? ""}
                  className="w-full"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowExportDialog(false)}
              >
                {commonT.actions.cancel}
              </Button>
              <Button type="submit">{t.export.download}</Button>
            </div>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Filters */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <CardTitle className="text-base">{t.filters.title}</CardTitle>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 lg:px-3"
              onClick={clearFilters}
            >
              <XIcon className="mr-2 h-4 w-4" />
              {t.filters.clear}
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="filter-actor" className="text-xs">
                {t.filters.actor}
              </Label>
              <Select
                value={actorIdValue}
                onValueChange={(value) =>
                  handleFilterChange(
                    "actorId",
                    value === ALL_SELECT_VALUE ? "" : value,
                  )
                }
              >
                <SelectTrigger id="filter-actor" className="h-9">
                  <SelectValue placeholder={t.common.allActors} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_SELECT_VALUE}>
                    {t.common.allActors}
                  </SelectItem>
                  {actors.map((actor) => (
                    <SelectItem key={actor.id} value={actor.id}>
                      {actor.name ?? actor.email ?? actor.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="filter-action" className="text-xs">
                {t.filters.action}
              </Label>
              <Select
                value={actionValue}
                onValueChange={(value) =>
                  handleFilterChange(
                    "action",
                    value === ALL_SELECT_VALUE ? "" : value,
                  )
                }
              >
                <SelectTrigger id="filter-action" className="h-9">
                  <SelectValue placeholder={t.common.allActions} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_SELECT_VALUE}>
                    {t.common.allActions}
                  </SelectItem>
                  {actions.map((action) => (
                    <SelectItem key={action} value={action}>
                      {action}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="filter-resource" className="text-xs">
                {t.filters.resourceType}
              </Label>
              <Select
                value={resourceTypeValue}
                onValueChange={(value) =>
                  handleFilterChange(
                    "resourceType",
                    value === ALL_SELECT_VALUE ? "" : value,
                  )
                }
              >
                <SelectTrigger id="filter-resource" className="h-9">
                  <SelectValue placeholder={t.common.allResourceTypes} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_SELECT_VALUE}>
                    {t.common.allResourceTypes}
                  </SelectItem>
                  {resourceTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="filter-patient" className="text-xs">
                {t.filters.patientId}
              </Label>
              <Input
                type="text"
                id="filter-patient"
                placeholder={t.filters.patientIdPlaceholder}
                value={searchParams.get("patientId") || ""}
                onChange={(e) =>
                  handleFilterChange("patientId", e.target.value)
                }
                className="h-9"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audit Entries */}
      <Card>
        <CardHeader>
          <CardTitle>
            {formatTranslation(t.entries.titleTemplate, {
              total: result.total.toLocaleString(),
            })}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border border-y md:hidden">
            {result.entries.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">
                {t.entries.empty}
              </p>
            ) : (
              result.entries.map((entry) => (
                <MobileRecord key={entry.id}>
                  <MobileRecordField
                    label={t.entries.headers.action}
                    value={entry.description}
                  />
                  <MobileRecordField
                    label={t.entries.headers.actor}
                    value={
                      <span className="flex flex-col items-end gap-1">
                        <span className="font-medium">
                          {entry.actorName ?? t.entries.actorSystem}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          {entry.actorEmail}
                        </span>
                        <Badge variant="outline">{entry.actorRole}</Badge>
                      </span>
                    }
                  />
                  <MobileRecordField
                    label={t.entries.headers.patient}
                    value={
                      entry.patientName ||
                      entry.patientEmail || (
                        <span className="text-muted-foreground">-</span>
                      )
                    }
                  />
                  <MobileRecordField
                    label={t.entries.headers.resource}
                    value={
                      <span className="flex min-w-0 flex-col items-end gap-1">
                        <Badge variant="secondary">{entry.resourceType}</Badge>
                        {entry.resourceId ? (
                          <span className="break-all font-mono text-muted-foreground text-xs">
                            {entry.resourceId}
                          </span>
                        ) : null}
                      </span>
                    }
                  />
                  <MobileRecordField
                    label={t.entries.headers.date}
                    value={
                      formatRelativeTime(entry.createdAt) || t.relativeFallback
                    }
                  />
                </MobileRecord>
              ))
            )}
          </div>
          <div className="hidden rounded-md border md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.entries.headers.action || "Action"}</TableHead>
                  <TableHead>{t.entries.headers.actor || "Actor"}</TableHead>
                  <TableHead>
                    {t.entries.headers.patient || "Patient"}
                  </TableHead>
                  <TableHead>
                    {t.entries.headers.resource || "Resource"}
                  </TableHead>
                  <TableHead className="text-right">
                    {t.entries.headers.date || "Date"}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.entries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      {t.entries.empty}
                    </TableCell>
                  </TableRow>
                ) : (
                  result.entries.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="font-medium">
                        {entry.description}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-sm">
                            {entry.actorName ?? t.entries.actorSystem}
                          </span>
                          <span className="text-muted-foreground text-xs">
                            {entry.actorEmail}
                          </span>
                          <Badge
                            variant="outline"
                            className="mt-1 h-5 w-fit text-[10px]"
                          >
                            {entry.actorRole}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        {entry.patientName || entry.patientEmail ? (
                          <div className="flex flex-col">
                            <span className="text-sm">{entry.patientName}</span>
                            <span className="text-muted-foreground text-xs">
                              {entry.patientEmail}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant="secondary" className="w-fit">
                            {entry.resourceType}
                          </Badge>
                          {entry.resourceId && (
                            <span
                              className="max-w-[150px] truncate font-mono text-muted-foreground text-xs"
                              title={entry.resourceId}
                            >
                              {entry.resourceId}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        {formatRelativeTime(entry.createdAt) ||
                          t.relativeFallback}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-muted-foreground text-sm">
                {formatTranslation(paginationT.pageOfTemplate, {
                  page: currentPage,
                  total: totalPages,
                })}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(result.offset - result.limit)}
                  disabled={result.offset === 0}
                >
                  {paginationT.previous}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(result.offset + result.limit)}
                  disabled={!result.hasMore}
                >
                  {paginationT.next}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
