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
import { Await, data, href, Link, redirect, useParams } from "react-router";
import { DateConfidenceBadge } from "~/components/documents/inline-document-date";
import { TimelineTranslationNotice } from "~/components/documents/timeline-translation-notice";
import { DASHBOARD_COMPACT_FILTER_CLASS_NAME } from "~/components/layout/dashboard-shell";
import { PageHeader } from "~/components/layout/page-header";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Label } from "~/components/ui/label";
import { Markdown } from "~/components/ui/markdown";
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";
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
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { formatTranslation } from "~/lib/i18n/format";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { getClinicalChronologyPriority } from "~/lib/services/patient-dashboard/chronology";
import {
  formatPatientDateDisplayText,
  getPatientDateGroupLabel,
  isLowConfidenceUploadDate,
} from "~/lib/services/patient-dashboard/types";
import {
  getPatientTimeline,
  type PatientTimelineEvent,
} from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/timeline";

function useTimelineTranslations() {
  const translations = useTranslations().dashboard.timeline;
  if (!translations) {
    throw new Error("Missing dashboard.timeline translations");
  }
  return translations;
}

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.dashboard?.timeline?.pageTitle);

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.timeline.breadcrumb"),
    to: href("/dashboard/timeline"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const language = await resolveEffectiveAiLanguage({ request, user });
  return data({
    timelinePromise: getPatientTimeline(user.id, { limit: 120, language }),
  });
}

export default function TimelineRoute({
  loaderData: { timelinePromise },
}: Route.ComponentProps) {
  const t = useTranslations().dashboard.timeline;
  if (!t) throw new Error("Timeline translations not found");
  return (
    <PullToRefresh>
      <div className="space-y-6">
        <MobilePageSummary
          summary={t.mobileSummary.text}
          nextStepLabel={t.mobileSummary.nextStep}
          nextStepOnClick={() => {
            window.scrollTo({ top: 400, behavior: "smooth" });
          }}
        />
        <PageHeader
          size="lg"
          title={
            <span className="inline-flex items-center gap-2">
              <CalendarIcon className="size-5" aria-hidden />
              {t.pageTitle}
            </span>
          }
          description={t.pageDescription}
        />
        <Card>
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
      </div>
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

type LowConfidenceDateCopy = {
  dateUnknown: string;
  uploadedDateDetailTemplate: string;
};

function getLocalizedLowConfidenceDateOptions(
  storedDate: string,
  copy: LowConfidenceDateCopy,
) {
  return {
    unknownLabel: copy.dateUnknown,
    unknownDetail: formatTranslation(copy.uploadedDateDetailTemplate, {
      date: storedDate,
    }),
  };
}

// Helper function to convert PatientTimelineEvent to TimelineEvent format
function convertToTimelineEvent(
  event: PatientTimelineEvent,
  dateCopy: LowConfidenceDateCopy,
): TimelineEvent {
  return {
    id: event.id,
    date: event.eventDate,
    dateDisplayText: isLowConfidenceUploadDate(event)
      ? formatPatientDateDisplayText(event, {
          storedDate: event.eventDate,
          formattedDate: event.eventDate,
          ...getLocalizedLowConfidenceDateOptions(event.eventDate, dateCopy),
        })
      : undefined,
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
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);
  const { proxyPatientId } = useParams();
  const filterSelectId = useId();
  const [eventType, setEventType] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"classic" | "enhanced">("classic");
  const documentsBasePath = proxyPatientId
    ? `/dashboard/managed-patients/${proxyPatientId}/documents`
    : "/dashboard/documents";

  const eventDateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, { dateStyle: "medium" });
    } catch {
      return new Intl.DateTimeFormat(getIntlLocaleTag(undefined), {
        dateStyle: "medium",
      });
    }
  }, [localeTag]);

  const monthYearFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, {
        month: "long",
        year: "numeric",
      });
    } catch {
      return new Intl.DateTimeFormat(getIntlLocaleTag(undefined), {
        month: "long",
        year: "numeric",
      });
    }
  }, [localeTag]);

  const formatEventDate = useMemo(() => {
    return (value: string) => {
      const parsed = parseTimelineDate(value);
      return parsed ? eventDateFormatter.format(parsed) : value;
    };
  }, [eventDateFormatter]);

  const eventTypes = useMemo(() => {
    const set = new Set(events.map((event) => event.eventType));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (eventType === "all") return events;
    return events.filter((event) => event.eventType === eventType);
  }, [eventType, events]);

  const groupedEvents = useMemo(
    () =>
      groupTimelineEvents(
        filteredEvents,
        t.group.unscheduled,
        monthYearFormatter,
        t.dateUnknown,
      ),
    [filteredEvents, t.group.unscheduled, monthYearFormatter, t.dateUnknown],
  );

  const exportCsv = () => {
    if (typeof window === "undefined") return;
    const csv = buildTimelineCsv(
      filteredEvents,
      t.csv.headers,
      t.eventTypes ?? {},
      t,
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
    () => filteredEvents.map((event) => convertToTimelineEvent(event, t)),
    [filteredEvents, t],
  );

  return (
    <div className="space-y-6">
      <TimelineTranslationNotice
        translated={events.some((event) => event.automatedTranslation)}
      />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <Label htmlFor={filterSelectId} className="sr-only">
            {t.filters.label}
          </Label>
          <Select value={eventType} onValueChange={setEventType}>
            <SelectTrigger
              id={filterSelectId}
              className={DASHBOARD_COMPACT_FILTER_CLASS_NAME}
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
          onEventClick={() => {}}
          initialFilter={eventType === "all" ? [] : [eventType]}
          showFilters={false} // Using our custom filter
          exportable={false} // Using our custom export
        />
      ) : (
        <TimelineGroupedList
          groups={groupedEvents}
          formatEventDate={formatEventDate}
          documentsBasePath={documentsBasePath}
          isProxyView={Boolean(proxyPatientId)}
        />
      )}
    </div>
  );
}

