import { format, parseISO } from "date-fns";
import {
  ActivityIcon,
  ArrowUpRightIcon,
  CalendarIcon,
  CalendarRangeIcon,
  ClockIcon,
  DownloadIcon,
  FilterIcon,
  PrinterIcon,
} from "lucide-react";
import { Suspense, useId, useMemo, useState } from "react";
import { Await, data, href, Link, redirect } from "react-router";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";

function useTimelineTranslations() {
  const translations = useTranslations().dashboard.timeline;
  if (!translations) {
    throw new Error("Missing dashboard.timeline translations");
  }
  return translations;
}

import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Label } from "~/components/ui/label";
import { PullToRefresh } from "~/components/ui/pull-to-refresh";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Skeleton } from "~/components/ui/skeleton";
import {
  type TimelineEvent,
  TimelineVisualization,
} from "~/components/ui/timeline-visualization";
import { isPatientRole } from "~/lib/constants/roles";
import {
  getPatientTimeline,
  type PatientTimelineEvent,
} from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/timeline";

export const meta: Route.MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).dashboard.timeline.pageTitle },
];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.timeline.breadcrumb"),
    to: href("/dashboard/timeline"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  return data({
    timelinePromise: getPatientTimeline(user.id, { limit: 120 }),
  });
}

export default function TimelineRoute({
  loaderData: { timelinePromise },
}: Route.ComponentProps) {
  const t = useTranslations().dashboard.timeline;
  if (!t) throw new Error("Timeline translations not found");
  return (
    <PullToRefresh>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <CalendarIcon className="size-5" /> {t.pageTitle}
          </CardTitle>
          <CardDescription>{t.pageDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<TimelineSkeleton />}>
            <Await resolve={timelinePromise}>
              {(events: PatientTimelineEvent[]) => (
                <TimelineView events={events} />
              )}
            </Await>
          </Suspense>
        </CardContent>
      </Card>
    </PullToRefresh>
  );
}

const TIMELINE_VIEW_TYPES = [
  "milestone",
  "document",
  "biomarker",
  "appointment",
  "treatment",
  "alert",
  "medication",
  "diagnosis",
  "test",
  "scan",
  "consultation",
  "surgery",
] as const;

const TIMELINE_VIEW_TYPE_SET = new Set<string>(TIMELINE_VIEW_TYPES);

function resolveTimelineEventType(
  value?: string | null,
): TimelineEvent["type"] {
  const normalized = value?.toLowerCase();
  if (normalized && TIMELINE_VIEW_TYPE_SET.has(normalized)) {
    return normalized as TimelineEvent["type"];
  }
  return "document";
}

// Helper function to convert PatientTimelineEvent to TimelineEvent format
function convertToTimelineEvent(event: PatientTimelineEvent): TimelineEvent {
  return {
    id: event.id,
    date: event.eventDate,
    title: event.title,
    description: event.description,
    type: resolveTimelineEventType(event.eventType),
    status: "completed", // Default status for existing events
    metadata: {
      documentId: event.documentId || undefined,
    },
  };
}

