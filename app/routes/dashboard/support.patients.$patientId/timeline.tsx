import { CalendarIcon, DownloadIcon, PrinterIcon } from "lucide-react";
import { Suspense, useId, useMemo, useState } from "react";
import type { LoaderFunctionArgs } from "react-router";
import { Await, data, useLoaderData } from "react-router";
import { TimelineTranslationNotice } from "~/components/documents/timeline-translation-notice";
import { DASHBOARD_COMPACT_FILTER_CLASS_NAME } from "~/components/layout/dashboard-shell";
import { PageHeader } from "~/components/layout/page-header";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { MobileRecord, MobileRecordField } from "~/components/ui/data-table";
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
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { formatTranslation } from "~/lib/i18n/format";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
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
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";

type LoaderData = {
  timelinePromise: Promise<PatientTimelineEvent[]>;
  canManage: boolean;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response(null, { status: 400 });
  }

  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "timeline",
    requireManage: false,
  });

  // Log workspace view
  await logWorkspaceView({
    actorId: context.user.id,
    patientId,
    tab: "timeline",
  });

  const language = await resolveEffectiveAiLanguage({
    request,
    user: context.user,
  });
  return data<LoaderData>({
    timelinePromise: getPatientTimeline(patientId, { limit: 120, language }),
    canManage: context.canManage,
  });
}

export default function SupportPatientTimelineRoute() {
  const { timelinePromise, canManage } = useLoaderData<typeof loader>();
  const { supportWorkspace } = useTranslations();
  const t = supportWorkspace.timeline;

  return (
    <PullToRefresh>
      <div className="space-y-6">
        <PageHeader
          as="h2"
          size="md"
          title={
            <span className="inline-flex items-center gap-2">
              <CalendarIcon className="size-5" aria-hidden />
              {t.cardTitle}
            </span>
          }
          description={t.cardDescription}
        />
        <Card>
          <CardContent className="space-y-4">
            {!canManage && (
              <Alert>
                <AlertTitle>{t.viewOnly.title}</AlertTitle>
                <AlertDescription>{t.viewOnly.description}</AlertDescription>
              </Alert>
            )}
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
    status: "completed",
    metadata: {
      documentId: event.documentId || undefined,
    },
  };
}

