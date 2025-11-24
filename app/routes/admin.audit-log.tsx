import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { DownloadIcon } from "lucide-react";
import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, Form, useLoaderData, useSearchParams } from "react-router";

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

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request.headers);

  // Only admins can access this route
  if (user.role !== "admin") {
    throw new Response("Unauthorized", { status: 403 });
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
    getAdminAuditEntries({
      limit,
      offset,
      action,
      resourceType,
      actorId,
      patientId,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    }),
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
  const { user } = await requireUser(request.headers);

  if (user.role !== "admin") {
    return data({ error: "Unauthorized" }, { status: 403 });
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
    const result = await getAdminAuditEntries({
      action: action || undefined,
      resourceType: resourceType || undefined,
      actorId: actorId || undefined,
      patientId: patientId || undefined,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      limit: 10000, // Max export limit
    });

    // Generate export
    let content: string;
    let contentType: string;
    let filename: string;

    if (format === "csv") {
      content = exportAuditToCSV(result.entries);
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

  return data({ error: "Invalid action" }, { status: 400 });
}

export default function AdminAuditLogRoute() {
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
          <h1 className="font-bold text-3xl">Audit Log</h1>
          <p className="text-muted-foreground">
            Comprehensive audit trail for compliance and security monitoring
          </p>
        </div>
        <Button
          onClick={() => setShowExportForm(!showExportForm)}
          variant="outline"
        >
          <DownloadIcon className="mr-2 h-4 w-4" />
          Export
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-medium text-sm">Total Entries</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">
              {stats.totalEntries.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-medium text-sm">Last 24 Hours</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">
              {stats.entriesLast24h.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-medium text-sm">Unique Actors</CardTitle>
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
              Unique Patients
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
            <CardTitle>Export Audit Log</CardTitle>
          </CardHeader>
          <CardContent>
            <Form method="post" className="space-y-4">
              <input type="hidden" name="_intent" value="export" />

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="export-format">Format</Label>
                  <Select name="format" defaultValue="csv">
                    <SelectTrigger id="export-format">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="csv">CSV</SelectItem>
                      <SelectItem value="json">JSON</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="export-actor">Actor</Label>
                  <Select name="actorId" defaultValue="">
                    <SelectTrigger id="export-actor">
                      <SelectValue placeholder="All actors" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All actors</SelectItem>
                      {actors.map((actor) => (
                        <SelectItem key={actor.id} value={actor.id}>
                          {actor.name ?? actor.email ?? actor.id}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="export-action">Action</Label>
                  <Select name="action" defaultValue="">
                    <SelectTrigger id="export-action">
                      <SelectValue placeholder="All actions" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All actions</SelectItem>
                      {actions.map((action) => (
                        <SelectItem key={action} value={action}>
                          {action}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="export-resource">Resource Type</Label>
                  <Select name="resourceType" defaultValue="">
                    <SelectTrigger id="export-resource">
                      <SelectValue placeholder="All types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All types</SelectItem>
                      {resourceTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="export-start">Start Date</Label>
                  <Input
                    type="date"
                    id="export-start"
                    name="startDate"
                    className="w-full"
                  />
                </div>

                <div>
                  <Label htmlFor="export-end">End Date</Label>
                  <Input
                    type="date"
                    id="export-end"
                    name="endDate"
                    className="w-full"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit">Download Export</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowExportForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <Label htmlFor="filter-actor">Actor</Label>
              <Select
                value={searchParams.get("actorId") || ""}
                onValueChange={(value) => handleFilterChange("actorId", value)}
              >
                <SelectTrigger id="filter-actor">
                  <SelectValue placeholder="All actors" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All actors</SelectItem>
                  {actors.map((actor) => (
                    <SelectItem key={actor.id} value={actor.id}>
                      {actor.name ?? actor.email ?? actor.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="filter-action">Action</Label>
              <Select
                value={searchParams.get("action") || ""}
                onValueChange={(value) => handleFilterChange("action", value)}
              >
                <SelectTrigger id="filter-action">
                  <SelectValue placeholder="All actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All actions</SelectItem>
                  {actions.map((action) => (
                    <SelectItem key={action} value={action}>
                      {action}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="filter-resource">Resource Type</Label>
              <Select
                value={searchParams.get("resourceType") || ""}
                onValueChange={(value) =>
                  handleFilterChange("resourceType", value)
                }
              >
                <SelectTrigger id="filter-resource">
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All types</SelectItem>
                  {resourceTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="filter-patient">Patient ID</Label>
              <Input
                type="text"
                id="filter-patient"
                placeholder="Enter patient ID"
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
            Audit Entries ({result.total.toLocaleString()} total)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {result.entries.length === 0 ? (
              <p className="text-center text-muted-foreground">
                No audit entries match your filters.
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
                        <span>{entry.actorName ?? "System"}</span>
                        <span>({entry.actorEmail})</span>
                        <span>•</span>
                        <Badge variant="outline" className="text-xs">
                          {entry.actorRole}
                        </Badge>
                        <span>•</span>
                        <span>{formatRelative(entry.createdAt)}</span>
                      </div>
                      <div className="mt-1 text-muted-foreground text-xs">
                        Patient: {entry.patientName} ({entry.patientEmail})
                      </div>
                      {entry.resourceId && (
                        <div className="mt-1 text-muted-foreground text-xs">
                          Resource: {entry.resourceId}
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
                Page {currentPage} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(result.offset - result.limit)}
                  disabled={result.offset === 0}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(result.offset + result.limit)}
                  disabled={!result.hasMore}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function formatRelative(value: string | null | undefined) {
  if (!value) return "recently";
  try {
    return formatDistanceToNowStrict(parseISO(value), { addSuffix: true });
  } catch {
    return "recently";
  }
}
