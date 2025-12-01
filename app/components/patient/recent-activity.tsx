import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { useState } from "react";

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
import type { PatientAuditEntry } from "~/lib/services/patient-audit.server";

type RecentActivityProps = {
  entries: PatientAuditEntry[];
  resourceTypes: string[];
  title?: string;
  emptyMessage?: string;
  initialLimit?: number;
};

export function RecentActivity({
  entries,
  resourceTypes,
  title = "Recent activity",
  emptyMessage = "No recent activity from your support team.",
  initialLimit,
}: RecentActivityProps) {
  const [timeframe, setTimeframe] = useState("all");
  const [resourceTypeFilter, setResourceTypeFilter] = useState("all");
  const [isExpanded, setIsExpanded] = useState(false);

  // Filter entries
  const filteredEntries = entries.filter((entry) => {
    // Filter by timeframe
    if (timeframe !== "all") {
      const now = Date.now();
      const entryTime = new Date(entry.createdAt).getTime();
      const threshold =
        timeframe === "24h"
          ? now - 24 * 60 * 60 * 1000
          : timeframe === "7d"
            ? now - 7 * 24 * 60 * 60 * 1000
            : timeframe === "30d"
              ? now - 30 * 24 * 60 * 60 * 1000
              : 0;

      if (entryTime < threshold) return false;
    }

    // Filter by resource type
    if (resourceTypeFilter !== "all") {
      if (entry.resourceType !== resourceTypeFilter) return false;
    }

    return true;
  });

  const timeframeOptions = [
    { value: "all", label: "All time" },
    { value: "24h", label: "Last 24 hours" },
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: "Last 30 days" },
  ];

  const hasLimit =
    typeof initialLimit === "number" && Number.isFinite(initialLimit);
  const visibleEntries =
    isExpanded || !hasLimit
      ? filteredEntries
      : filteredEntries.slice(0, initialLimit);
  const canToggle = hasLimit && filteredEntries.length > initialLimit;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-lg">{title}</CardTitle>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Timeframe</span>
            <Select value={timeframe} onValueChange={setTimeframe}>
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
              <Select
                value={resourceTypeFilter}
                onValueChange={setResourceTypeFilter}
              >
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
              ? emptyMessage
              : "No activity matches your filter."}
          </p>
        ) : (
          visibleEntries.map((entry) => (
            <div
              key={entry.id}
              className="border-muted-foreground/40 border-l-2 pl-4"
            >
              <p className="font-medium">{entry.description}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground text-xs">
                <span>{entry.actorName ?? "System"}</span>
                <span>•</span>
                <span>{formatRelative(entry.createdAt)}</span>
                {entry.actorRole ? (
                  <>
                    <span>•</span>
                    <Badge variant="outline" className="text-xs">
                      {formatRole(entry.actorRole)}
                    </Badge>
                  </>
                ) : null}
              </div>
            </div>
          ))
        )}
        {canToggle ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="px-0 text-primary"
            onClick={() => setIsExpanded((prev) => !prev)}
          >
            {isExpanded ? "Show less" : "Show more"}
          </Button>
        ) : null}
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

function formatResourceType(resourceType: string) {
  return resourceType
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

function formatRole(role: string) {
  if (role === "admin") return "Admin";
  if (role === "patient") return "Patient";
  if (role.startsWith("caregiver")) {
    return "Support Team";
  }
  return role;
}
