import { useMemo, useState } from "react";
import {
  CalendarIcon,
  FileTextIcon,
  ActivityIcon,
  AlertCircleIcon,
  CheckCircleIcon,
  ClockIcon,
  FilterIcon,
  DownloadIcon,
  FlaskConicalIcon,
  ScanIcon,
  StethoscopeIcon,
  UsersIcon,
  SyringeIcon,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { cn } from "~/lib/utils";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getIntlLocaleTag } from "~/lib/i18n/intl";

function parseEventDate(value: string) {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const date = new Date(year, month, day);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : new Date(timestamp);
}

function formatLocalDateYYYYMMDD(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatEventDateForCsv(value: string) {
  if (/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) {
    return value;
  }
  const date = parseEventDate(value);
  return date ? formatLocalDateYYYYMMDD(date) : value;
}

function differenceInCalendarDays(left: Date, right: Date) {
  const leftDay = Date.UTC(left.getFullYear(), left.getMonth(), left.getDate());
  const rightDay = Date.UTC(
    right.getFullYear(),
    right.getMonth(),
    right.getDate(),
  );
  return Math.round((leftDay - rightDay) / 86_400_000);
}

export interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  description?: string;
  type:
    | "milestone"
    | "document"
    | "biomarker"
    | "appointment"
    | "treatment"
    | "alert"
    | "medication"
    | "diagnosis"
    | "test"
    | "scan"
    | "consultation"
    | "surgery";
  status?: "completed" | "pending" | "cancelled" | "upcoming";
  metadata?: {
    value?: string | number;
    unit?: string;
    trend?: "up" | "down" | "stable";
    documentId?: string;
    appointmentId?: string;
    severity?: "low" | "medium" | "high";
  };
}

type EventIcon = typeof CalendarIcon;

type EventStyle = {
  icon: EventIcon;
  badgeClass: string;
  iconClass: string;
};

const FALLBACK_EVENT_STYLE: EventStyle = {
  icon: FileTextIcon,
  badgeClass: "bg-muted text-muted-foreground border-border",
  iconClass: "text-muted-foreground",
};

const EVENT_STYLE_MAP = {
  milestone: {
    icon: CalendarIcon,
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
    iconClass: "text-blue-600",
  },
  document: {
    icon: FileTextIcon,
    badgeClass: "bg-green-100 text-green-800 border-green-200",
    iconClass: "text-green-600",
  },
  biomarker: {
    icon: ActivityIcon,
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
    iconClass: "text-purple-600",
  },
  appointment: {
    icon: ClockIcon,
    badgeClass: "bg-yellow-100 text-yellow-800 border-yellow-200",
    iconClass: "text-yellow-600",
  },
  treatment: {
    icon: CheckCircleIcon,
    badgeClass: "bg-teal-100 text-teal-800 border-teal-200",
    iconClass: "text-teal-600",
  },
  alert: {
    icon: AlertCircleIcon,
    badgeClass: "bg-red-100 text-red-800 border-red-200",
    iconClass: "text-red-600",
  },
  medication: {
    icon: FileTextIcon,
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    iconClass: "text-indigo-600",
  },
  diagnosis: {
    icon: StethoscopeIcon,
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    iconClass: "text-rose-600",
  },
  test: {
    icon: FlaskConicalIcon,
    badgeClass: "bg-orange-100 text-orange-800 border-orange-200",
    iconClass: "text-orange-600",
  },
  scan: {
    icon: ScanIcon,
    badgeClass: "bg-cyan-100 text-cyan-800 border-cyan-200",
    iconClass: "text-cyan-600",
  },
  consultation: {
    icon: UsersIcon,
    badgeClass: "bg-pink-100 text-pink-800 border-pink-200",
    iconClass: "text-pink-600",
  },
  surgery: {
    icon: SyringeIcon,
    badgeClass: "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200",
    iconClass: "text-fuchsia-600",
  },
} satisfies Record<TimelineEvent["type"], EventStyle>;

function getEventStyle(type: TimelineEvent["type"]): EventStyle {
  return EVENT_STYLE_MAP[type] ?? FALLBACK_EVENT_STYLE;
}

interface TimelineVisualizationProps {
  events: TimelineEvent[];
  className?: string;
  onEventClick?: (event: TimelineEvent) => void;
  initialFilter?: string[];
  showFilters?: boolean;
  exportable?: boolean;
}