function TimelineView({ events }: { events: PatientTimelineEvent[] }) {
  const translations = useTranslations();
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);
  const { supportWorkspace, dashboard } = translations;
  const common = translations.common;
  const t = supportWorkspace.timeline;
  const timelineT = dashboard.timeline;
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

  const eventDateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return new Intl.DateTimeFormat(getIntlLocaleTag(undefined), {
        year: "numeric",
        month: "short",
        day: "numeric",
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

  const groupedEvents = useMemo(
    () =>
      groupTimelineEvents(
        filteredEvents,
        timelineT.group.unscheduled ?? "",
        monthYearFormatter,
        timelineT.dateUnknown,
      ),
    [
      filteredEvents,
      timelineT.group.unscheduled,
      monthYearFormatter,
      timelineT.dateUnknown,
    ],
  );

  const eventTypeLabels = timelineT.eventTypes;

  const formatEventType = (type: string) =>
    eventTypeLabels?.[type as keyof typeof eventTypeLabels] ??
    type.charAt(0).toUpperCase() + type.slice(1);

  const exportCsv = () => {
    if (typeof window === "undefined") return;
    const csv = buildTimelineCsv(
      filteredEvents,
      timelineT.csv.headers,
      timelineT,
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
    () =>
      filteredEvents.map((event) => convertToTimelineEvent(event, timelineT)),
    [filteredEvents, timelineT],
  );

  return (
    <div className="space-y-6">
      <TimelineTranslationNotice
        translated={events.some((event) => event.automatedTranslation)}
      />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <div className="flex items-center gap-2">
            <Label htmlFor={filterSelectId} className="whitespace-nowrap">
              {t.filters.eventTypeLabel}
            </Label>
            <Select value={eventType} onValueChange={setEventType}>
              <SelectTrigger
                id={filterSelectId}
                className={DASHBOARD_COMPACT_FILTER_CLASS_NAME}
              >
                <SelectValue placeholder={timelineT.filters.allEvents} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {timelineT.filters.allEvents}
                </SelectItem>
                {eventTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {formatEventType(type)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="view-mode" className="whitespace-nowrap">
              {t.filters.viewLabel}
            </Label>
            <Select
              value={viewMode}
              onValueChange={(v) => setViewMode(v as "classic" | "enhanced")}
            >
              <SelectTrigger
                id="view-mode"
                className={DASHBOARD_COMPACT_FILTER_CLASS_NAME}
              >
                <SelectValue
                  placeholder={
                    viewMode === "classic"
                      ? timelineT.views.classic
                      : timelineT.views.enhanced
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="classic">
                  {timelineT.views.classic}
                </SelectItem>
                <SelectItem value="enhanced">
                  {timelineT.views.enhanced}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <DownloadIcon className="me-2 size-4" />
            {timelineT.actions.exportCsv ?? common.actions.export}
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <PrinterIcon className="me-2 size-4" />
            {timelineT.actions.print}
          </Button>
        </div>
      </div>

      {viewMode === "enhanced" && enhancedEvents.length > 0 && (
        <TimelineVisualization events={enhancedEvents} />
      )}

      {viewMode === "classic" && (
        <div className="space-y-4">
          {groupedEvents.length === 0 && (
            <p className="text-center text-muted-foreground">{t.empty}</p>
          )}
          {groupedEvents.map(({ period, events: periodEvents }) => (
            <div key={period} className="space-y-3">
              <h3 className="font-semibold text-foreground/90 text-lg">
                {period}
              </h3>
              <div className="divide-y divide-border border-y md:space-y-2 md:divide-y-0 md:border-y-0">
                {periodEvents.map((event) => (
                  <div key={event.id}>
                    <MobileRecord>
                      <h4 className="py-3 font-semibold text-base">
                        {event.title}
                      </h4>
                      <MobileRecordField
                        label={timelineT.csv.headers.date}
                        value={formatPatientDateDisplayText(event, {
                          storedDate: event.eventDate,
                          formattedDate: formatEventDate(event.eventDate),
                          ...getLocalizedLowConfidenceDateOptions(
                            event.eventDate,
                            timelineT,
                          ),
                        })}
                      />
                      {event.description ? (
                        <p className="py-3 text-muted-foreground text-sm">
                          {event.description}
                        </p>
                      ) : null}
                    </MobileRecord>
                    <Card className="hidden border-s-4 border-s-primary md:flex">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-base">
                            {event.title}
                          </CardTitle>
                          <time className="text-muted-foreground text-xs">
                            {formatPatientDateDisplayText(event, {
                              storedDate: event.eventDate,
                              formattedDate: formatEventDate(event.eventDate),
                              ...getLocalizedLowConfidenceDateOptions(
                                event.eventDate,
                                timelineT,
                              ),
                            })}
                          </time>
                        </div>
                        {event.description ? (
                          <CardDescription className="text-sm">
                            {event.description}
                          </CardDescription>
                        ) : null}
                      </CardHeader>
                    </Card>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TimelineSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={`skeleton-${i}`} className="space-y-3">
          <Skeleton className="h-7 w-32" />
          <div className="space-y-2">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

type GroupedTimelineEvent = {
  period: string;
  events: PatientTimelineEvent[];
};

function groupTimelineEvents(
  events: PatientTimelineEvent[],
  unscheduledLabel: string,
  monthYearFormatter: Intl.DateTimeFormat,
  unknownLabel: string,
): GroupedTimelineEvent[] {
  const groupedMap = new Map<
    string,
    { events: PatientTimelineEvent[]; sortKey: number }
  >();

  for (const event of events) {
    const parsed = parseTimelineDate(event.eventDate);
    const period = getPatientDateGroupLabel(event, {
      storedDate: event.eventDate,
      formattedDate: parsed ? monthYearFormatter.format(parsed) : null,
      fallbackLabel: unscheduledLabel,
      unknownLabel,
    });
    const sortKey =
      getClinicalChronologyPriority(event) === 0 && parsed
        ? parsed.getTime()
        : Number.MIN_SAFE_INTEGER;
    const existing = groupedMap.get(period);
    if (existing) {
      existing.events.push(event);
      if (sortKey > existing.sortKey) {
        existing.sortKey = sortKey;
      }
    } else {
      groupedMap.set(period, { events: [event], sortKey });
    }
  }

  const grouped: GroupedTimelineEvent[] = [];
  for (const [period, periodEvents] of groupedMap.entries()) {
    grouped.push({ period, events: periodEvents.events });
  }

  // Sort by most recent first (excluding unscheduled)
  grouped.sort((a, b) => {
    if (a.period === unscheduledLabel) return 1;
    if (b.period === unscheduledLabel) return -1;
    return (
      (groupedMap.get(b.period)?.sortKey ?? Number.MIN_SAFE_INTEGER) -
      (groupedMap.get(a.period)?.sortKey ?? Number.MIN_SAFE_INTEGER)
    );
  });

  return grouped;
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

function sanitizeCsvCell(value: string | null | undefined): string {
  const stringValue = (value ?? "").toString();
  const guardedValue = /^[=+\-@]/.test(stringValue)
    ? `\t${stringValue}`
    : stringValue;
  const escaped = guardedValue.replace(/"/g, '""');
  return `"${escaped}"`;
}

function buildTimelineCsv(
  events: PatientTimelineEvent[],
  headers: {
    date: string;
    type: string;
    title: string;
    description: string;
  },
  dateCopy?: LowConfidenceDateCopy,
): string {
  const headerRow = [
    headers.date,
    headers.type,
    headers.title,
    headers.description,
  ];
  const rows = events.map((event) => [
    formatPatientDateDisplayText(event, {
      storedDate: event.eventDate,
      formattedDate: event.eventDate,
      ...(dateCopy
        ? getLocalizedLowConfidenceDateOptions(event.eventDate, dateCopy)
        : {}),
    }),
    event.eventType,
    event.title,
    event.description || "",
  ]);

  return [
    headerRow.join(","),
    ...rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(",")),
  ].join("\n");
}
