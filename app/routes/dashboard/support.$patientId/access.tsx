import { useCallback, useMemo, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData } from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Separator } from "~/components/ui/separator";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { isCaregiverRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { TranslationDictionary } from "~/lib/i18n/types";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import type {
  CaregiverAccessLevel,
  CaregiverRelationshipStatus,
} from "~/lib/services/caregiver-access.server";
import {
  getSupportPatientAccessSummary,
  requestSupportAccessElevation,
  type SupportPatientAccessSummary,
} from "~/lib/services/support-patient-access.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";

type LoaderData = SupportPatientAccessSummary;

type AccessTranslations = ReturnType<
  typeof useTranslations
>["supportWorkspace"]["access"];

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).supportWorkspace.messages.errors[
        "patient-id-required"
      ],
      { status: 400 },
    );
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const summary = await getSupportPatientAccessSummary({
    patientId,
    viewerId: user.id,
    viewerRole: user.role as import("~/lib/constants/roles").UserRole,
  });

  // Log workspace view
  await logWorkspaceView({
    actorId: user.id,
    patientId,
    tab: "access",
  });

  return data<LoaderData>(summary);
}

export async function action({ request, params, context }: ActionFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    return data({ error: "patient-id-required" }, { status: 400 });
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const env = context.cloudflare?.env;
  const formData = await request.formData();
  const intent = formData.get("_intent");

  if (intent === "request-manage-access") {
    if (!isCaregiverRole(user.role)) {
      return data({ error: "only-caregiver" }, { status: 403 });
    }
    try {
      await requestSupportAccessElevation({
        patientId,
        caregiverId: user.id,
        env,
      });
    } catch (error) {
      const code = error instanceof Error ? error.message : null;
      const errorKey =
        code === "relationship-not-found" ||
        code === "caregiver-not-active" ||
        code === "already-has-manage-access"
          ? code
          : "request-failed";
      return data({ error: errorKey }, { status: 400 });
    }
    return data({ status: "success" });
  }

  return data({ error: "unsupported-action" }, { status: 400 });
}

export default function SupportPatientAccessRoute() {
  const summary = useLoaderData<typeof loader>();
  const { common, supportWorkspace } = useTranslations();
  const t = supportWorkspace.access;
  const pageTitle = supportWorkspace.layout.tabs.access;
  const resourceTypes = useMemo(() => {
    const unique = new Set(
      summary.auditEntries.map((entry) => entry.resourceType),
    );
    const types = Array.from(unique)
      .filter((value) => Boolean(value))
      .sort();
    if (!types.includes("data_campaign")) {
      types.push("data_campaign");
    }
    return types;
  }, [summary.auditEntries]);
  const [auditFilter, setAuditFilter] = useState("all");
  const [auditTimeframe, setAuditTimeframe] = useState("all");

  return (
    <div className="space-y-6">
      <PageHeader as="h2" size="md" title={pageTitle} />
      <PermissionCard viewer={summary.viewer} t={t} />
      <CaregiverList caregivers={summary.caregivers} t={t} />
      <AuditTimeline
        entries={summary.auditEntries}
        filter={auditFilter}
        onFilterChange={setAuditFilter}
        resourceTypes={resourceTypes}
        timeframe={auditTimeframe}
        onTimeframeChange={setAuditTimeframe}
        t={t}
        common={common}
      />
    </div>
  );
}

