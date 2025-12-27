import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { DownloadIcon } from "lucide-react";
import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  data,
  Form,
  type MetaFunction,
  useLoaderData,
  useSearchParams,
} from "react-router";

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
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

type LoaderData = {
  result: AdminAuditResult;
  stats: Awaited<ReturnType<typeof getAuditStats>>;
  actors: Awaited<ReturnType<typeof getAuditActors>>;
  actions: string[];
  resourceTypes: string[];
};

export const meta: MetaFunction = ({ matches }) => {
  const t = getMetaDictionary(matches).admin.auditLog;
  return [{ title: t.metaTitle }];
};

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
  const limit = Number(url.searchParams.get("limit")) || 50;
  const offset = Number(url.searchParams.get("offset")) || 0;
  const action = url.searchParams.get("action") || undefined;
  const resourceType = url.searchParams.get("resourceType") || undefined;
  const actorId = url.searchParams.get("actorId") || undefined;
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
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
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
    const action = formData.get("action") as string | null;
    const resourceType = formData.get("resourceType") as string | null;
    const actorId = formData.get("actorId") as string | null;
    const patientId = formData.get("patientId") as string | null;
    const startDate = formData.get("startDate") as string | null;
    const endDate = formData.get("endDate") as string | null;

    // Fetch all matching entries (no limit for export)
    const result = await getAdminAuditEntries(
      {
        action: action || undefined,
        resourceType: resourceType || undefined,
        actorId: actorId || undefined,
        patientId: patientId || undefined,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        limit: 10000, // Max export limit
      },
      { descriptionCopy: uiCopy.common.auditLog.descriptions },
    );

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
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  return data({ error: "invalid-action" }, { status: 400 });
}

