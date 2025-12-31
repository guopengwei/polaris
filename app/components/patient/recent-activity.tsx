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
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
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
  title,
  emptyMessage,
  initialLimit,
}: RecentActivityProps) {
  const translations = useTranslations();
  const t = translations.dashboard.access.audit;
  const accessT = translations.dashboard.access;
  const formatRelativeTime = useRelativeTimeFormatter();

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
    { value: "all", label: t.timeframes.all },
    { value: "24h", label: t.timeframes["24h"] },
    { value: "7d", label: t.timeframes["7d"] },
    { value: "30d", label: t.timeframes["30d"] },
  ];

  const hasLimit =
    typeof initialLimit === "number" && Number.isFinite(initialLimit);
  const visibleEntries =
    isExpanded || !hasLimit
      ? filteredEntries
      : filteredEntries.slice(0, initialLimit);
  const canToggle = hasLimit && filteredEntries.length > initialLimit;

  const formatEntryTime = (value: string | null | undefined) => {
    if (!value) {
      return accessT.relativeFallback;
    }
    const timestamp = Date.parse(value);
    if (Number.isNaN(timestamp)) {
      return accessT.relativeFallback;
    }
    return formatRelativeTime(value);
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-lg">{title ?? t.title}</CardTitle>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">{t.timeframeLabel}</span>
            <Select value={timeframe} onValueChange={setTimeframe}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder={t.timeframePlaceholder} />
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
              <span className="text-muted-foreground">{t.filterLabel}</span>
              <Select
                value={resourceTypeFilter}
                onValueChange={setResourceTypeFilter}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder={t.filterPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t.filters.all}</SelectItem>
                  {resourceTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {formatResourceType(type, t.resourceTypes)}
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
              ? (emptyMessage ?? t.empty.none)
              : t.empty.filtered}
          </p>
        ) : (
          visibleEntries.map((entry) => (
            <div
              key={entry.id}
              className="border-muted-foreground/40 border-l-2 pl-4"
            >
              <p className="font-medium">{entry.description}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground text-xs">
                <span>{entry.actorName ?? t.actorFallback}</span>
                <span>•</span>
                <span>{formatEntryTime(entry.createdAt)}</span>
                {entry.actorRole ? (
                  <>
                    <span>•</span>
                    <Badge variant="outline" className="text-xs">
                      {formatRole(entry.actorRole, t.roles)}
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
            {isExpanded ? t.actions.showLess : t.actions.showMore}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

function formatResourceType(
  resourceType: string,
  translations?: Record<string, string>,
) {
  const resolved = translations?.[resourceType];
  if (resolved) {
    return resolved;
  }
  return resourceType
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

function formatRole(
  role: string,
  translations: {
    admin: string;
    patient: string;
    supportTeam: string;
    unknown: string;
  },
) {
  if (role === "admin") return translations.admin;
  if (role === "patient") return translations.patient;
  if (role.startsWith("caregiver")) {
    return translations.supportTeam;
  }
  return translations.unknown;
}