function PermissionCard({
  viewer,
  t,
}: {
  viewer: SupportPatientAccessSummary["viewer"];
  t: AccessTranslations;
}) {
  const requestFetcher = useFetcher<{
    status?: string;
    error?: string;
    message?: string;
  }>();
  const accessLevel = viewer.caregiverAccess?.accessLevel;
  const hasManageAccess = accessLevel === "edit";
  const isRequesting = requestFetcher.state !== "idle";
  const requestSucceeded = requestFetcher.data?.status === "success";
  const errorMessageKey = requestFetcher.data?.error;
  const errorMessage =
    (errorMessageKey &&
      t.permission.request.errors[
        errorMessageKey as keyof typeof t.permission.request.errors
      ]) ||
    t.permission.request.errorFallback;

  const permissionLabel =
    viewer.role === "admin"
      ? t.permission.labels.admin
      : hasManageAccess
        ? t.permission.labels.edit
        : accessLevel === "view"
          ? t.permission.labels.view
          : t.permission.labels.none;

  const statusLabel = viewer.caregiverAccess
    ? formatRelationshipStatus(viewer.caregiverAccess.status, t)
    : viewer.role === "admin"
      ? t.permission.status.fullAccess
      : t.permission.status.waiting;
  const formatRelative = useRelativeTimeLabel(t.relativeFallback);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t.permission.title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant={hasManageAccess ? "default" : "secondary"}>
            {permissionLabel}
          </Badge>
          <span className="text-muted-foreground">{statusLabel}</span>
        </div>
        {viewer.caregiverAccess?.acceptedAt ? (
          <p className="text-muted-foreground text-xs">
            {t.caregivers.acceptedAtTemplate.replace(
              "{relative}",
              formatRelative(viewer.caregiverAccess.acceptedAt),
            )}
          </p>
        ) : null}
        {viewer.canRequestElevation ? (
          <>
            <Separator />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-sm">
                  {t.permission.request.title}
                </p>
                <p className="text-muted-foreground text-xs">
                  {t.permission.request.description}
                </p>
              </div>
              <requestFetcher.Form method="post">
                <input
                  type="hidden"
                  name="_intent"
                  value="request-manage-access"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={isRequesting || requestSucceeded}
                >
                  {requestSucceeded
                    ? t.permission.request.buttons.sent
                    : isRequesting
                      ? t.permission.request.buttons.requesting
                      : t.permission.request.buttons.default}
                </Button>
              </requestFetcher.Form>
            </div>
            <div aria-live="polite">
              {requestFetcher.data?.error ? (
                <p className="text-destructive text-xs">{errorMessage}</p>
              ) : requestSucceeded ? (
                <p className="text-muted-foreground text-xs">
                  {t.permission.request.success}
                </p>
              ) : null}
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}

function CaregiverList({
  caregivers,
  t,
}: {
  caregivers: SupportPatientAccessSummary["caregivers"];
  t: AccessTranslations;
}) {
  const formatRelative = useRelativeTimeLabel(t.relativeFallback);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t.caregivers.title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {caregivers.length === 0 ? (
          <p className="text-muted-foreground">{t.caregivers.empty}</p>
        ) : (
          caregivers.map((caregiver) => (
            <div
              key={caregiver.id}
              className="rounded-lg border border-border/70 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {caregiver.name ?? t.caregivers.pendingName}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {caregiver.email ?? t.caregivers.pendingEmail}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      caregiver.accessLevel === "edit" ? "default" : "secondary"
                    }
                  >
                    {formatAccessLevel(caregiver.accessLevel, t)}
                  </Badge>
                  <Badge variant="outline">
                    {formatRelationshipStatus(caregiver.status, t)}
                  </Badge>
                </div>
              </div>
              <div className="mt-2 text-muted-foreground text-xs">
                {caregiver.acceptedAt
                  ? t.caregivers.acceptedAtTemplate.replace(
                      "{relative}",
                      formatRelative(caregiver.acceptedAt),
                    )
                  : t.caregivers.invitedAtTemplate.replace(
                      "{relative}",
                      formatRelative(caregiver.invitedAt),
                    )}
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function AuditTimeline({
  entries,
  filter,
  onFilterChange,
  resourceTypes,
  timeframe,
  onTimeframeChange,
  t,
  common,
}: {
  entries: SupportPatientAccessSummary["auditEntries"];
  filter: string;
  onFilterChange: (filter: string) => void;
  resourceTypes: string[];
  timeframe: string;
  onTimeframeChange: (value: string) => void;
  t: AccessTranslations;
  common: TranslationDictionary["common"];
}) {
  const now = Date.now();
  const formatRelative = useRelativeTimeLabel(t.relativeFallback);
  const timeframeThreshold =
    timeframe === "all"
      ? null
      : timeframe === "24h"
        ? now - 24 * 60 * 60 * 1000
        : timeframe === "7d"
          ? now - 7 * 24 * 60 * 60 * 1000
          : timeframe === "30d"
            ? now - 30 * 24 * 60 * 60 * 1000
            : null;

  const filteredEntries = entries.filter((entry) => {
    const matchesType = filter === "all" ? true : entry.resourceType === filter;
    if (!matchesType) return false;
    if (!timeframeThreshold) return true;
    const createdAt = entry.createdAt
      ? Date.parse(entry.createdAt)
      : Number.NaN;
    if (Number.isNaN(createdAt)) return false;
    return createdAt >= timeframeThreshold;
  });

  const timeframeOptions = [
    { value: "all", label: t.audit.timeframes.all },
    { value: "24h", label: t.audit.timeframes["24h"] },
    { value: "7d", label: t.audit.timeframes["7d"] },
    { value: "30d", label: t.audit.timeframes["30d"] },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-lg">{t.audit.title}</CardTitle>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">
              {t.audit.timeframeLabel}
            </span>
            <Select value={timeframe} onValueChange={onTimeframeChange}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder={t.audit.timeframePlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {timeframeOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {resourceTypes.length > 1 ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">
                {t.audit.filterLabel}
              </span>
              <Select value={filter} onValueChange={onFilterChange}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder={t.audit.filterPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t.audit.filters.all}</SelectItem>
                  {resourceTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {formatResourceType(type, t, common)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {filteredEntries.length === 0 ? (
          <p className="text-muted-foreground">
            {entries.length === 0 ? t.audit.empty.none : t.audit.empty.filtered}
          </p>
        ) : (
          filteredEntries.map((entry) => (
            <div
              key={entry.id}
              className="border-muted-foreground/40 border-l-2 pl-4"
            >
              <p className="font-medium">
                {formatActionLabel(entry.action, t, common)} ·{" "}
                {formatResourceType(entry.resourceType, t, common)}
              </p>
              <p className="text-muted-foreground text-xs">
                {entry.actorName ?? t.audit.actorFallback} •{" "}
                {formatRelative(entry.createdAt)}
              </p>
              {entry.resourceId ? (
                <p className="text-muted-foreground text-xs">
                  {t.audit.resourceIdLabel.replace(
                    "{id}",
                    entry.resourceId ?? "",
                  )}
                </p>
              ) : null}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function useRelativeTimeLabel(fallback: string) {
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  return useCallback(
    (value: string | null | undefined) => {
      if (!value) {
        return fallback;
      }

      const formatted = formatRelativeTime(value);
      return formatted === value ? fallback : formatted;
    },
    [fallback, formatRelativeTime],
  );
}

function formatAccessLevel(level: CaregiverAccessLevel, t: AccessTranslations) {
  return level === "edit" ? t.permission.labels.edit : t.permission.labels.view;
}

function formatRelationshipStatus(
  status: CaregiverRelationshipStatus,
  t: AccessTranslations,
) {
  return (
    t.relationshipStatus[status as keyof typeof t.relationshipStatus] ?? status
  );
}

function formatReadable(value: string) {
  return value
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

function formatActionLabel(
  action: string,
  t: AccessTranslations,
  common: TranslationDictionary["common"],
) {
  const actionMap = t.audit.actions as Record<string, string | undefined>;
  // Try to find in common status first if it's a status-like action
  if (common.status[action as keyof typeof common.status]) {
    return common.status[action as keyof typeof common.status];
  }
  return actionMap?.[action] ?? formatReadable(action);
}

function formatResourceType(
  resourceType: string,
  t: AccessTranslations,
  common: TranslationDictionary["common"],
) {
  const resourceMap = t.audit.resourceTypes as Record<
    string,
    string | undefined
  >;
  // Special case for caregiver_access
  if (resourceType === "caregiver_access") {
    return common.roles.caregiver_support;
  }
  return resourceMap?.[resourceType] ?? formatReadable(resourceType);
}