export default function AdminAuditLogRoute() {
  const translations = useTranslations();
  const t = translations.admin.auditLog;
  const commonT = translations.common;
  const paginationT = translations.common.pagination;
  const { result, stats, actors, actions, resourceTypes } =
    useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showExportForm, setShowExportForm] = useState(false);

  const currentPage = Math.floor(result.offset / result.limit) + 1;
  const totalPages = Math.ceil(result.total / result.limit);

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

  const handlePageChange = (newOffset: number) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("offset", newOffset.toString());
    setSearchParams(newParams);
  };

  return (
    <div className="container mx-auto space-y-6 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-3xl">{t.title}</h1>
          <p className="text-muted-foreground">{t.description}</p>
        </div>
        <Button
          onClick={() => setShowExportForm(!showExportForm)}
          variant="outline"
        >
          <DownloadIcon className="mr-2 h-4 w-4" />
          {commonT.actions.export}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-medium text-sm">
              {t.stats.totalEntries}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">
              {stats.totalEntries.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-medium text-sm">
              {t.stats.last24Hours}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">
              {stats.entriesLast24h.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-medium text-sm">
              {t.stats.uniqueActors}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">
              {stats.uniqueActors.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-medium text-sm">
              {t.stats.uniquePatients}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">
              {stats.uniquePatients.toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Export Form */}
      {showExportForm && (
        <Card>
          <CardHeader>
            <CardTitle>{t.export.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <Form method="post" className="space-y-4">
              <input type="hidden" name="_intent" value="export" />

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="export-format">
                    {t.export.fields.format}
                  </Label>
                  <Select name="format" defaultValue="csv">
                    <SelectTrigger id="export-format">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="csv">
                        {t.export.formats.csv}
                      </SelectItem>
                      <SelectItem value="json">
                        {t.export.formats.json}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="export-actor">{t.export.fields.actor}</Label>
                  <Select name="actorId" defaultValue="">
                    <SelectTrigger id="export-actor">
                      <SelectValue placeholder={t.common.allActors} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">{t.common.allActors}</SelectItem>
                      {actors.map((actor) => (
                        <SelectItem key={actor.id} value={actor.id}>
                          {actor.name ?? actor.email ?? actor.id}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="export-action">
                    {t.export.fields.action}
                  </Label>
                  <Select name="action" defaultValue="">
                    <SelectTrigger id="export-action">
                      <SelectValue placeholder={t.common.allActions} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">{t.common.allActions}</SelectItem>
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
                  <Select name="resourceType" defaultValue="">
                    <SelectTrigger id="export-resource">
                      <SelectValue placeholder={t.common.allResourceTypes} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">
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
                    className="w-full"
                  />
                </div>

                <div>
                  <Label htmlFor="export-end">{t.export.fields.endDate}</Label>
                  <Input
                    type="date"
                    id="export-end"
                    name="endDate"
                    className="w-full"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit">{t.export.download}</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowExportForm(false)}
                >
                  {commonT.actions.cancel}
                </Button>
              </div>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>{t.filters.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <Label htmlFor="filter-actor">{t.filters.actor}</Label>
              <Select
                value={searchParams.get("actorId") || ""}
                onValueChange={(value) => handleFilterChange("actorId", value)}
              >
                <SelectTrigger id="filter-actor">
                  <SelectValue placeholder={t.common.allActors} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{t.common.allActors}</SelectItem>
                  {actors.map((actor) => (
                    <SelectItem key={actor.id} value={actor.id}>
                      {actor.name ?? actor.email ?? actor.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="filter-action">{t.filters.action}</Label>
              <Select
                value={searchParams.get("action") || ""}
                onValueChange={(value) => handleFilterChange("action", value)}
              >
                <SelectTrigger id="filter-action">
                  <SelectValue placeholder={t.common.allActions} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{t.common.allActions}</SelectItem>
                  {actions.map((action) => (
                    <SelectItem key={action} value={action}>
                      {action}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="filter-resource">{t.filters.resourceType}</Label>
              <Select
                value={searchParams.get("resourceType") || ""}
                onValueChange={(value) =>
                  handleFilterChange("resourceType", value)
                }
              >
                <SelectTrigger id="filter-resource">
                  <SelectValue placeholder={t.common.allResourceTypes} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{t.common.allResourceTypes}</SelectItem>
                  {resourceTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="filter-patient">{t.filters.patientId}</Label>
              <Input
                type="text"
                id="filter-patient"
                placeholder={t.filters.patientIdPlaceholder}
                value={searchParams.get("patientId") || ""}
                onChange={(e) =>
                  handleFilterChange("patientId", e.target.value)
                }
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
          <div className="space-y-4">
            {result.entries.length === 0 ? (
              <p className="text-center text-muted-foreground">
                {t.entries.empty}
              </p>
            ) : (
              result.entries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-lg border border-border p-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium">{entry.description}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-muted-foreground text-xs">
                        <span>{entry.actorName ?? t.entries.actorSystem}</span>
                        <span>({entry.actorEmail})</span>
                        <span>•</span>
                        <Badge variant="outline" className="text-xs">
                          {entry.actorRole}
                        </Badge>
                        <span>•</span>
                        <span>
                          {formatRelative(entry.createdAt, t.relativeFallback)}
                        </span>
                      </div>
                      <div className="mt-1 text-muted-foreground text-xs">
                        {formatTranslation(t.entries.patientTemplate, {
                          name: entry.patientName ?? "",
                          email: entry.patientEmail ?? "",
                        })}
                      </div>
                      {entry.resourceId && (
                        <div className="mt-1 text-muted-foreground text-xs">
                          {formatTranslation(t.entries.resourceTemplate, {
                            resourceId: entry.resourceId,
                          })}
                        </div>
                      )}
                    </div>
                    <Badge variant="secondary">{entry.resourceType}</Badge>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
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

function formatRelative(value: string | null | undefined, fallback: string) {
  if (!value) return fallback;
  try {
    return formatDistanceToNowStrict(parseISO(value), { addSuffix: true });
  } catch {
    return fallback;
  }
}