type TimelineGroup = {
  label: string;
  events: PatientTimelineEvent[];
};

function TimelineGroupedList({
  groups,
  formatEventDate,
  documentsBasePath,
  isProxyView,
}: {
  groups: TimelineGroup[];
  formatEventDate: (value: string) => string;
  documentsBasePath: string;
  isProxyView: boolean;
}) {
  return (
    <div className="space-y-8">
      {groups.map((group) => (
        <section key={group.label} className="space-y-4">
          <h3 className="flex items-center gap-2 font-semibold text-muted-foreground text-sm">
            <CalendarRangeIcon className="size-4" aria-hidden />
            {group.label}
          </h3>
          <ol className="relative space-y-4 border-border/60 border-s ps-4 md:space-y-6 md:ps-6">
            {group.events.map((event) => (
              <TimelineEventItem
                key={event.id}
                event={event}
                formatEventDate={formatEventDate}
                documentsBasePath={documentsBasePath}
                isProxyView={isProxyView}
              />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function TimelineEventItem({
  event,
  formatEventDate,
  documentsBasePath,
  isProxyView,
}: {
  event: PatientTimelineEvent;
  formatEventDate: (value: string) => string;
  documentsBasePath: string;
  isProxyView: boolean;
}) {
  const t = useTimelineTranslations();
  const formattedDate = formatEventDate(event.eventDate);
  const isLowConfidenceUploadDate =
    event.dateConfidence === "low" && event.dateSource === "upload_date";
  const lowConfidenceDateDetail = formatTranslation(
    t.uploadedDateDetailTemplate,
    { date: event.eventDate },
  );
  const documentLink = event.documentId
    ? isProxyView
      ? `${documentsBasePath}/${event.documentId}`
      : href("/dashboard/documents/:documentId", {
          documentId: event.documentId,
        })
    : null;

  return (
    <li className="group">
      <span className="absolute start-[-0.5rem] mt-1 flex size-3 rounded-full border-2 border-background bg-primary md:start-[-0.6rem]" />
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
            {isLowConfidenceUploadDate ? (
              <DateConfidenceBadge
                label={t.dateUnknown}
                detail={lowConfidenceDateDetail}
              />
            ) : (
              formattedDate
            )}
          </time>
        </div>
        <Markdown className="[&>*]:overflow-wrap-anywhere mt-2 text-muted-foreground text-sm leading-relaxed md:mt-3">
          {event.description}
        </Markdown>
        {documentLink ? (
          <p className="mt-3 text-xs">
            <Link
              to={documentLink}
              className="inline-flex items-center gap-1 text-link hover:underline"
            >
              {t.event.sourceLinked}
              <ArrowUpRightIcon className="size-3" aria-hidden />
            </Link>
          </p>
        ) : null}
      </div>
    </li>
  );
}

function groupTimelineEvents(
  events: PatientTimelineEvent[],
  unscheduledLabel: string,
  monthYearFormatter: Intl.DateTimeFormat,
  unknownLabel: string,
): TimelineGroup[] {
  const buckets = new Map<
    string,
    { events: PatientTimelineEvent[]; sortKey: number }
  >();

  for (const event of events) {
    const parsed = parseTimelineDate(event.eventDate);
    const label = getPatientDateGroupLabel(event, {
      storedDate: event.eventDate,
      formattedDate: parsed ? monthYearFormatter.format(parsed) : null,
      fallbackLabel: unscheduledLabel,
      unknownLabel,
    });
    const sortKey =
      getClinicalChronologyPriority(event) === 0 && parsed
        ? parsed.getTime()
        : Number.MIN_SAFE_INTEGER;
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
    status: string;
  },
  eventTypeLabels?: Record<string, string>,
  dateCopy?: LowConfidenceDateCopy,
) {
  const localizedHeader = [
    headers.date,
    headers.type,
    headers.title,
    headers.description,
    headers.documentId,
    headers.status,
  ];
  const rows = events.map((event) => {
    const parsed = parseTimelineDate(event.eventDate);
    const dateValue = formatPatientDateDisplayText(event, {
      storedDate: event.eventDate,
      formattedDate: parsed ? formatIsoCalendarDate(parsed) : event.eventDate,
      ...(dateCopy
        ? getLocalizedLowConfidenceDateOptions(event.eventDate, dateCopy)
        : {}),
    });
    const typeLabel =
      eventTypeLabels?.[event.eventType ?? ""] ??
      formatEventType(event.eventType);
    return [
      dateValue,
      typeLabel,
      event.title,
      event.description,
      event.documentId ?? "",
      "", // Placeholder for status if not in PatientTimelineEvent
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

function parseTimelineDate(value: string) {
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

function formatIsoCalendarDate(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
        <Skeleton className="h-9 w-full sm:w-60" />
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
