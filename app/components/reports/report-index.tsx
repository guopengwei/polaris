import { FileTextIcon } from "lucide-react";
import { Form, Link, useLocation } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { useAttentionCopy } from "~/lib/i18n/attention-copy";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import type {
  ReportFamily,
  ReportIndexResult,
  ReportIndexStatus,
} from "~/lib/services/report-index.server";
import { formatDateTime } from "~/lib/utils";

type ReportIndexProps = {
  result: ReportIndexResult;
  familyLabels: Record<ReportFamily, string>;
  showPatient?: boolean;
};

export function ReportIndex({
  result,
  familyLabels,
  showPatient = false,
}: ReportIndexProps) {
  const { language } = useI18n();
  const { admin, common, supportWorkspace } = useTranslations();
  const location = useLocation();
  const filters = new URLSearchParams(location.search);
  const statusLabels: Record<ReportIndexStatus, string> = {
    "not-started": common.status.info,
    pending: common.status.pending,
    processing: common.status.processing,
    completed: common.status.ready,
    failed: common.status.failed,
    excluded: useAttentionCopy().excluded,
  };
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const freshnessLabels = {
    current: common.status.ready,
    stale: common.status.warning,
    unavailable: admin.operations.unavailable,
  } as const;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {result.families.map((summary) => (
          <Card key={summary.family}>
            <CardHeader className="space-y-2 pb-2">
              <CardTitle className="text-base">
                {familyLabels[summary.family]}
              </CardTitle>
              <Badge
                variant={
                  summary.latestStatus === "failed"
                    ? "destructive"
                    : summary.latestStatus === "completed"
                      ? "default"
                      : "secondary"
                }
              >
                {statusLabels[summary.latestStatus]}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {summary.updatedAt ? (
                <p className="text-muted-foreground">
                  {common.reports.fields.generated}:{" "}
                  {formatDateTime(
                    summary.updatedAt,
                    getIntlLocaleTag(language),
                  )}
                </p>
              ) : null}
              {summary.effectiveLanguage ? (
                <p className="text-muted-foreground">
                  {common.reports.fields.language}: {summary.effectiveLanguage}
                </p>
              ) : null}
              <p className="text-muted-foreground">
                {common.reports.fields.reference}:{" "}
                {freshnessLabels[summary.snapshotFreshness]}
              </p>
              {summary.snapshotFreshness === "stale" ? (
                <p className="font-medium text-destructive" role="alert">
                  {common.status.warning}
                </p>
              ) : null}
              {summary.failureText ? (
                <p className="text-destructive" role="status">
                  {common.status.failed}. {common.messages.pleaseTryAgain}.
                </p>
              ) : null}
              <Button
                asChild
                variant="outline"
                size="sm"
                className="min-h-11 w-full"
              >
                <Link to={summary.latestDestination}>
                  {common.actions.view}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {supportWorkspace.molecularTumorBoard.historyTitle}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Form method="get" className="grid gap-3 md:grid-cols-4">
            {["q", "patientId"]
              .filter((name) => filters.has(name))
              .map((name) => (
                <input
                  key={name}
                  type="hidden"
                  name={name}
                  value={filters.get(name) ?? ""}
                />
              ))}
            <div className="space-y-2">
              <Label htmlFor="report-family">
                {common.reports.fields.assessment}
              </Label>
              <select
                id="report-family"
                name="family"
                defaultValue={filters.get("family") ?? ""}
                className="min-h-11 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">
                  {supportWorkspace.queue.filters.labels.all}
                </option>
                {Object.entries(familyLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="report-from">
                {common.reports.fields.generated}
              </Label>
              <Input
                id="report-from"
                type="date"
                name="from"
                defaultValue={filters.get("from") ?? ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="report-to">
                {common.reports.fields.generated}
              </Label>
              <Input
                id="report-to"
                type="date"
                name="to"
                defaultValue={filters.get("to") ?? ""}
              />
            </div>
            <Button type="submit" className="min-h-11 self-end">
              {common.actions.filter}
            </Button>
          </Form>

          {result.artifacts.length === 0 ? (
            <p className="text-muted-foreground">
              {supportWorkspace.molecularTumorBoard.empty}
            </p>
          ) : (
            <ol className="divide-y rounded-md border">
              {result.artifacts.map((artifact) => (
                <li
                  key={`${artifact.family}:${artifact.artifactId}`}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="flex items-center gap-2 font-medium">
                      <FileTextIcon className="size-4" aria-hidden />
                      {familyLabels[artifact.family]}
                    </p>
                    {showPatient && artifact.patient ? (
                      <p className="text-sm">{artifact.patient.name}</p>
                    ) : null}
                    <p className="text-muted-foreground text-sm">
                      {common.reports.fields.generated}:{" "}
                      {formatDateTime(
                        artifact.generatedAt,
                        getIntlLocaleTag(language),
                      )}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {common.reports.fields.reference}:{" "}
                      {artifact.snapshotReference ?? "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      role={
                        artifact.snapshotFreshness === "stale"
                          ? "alert"
                          : undefined
                      }
                      variant={
                        artifact.snapshotFreshness === "stale"
                          ? "destructive"
                          : "outline"
                      }
                    >
                      {freshnessLabels[artifact.snapshotFreshness]}
                    </Badge>
                    {artifact.pdfAvailable ? (
                      <Badge variant="outline">PDF</Badge>
                    ) : null}
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                    >
                      <Link to={artifact.destination}>
                        {common.actions.view}
                      </Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground text-sm">
                {result.page} / {totalPages}
              </span>
              <div className="flex gap-2">
                {result.page > 1 ? (
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                  >
                    <Link to={pageHref(location.search, result.page - 1)}>
                      {common.actions.back}
                    </Link>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    disabled
                  >
                    {common.actions.back}
                  </Button>
                )}
                {result.page < totalPages ? (
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                  >
                    <Link to={pageHref(location.search, result.page + 1)}>
                      {common.actions.continue}
                    </Link>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    disabled
                  >
                    {common.actions.continue}
                  </Button>
                )}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function pageHref(search: string, page: number) {
  const params = new URLSearchParams(search);
  if (page <= 1) params.delete("page");
  else params.set("page", String(page));
  return `?${params.toString()}`;
}
