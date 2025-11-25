import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { useMemo, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData } from "react-router";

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
import { isCaregiverRole } from "~/lib/constants/roles";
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

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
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
    return data({ error: "Patient ID is required." }, { status: 400 });
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const env = context.cloudflare?.env;
  const formData = await request.formData();
  const intent = formData.get("_intent");

  if (intent === "request-manage-access") {
    if (!isCaregiverRole(user.role)) {
      return data(
        { error: "Only caregivers can request manage access." },
        { status: 403 },
      );
    }
    try {
      await requestSupportAccessElevation({
        patientId,
        caregiverId: user.id,
        env,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to submit request.";
      return data({ error: message }, { status: 400 });
    }
    return data({ status: "success" });
  }

  return data({ error: "Unsupported action." }, { status: 400 });
}

export default function SupportPatientAccessRoute() {
  const summary = useLoaderData<typeof loader>();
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
      <PermissionCard viewer={summary.viewer} />
      <CaregiverList caregivers={summary.caregivers} />
      <AuditTimeline
        entries={summary.auditEntries}
        filter={auditFilter}
        onFilterChange={setAuditFilter}
        resourceTypes={resourceTypes}
        timeframe={auditTimeframe}
        onTimeframeChange={setAuditTimeframe}
      />
    </div>
  );
}

function PermissionCard({
  viewer,
}: {
  viewer: SupportPatientAccessSummary["viewer"];
}) {
  const requestFetcher = useFetcher<{ status?: string; error?: string }>();
  const accessLevel = viewer.caregiverAccess?.accessLevel;
  const hasManageAccess = accessLevel === "edit";
  const isRequesting = requestFetcher.state !== "idle";
  const requestSucceeded = requestFetcher.data?.status === "success";

  const permissionLabel =
    viewer.role === "admin"
      ? "Administrator"
      : hasManageAccess
        ? "Can Manage"
        : accessLevel === "view"
          ? "View Only"
          : "No direct access";

  const statusLabel = viewer.caregiverAccess
    ? formatRelationshipStatus(viewer.caregiverAccess.status)
    : viewer.role === "admin"
      ? "Full access"
      : "Waiting for invitation acceptance";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Your permission level</CardTitle>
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
            Accepted {formatRelative(viewer.caregiverAccess.acceptedAt)}
          </p>
        ) : null}
        {viewer.canRequestElevation ? (
          <>
            <Separator />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-sm">
                  Need to manage documents or tasks?
                </p>
                <p className="text-muted-foreground text-xs">
                  Request elevated access so the patient can approve it.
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
                    ? "Request sent"
                    : isRequesting
                      ? "Requesting..."
                      : "Request manage access"}
                </Button>
              </requestFetcher.Form>
            </div>
            <div aria-live="polite">
              {requestFetcher.data?.error ? (
                <p className="text-destructive text-xs">
                  {requestFetcher.data.error}
                </p>
              ) : requestSucceeded ? (
                <p className="text-muted-foreground text-xs">
                  Request submitted. The patient will be notified to review it.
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
}: {
  caregivers: SupportPatientAccessSummary["caregivers"];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Support team access</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {caregivers.length === 0 ? (
          <p className="text-muted-foreground">
            No support team members are currently connected to this patient.
          </p>
        ) : (
          caregivers.map((caregiver) => (
            <div
              key={caregiver.id}
              className="rounded-lg border border-border/70 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {caregiver.name ?? "Pending caregiver"}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {caregiver.email ?? "Awaiting invite acceptance"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      caregiver.accessLevel === "edit" ? "default" : "secondary"
                    }
                  >
                    {formatAccessLevel(caregiver.accessLevel)}
                  </Badge>
                  <Badge variant="outline">
                    {formatRelationshipStatus(caregiver.status)}
                  </Badge>
                </div>
              </div>
              <div className="mt-2 text-muted-foreground text-xs">
                {caregiver.acceptedAt
                  ? `Accepted ${formatRelative(caregiver.acceptedAt)}`
                  : `Invited ${formatRelative(caregiver.invitedAt)}`}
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
}: {
  entries: SupportPatientAccessSummary["auditEntries"];
  filter: string;
  onFilterChange: (filter: string) => void;
  resourceTypes: string[];
  timeframe: string;
  onTimeframeChange: (value: string) => void;
}) {
  const now = Date.now();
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
    { value: "all", label: "All time" },
    { value: "24h", label: "Last 24 hours" },
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: "Last 30 days" },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-lg">Recent activity</CardTitle>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Timeframe</span>
            <Select value={timeframe} onValueChange={onTimeframeChange}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Timeframe" />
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
              <span className="text-muted-foreground">Filter</span>
              <Select value={filter} onValueChange={onFilterChange}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All activity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All activity</SelectItem>
                  {resourceTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {formatResourceType(type)}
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
            {entries.length === 0
              ? "No workspace activity has been logged yet."
              : "No activity matches your filter."}
          </p>
        ) : (
          filteredEntries.map((entry) => (
            <div
              key={entry.id}
              className="border-muted-foreground/40 border-l-2 pl-4"
            >
              <p className="font-medium">
                {formatActionLabel(entry.action)} · {entry.resourceType}
              </p>
              <p className="text-muted-foreground text-xs">
                {entry.actorName ?? "System"} •{" "}
                {formatRelative(entry.createdAt)}
              </p>
              {entry.resourceId ? (
                <p className="text-muted-foreground text-xs">
                  Resource ID: {entry.resourceId}
                </p>
              ) : null}
            </div>
          ))
        )}
      </CardContent>
    </Card>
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

function formatAccessLevel(level: CaregiverAccessLevel) {
  return level === "edit" ? "Can Manage" : "View Only";
}

function formatRelationshipStatus(status: CaregiverRelationshipStatus) {
  switch (status) {
    case "accepted":
      return "Active";
    case "pending":
      return "Pending";
    case "revoked":
      return "Revoked";
    default:
      return status;
  }
}

function formatActionLabel(action: string) {
  return action
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

function formatResourceType(resourceType: string) {
  return resourceType
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}