function TimelineView({ events }: { events: PatientTimelineEvent[] }) {
  const t = useTimelineTranslations();
  const filterSelectId = useId();
  const [eventType, setEventType] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"classic" | "enhanced">("classic");

  const eventTypes = useMemo(() => {
    const set = new Set(events.map((event) => event.eventType));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (eventType === "all") return events;
    return events.filter((event) => event.eventType === eventType);
  }, [eventType, events]);

  const groupedEvents = useMemo(
    () => groupTimelineEvents(filteredEvents, t.group.unscheduled),
    [filteredEvents, t.group.unscheduled],
  );

  const exportCsv = () => {
    if (typeof window === "undefined") return;
    const csv = buildTimelineCsv(
      filteredEvents,
      t.csv.headers,
      t.eventTypes ?? {},
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `polaris-timeline-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    if (typeof window === "undefined") return;
    window.print();
  };

  // Convert events for enhanced view
  const enhancedEvents = useMemo(
    () => filteredEvents.map(convertToTimelineEvent),
    [filteredEvents],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <Label htmlFor={filterSelectId} className="sr-only">
            {t.filters.label}
          </Label>
          <Select value={eventType} onValueChange={setEventType}>
            <SelectTrigger
              id={filterSelectId}
              className="w-full max-w-60 sm:w-60"
            >
              <SelectValue placeholder={t.filters.placeholder} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                <span className="flex items-center gap-2">
                  <FilterIcon className="size-4" aria-hidden />
                  {t.filters.allEvents}
                </span>
              </SelectItem>
              {eventTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {formatEventType(type)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant={viewMode === "enhanced" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("enhanced")}
            className="min-h-9 gap-2"
          >
            <ActivityIcon className="size-4" aria-hidden />
            <span className="hidden sm:inline">{t.views.enhanced}</span>
            <span className="sm:hidden">{t.views.enhanced}</span>
          </Button>
          <Button
            variant={viewMode === "classic" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("classic")}
            className="min-h-9"
          >
            <span className="hidden sm:inline">{t.views.classic}</span>
            <span className="sm:hidden">{t.views.classic}</span>
          </Button>
          <p className="text-muted-foreground text-sm">
            {t.showingCount
              .replace("{filtered}", String(filteredEvents.length))
              .replace("{total}", String(events.length))}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="min-h-9 gap-2"
          >
            <PrinterIcon className="size-4" aria-hidden />
            <span className="hidden sm:inline">{t.actions.print}</span>
            <span className="sm:hidden">{t.actions.print}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={exportCsv}
            className="min-h-9 gap-2"
          >
            <DownloadIcon className="size-4" aria-hidden />
            <span className="hidden sm:inline">{t.actions.exportCsv}</span>
            <span className="sm:hidden">{t.actions.exportCsv}</span>
          </Button>
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <p className="rounded-lg border border-border/60 border-dashed bg-muted/20 p-6 text-muted-foreground text-sm">
          {t.empty}
        </p>
      ) : viewMode === "enhanced" ? (
        <TimelineVisualization
          events={enhancedEvents}
          onEventClick={(event) => {
            console.log("Enhanced timeline event clicked:", event);
            // Handle enhanced event clicks
          }}
          initialFilter={eventType === "all" ? [] : [eventType]}
          showFilters={false} // Using our custom filter
          exportable={false} // Using our custom export
        />
      ) : (
        <TimelineGroupedList groups={groupedEvents} />
      )}
    </div>
  );
}

type TimelineGroup = {
  label: string;
  events: PatientTimelineEvent[];
};

function TimelineGroupedList({ groups }: { groups: TimelineGroup[] }) {
  return (
    <div className="space-y-8">
      {groups.map((group) => (
        <section key={group.label} className="space-y-4">
          <h3 className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wide">
            <CalendarRangeIcon className="size-4" aria-hidden />
            {group.label}
          </h3>
          <ol className="relative space-y-4 border-border/60 border-s pl-4 md:space-y-6 md:pl-6">
            {group.events.map((event) => (
              <TimelineEventItem key={event.id} event={event} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function TimelineEventItem({ event }: { event: PatientTimelineEvent }) {
  const t = useTimelineTranslations();
  const eventDate = parseISO(`${event.eventDate}T00:00:00Z`);
  const formattedDate = Number.isNaN(eventDate.getTime())
    ? event.eventDate
    : format(eventDate, "PPP");

  return (
    <li className="group">
      <span className="absolute left-[-0.5rem] mt-1 flex size-3 rounded-full border-2 border-background bg-primary md:left-[-0.6rem]" />
      <div className="rounded-lg border border-border/60 bg-muted/40 p-3 transition group-hover:border-primary/60 md:p-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-sm">{event.title}</p>
            <p className="text-muted-foreground text-xs capitalize">
              {t.eventTypes?.[
                event.eventType as keyof NonNullable<typeof t.eventTypes>
              ] ?? formatEventType(event.eventType)}
            </p>
          </div>
          <time className="flex items-center gap-1 text-muted-foreground text-xs">
            <ClockIcon className="size-3" aria-hidden />
            {formattedDate}
          </time>
        </div>
        <p className="mt-2 text-muted-foreground text-sm leading-relaxed md:mt-3">
          {event.description}
        </p>
        {event.documentId && (
          <p className="mt-3 text-xs">
            <Link
              to={href("/dashboard/documents/:documentId", {
                documentId: event.documentId,
              })}
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              {t.event.sourceLinked}
              <ArrowUpRightIcon className="size-3" aria-hidden />
            </Link>
          </p>
        )}
      </div>
    </li>
  );
}

function groupTimelineEvents(
  events: PatientTimelineEvent[],
  unscheduledLabel: string,
): TimelineGroup[] {
  const buckets = new Map<
    string,
    { events: PatientTimelineEvent[]; sortKey: number }
  >();

  for (const event of events) {
    const parsed = parseISO(`${event.eventDate}T00:00:00Z`);
    const isValid = !Number.isNaN(parsed.getTime());
    const label = isValid ? format(parsed, "MMMM yyyy") : unscheduledLabel;
    const sortKey = isValid ? parsed.getTime() : Number.MIN_SAFE_INTEGER;
    if (!buckets.has(label)) {
      buckets.set(label, { events: [event], sortKey });
    } else {
      const bucket = buckets.get(label);
      if (bucket) {
        bucket.events.push(event);
        if (sortKey > bucket.sortKey) {
          bucket.sortKey = sortKey;
        }
      }
    }
  }

  return Array.from(buckets.entries())
    .sort((a, b) => b[1].sortKey - a[1].sortKey)
    .map(([label, bucket]) => ({ label, events: bucket.events }));
}

function buildTimelineCsv(
  events: PatientTimelineEvent[],
  headers: {
    date: string;
    type: string;
    title: string;
    description: string;
    documentId: string;
  },
  eventTypeLabels?: Record<string, string>,
) {
  const localizedHeader = [
    headers.date,
    headers.type,
    headers.title,
    headers.description,
    headers.documentId,
  ];
  const rows = events.map((event) => {
    const parsed = parseISO(`${event.eventDate}T00:00:00Z`);
    const dateValue = Number.isNaN(parsed.getTime())
      ? event.eventDate
      : format(parsed, "yyyy-MM-dd");
    const typeLabel =
      eventTypeLabels?.[event.eventType ?? ""] ??
      formatEventType(event.eventType);
    return [
      dateValue,
      typeLabel,
      event.title,
      event.description,
      event.documentId ?? "",
    ]
      .map(csvEscape)
      .join(",");
  });
  return [localizedHeader.join(","), ...rows].join("\n");
}

function csvEscape(value: string) {
  const normalized = value ?? "";
  const escaped = normalized.replaceAll('"', '""');
  return `"${escaped}"`;
}

function formatEventType(value: string) {
  return value
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

function TimelineSkeleton() {
  const placeholders = [
    "timeline-1",
    "timeline-2",
    "timeline-3",
    "timeline-4",
    "timeline-5",
    "timeline-6",
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-9 w-60" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-9 w-28" />
        </div>
      </div>
      <div className="space-y-4">
        {placeholders.map((key) => (
          <Skeleton key={key} className="h-20 w-full" />
        ))}
      </div>
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