export function TimelineVisualization({
  events,
  className,
  onEventClick,
  initialFilter = [],
  showFilters = true,
  exportable = true,
}: TimelineVisualizationProps) {
  const [selectedTypes, setSelectedTypes] = useState<string[]>(initialFilter);
  const [dateRange, setDateRange] = useState<"all" | "3m" | "6m" | "1y">("all");
  const tTimeline = useTranslations().dashboard.timeline;
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);

  const dateShortFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return new Intl.DateTimeFormat("en", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }
  }, [localeTag]);

  // Filter events based on selected types and date range
  const filteredEvents = useMemo(() => {
    let filtered = events;

    // Filter by type
    if (selectedTypes.length > 0) {
      filtered = filtered.filter(event => selectedTypes.includes(event.type));
    }

    // Filter by date range
    if (dateRange !== "all") {
      const now = new Date();
      const startDate = new Date();

      switch (dateRange) {
        case "3m":
          startDate.setMonth(now.getMonth() - 3);
          break;
        case "6m":
          startDate.setMonth(now.getMonth() - 6);
          break;
        case "1y":
          startDate.setFullYear(now.getFullYear() - 1);
          break;
      }

      const startTimestamp = startDate.getTime();
      const endTimestamp = now.getTime();

      filtered = filtered.filter((event) => {
        const eventDate = parseEventDate(event.date);
        if (!eventDate) {
          return false;
        }
        const timestamp = eventDate.getTime();
        return timestamp >= startTimestamp && timestamp <= endTimestamp;
      });
    }

    // Sort by date (newest first) without mutating props
    return [...filtered].sort((a, b) => {
      const left = parseEventDate(a.date)?.getTime() ?? 0;
      const right = parseEventDate(b.date)?.getTime() ?? 0;
      return right - left;
    });
  }, [events, selectedTypes, dateRange]);

  // Get available event types from data
  const availableTypes = useMemo(() => {
    const types = new Set(events.map(event => event.type));
    return Array.from(types);
  }, [events]);

  // Export timeline data
  const exportTimeline = () => {
    const headers = [
      tTimeline.csv.headers.date,
      tTimeline.csv.headers.type,
      tTimeline.csv.headers.title,
      tTimeline.csv.headers.description,
      tTimeline.csv.headers.status,
    ];
    const csvContent = [
      headers,
      ...filteredEvents.map((event) => [
        formatEventDateForCsv(event.date),
        event.type,
        event.title,
        event.description || "",
        event.status || "",
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `patient-timeline-${formatLocalDateYYYYMMDD(new Date())}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{tTimeline.pageTitle}</CardTitle>
          <div className="flex items-center gap-2">
            {showFilters && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <FilterIcon className="h-4 w-4" aria-hidden />
                    {tTimeline.filters.label}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {availableTypes.map((type) => (
                    <DropdownMenuItem
                      key={type}
                      onClick={() => {
                        setSelectedTypes((prev) =>
                          prev.includes(type)
                            ? prev.filter((t) => t !== type)
                            : [...prev, type],
                        );
                      }}
                      className="gap-2"
                    >
                      <div
                        className={cn(
                          "h-4 w-4 rounded",
                          selectedTypes.includes(type)
                            ? "bg-primary"
                            : "bg-muted",
                        )}
                      />
                      {tTimeline.eventTypes[
                        type as keyof typeof tTimeline.eventTypes
                      ] ?? type.charAt(0).toUpperCase() + type.slice(1)}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  {dateRange === "all"
                    ? tTimeline.dateRange.all
                    : dateRange === "3m"
                      ? tTimeline.dateRange.last3m
                      : dateRange === "6m"
                        ? tTimeline.dateRange.last6m
                        : tTimeline.dateRange.last1y}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setDateRange("all")}>
                  {tTimeline.dateRange.all}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDateRange("3m")}>
                  {tTimeline.dateRange.last3m}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDateRange("6m")}>
                  {tTimeline.dateRange.last6m}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDateRange("1y")}>
                  {tTimeline.dateRange.last1y}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {exportable && (
              <Button
                variant="outline"
                size="sm"
                onClick={exportTimeline}
                className="gap-2"
              >
                <DownloadIcon className="h-4 w-4" aria-hidden />
                {tTimeline.actions.exportCsv}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {filteredEvents.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">
            <CalendarIcon className="mx-auto mb-4 h-12 w-12 opacity-50" />
            <p>{tTimeline.empty}</p>
          </div>
        ) : (
          <div className="relative">
            <div
              aria-hidden
              className="absolute bottom-0 left-6 top-0 w-0.5 bg-border"
            />

            <div key={language} className="space-y-6">
              {filteredEvents.map((event) => {
                const eventConfig = getEventStyle(event.type);
                const Icon = eventConfig.icon;
                const eventDate = parseEventDate(event.date);
                const daysAgo = eventDate
                  ? differenceInCalendarDays(new Date(), eventDate)
                  : null;
                const dateLabel = eventDate
                  ? dateShortFormatter.format(eventDate)
                  : event.date;

                return (
                  <div
                    key={event.id}
                    className="group relative flex items-start gap-4"
                  >
                    <div
                      className={cn(
                        "relative z-10 flex h-12 w-12 items-center justify-center rounded-full border-2 bg-background transition-transform duration-200 ease-out group-hover:scale-110",
                        eventConfig.badgeClass,
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden />
                    </div>

                    <div className="flex-1 min-w-0 pb-6">
                      <button
                        type="button"
                        className={cn(
                          "flex w-full items-start justify-between rounded-lg border p-4 text-left transition",
                          "focus:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                          "hover:-translate-y-1 hover:bg-muted/50 hover:shadow-md active:scale-[0.99]",
                          event.status === "cancelled" && "opacity-60",
                          event.status === "upcoming" && "border-dashed",
                        )}
                        onClick={() => onEventClick?.(event)}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex items-center gap-2">
                            <h3 className="truncate font-semibold">
                              {event.title}
                            </h3>
                            {event.status && (
                              <Badge
                                variant={
                                  event.status === "completed"
                                    ? "default"
                                    : "secondary"
                                }
                              >
                                {tTimeline.status[event.status] ?? event.status}
                              </Badge>
                            )}
                          </div>

                          {event.description && (
                            <p className="mb-2 line-clamp-2 text-muted-foreground text-sm">
                              {event.description}
                            </p>
                          )}

                          <div className="flex items-center gap-4 text-muted-foreground text-xs">
                            <span className="flex items-center gap-1">
                              <CalendarIcon className="h-3 w-3" aria-hidden />
                              {dateLabel}
                            </span>
                            {typeof daysAgo === "number" ? (
                              <span>
                                {daysAgo === 0
                                  ? tTimeline.dateAgo.today
                                  : tTimeline.dateAgo.daysAgoTemplate.replace(
                                      "{count}",
                                      String(daysAgo),
                                    )}
                              </span>
                            ) : null}

                            {event.metadata?.value && (
                              <span className="flex items-center gap-1">
                                <ActivityIcon className="h-3 w-3" aria-hidden />
                                {event.metadata.value} {event.metadata.unit}
                                {event.metadata.trend && (
                                  <span
                                    className={cn(
                                      "ml-1",
                                      event.metadata.trend === "up" &&
                                        "text-green-600",
                                      event.metadata.trend === "down" &&
                                        "text-red-600",
                                    )}
                                  >
                                    {event.metadata.trend === "up"
                                      ? "↑"
                                      : event.metadata.trend === "down"
                                        ? "↓"
                                        : "→"}
                                  </span>
                                )}
                              </span>
                            )}

                            {event.metadata?.severity && (
                              <Badge
                                variant={
                                  event.metadata.severity === "high"
                                    ? "destructive"
                                    : "secondary"
                                }
                                className="text-xs"
                              >
                                {tTimeline.severity[
                                  event.metadata
                                    .severity as keyof typeof tTimeline.severity
                                ] ?? event.metadata.severity}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Compact timeline version for dashboards
interface CompactTimelineProps {
  events: TimelineEvent[];
  maxItems?: number;
  className?: string;
}

export function CompactTimeline({
  events,
  maxItems = 5,
  className,
}: CompactTimelineProps) {
  const tTimeline = useTranslations().dashboard.timeline;
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);

  const dateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
  }, [localeTag]);

  const sortedEvents = [...events]
    .sort((a, b) => {
      const left = parseEventDate(a.date)?.getTime() ?? 0;
      const right = parseEventDate(b.date)?.getTime() ?? 0;
      return right - left;
    })
    .slice(0, maxItems);

  return (
    <div className={cn("space-y-3", className)}>
      {sortedEvents.map((event) => {
        const eventConfig = getEventStyle(event.type);
        const Icon = eventConfig.icon;
        const eventDate = parseEventDate(event.date);
        const formattedDate = eventDate
          ? dateFormatter.format(eventDate)
          : event.date;

        return (
          <div key={event.id} className="flex items-start gap-3">
            <Icon
              className={cn(
                "mt-0.5 h-4 w-4 flex-shrink-0",
                eventConfig.iconClass,
              )}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-sm">{event.title}</p>
              <p className="text-muted-foreground text-xs">{formattedDate}</p>
            </div>
          </div>
        );
      })}

      {events.length > maxItems && (
        <p className="pt-2 text-center text-muted-foreground text-xs">
          {tTimeline.moreEventsTemplate.replace(
            "{count}",
            String(events.length - maxItems),
          )}
        </p>
      )}
    </div>
  );
}
