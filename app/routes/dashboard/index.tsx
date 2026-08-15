import {
  ActivityIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  CircleIcon,
  FileTextIcon,
  ListTodoIcon,
  NotebookPenIcon,
} from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import {
  Await,
  data,
  href,
  Link,
  redirect,
  useRevalidator,
  useRouteLoaderData,
} from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { AiTipBadge } from "~/components/patient/ai-tip-badge";
import { CoachState } from "~/components/patient/coach-state";
import { PageFeedback } from "~/components/patient/page-feedback";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { Markdown } from "~/components/ui/markdown";
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";
import { PullToRefresh } from "~/components/ui/pull-to-refresh";
import { Skeleton } from "~/components/ui/skeleton";
import {
  StatusBadge,
  type StatusBadgeProps,
} from "~/components/ui/status-badge";
import { useIsMobile } from "~/hooks/use-mobile";
import {
  useRelativeTimeDistanceFormatter,
  useRelativeTimeFormatter,
} from "~/hooks/use-relative-time";
import { isPatientRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveDashboardAttention } from "~/lib/patient-dashboard/attention";
import {
  formatBiomarkerDate,
  formatSelfReportRecordedDate,
} from "~/lib/patient-insights/date-format";
import { patientRoutes } from "~/lib/routes";
import { formatPatientDateDisplayText } from "~/lib/services/patient-dashboard/types";
import {
  getPatientDashboardOverview,
  type PatientOverviewData,
} from "~/lib/services/patient-dashboard.server";
import { trackUxEvent } from "~/lib/ux-analytics/client";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/index";
import type { Route as DashboardLayoutRoute } from "./+types/layout";

export const meta: Route.MetaFunction = ({ matches }) => {
  const title = getMetaDictionary(matches).dashboard.overview.title;
  return [{ title }];
};

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.overview.breadcrumb"),
    to: href("/dashboard"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  return data({ overviewPromise: getPatientDashboardOverview(user.id) });
}

export default function DashboardOverviewRoute({
  loaderData: { overviewPromise },
}: Route.ComponentProps) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Await resolve={overviewPromise} errorElement={<OverviewError />}>
        {(overview: PatientOverviewData) => (
          <OverviewContent overview={overview} />
        )}
      </Await>
    </Suspense>
  );
}

function OverviewContent({ overview }: { overview: PatientOverviewData }) {
  const {
    metrics,
    recentDocuments,
    recentTimeline,
    biomarkerHighlights,
    selfReportHighlights,
    todos,
  } = overview;
  const translations = useTranslations();
  const t = translations.dashboard.overview;

  const dashboardLayoutData = useRouteLoaderData<
    DashboardLayoutRoute.ComponentProps["loaderData"]
  >("routes/dashboard/layout");
  const supportTeamMembers =
    dashboardLayoutData && "careTeamSummary" in dashboardLayoutData
      ? dashboardLayoutData.careTeamSummary.supportTeamMembers
      : 0;

  const isBrandNew =
    metrics.totalDocuments === 0 &&
    metrics.timelineEventsTracked === 0 &&
    metrics.trackedBiomarkers === 0 &&
    supportTeamMembers === 0 &&
    todos.length === 0 &&
    selfReportHighlights.length === 0;

  const { language } = useI18n();
  const flaggedBiomarkers = biomarkerHighlights.filter(
    (biomarker) => biomarker.isFlagged,
  ).length;
  const mobileSummary = useMemo(() => {
    const attention = resolveDashboardAttention({
      flaggedBiomarkers,
      pendingTodos: metrics.pendingTodos,
      pendingDocuments: metrics.pendingDocuments,
    });
    switch (attention) {
      case "flagged_biomarker":
        return {
          summary: formatTranslation(t.mobileSummary.withFlaggedBiomarkers, {
            count: flaggedBiomarkers,
          }),
          nextStepTo: patientRoutes.biomarkers(),
        };
      case "task":
        return {
          summary: formatTranslation(t.mobileSummary.withTasks, {
            count: metrics.pendingTodos,
          }),
          nextStepTo: patientRoutes.tasks(),
        };
      case "document":
        return {
          summary: t.mobileSummary.withDocuments,
          nextStepTo: href("/dashboard/documents"),
        };
      default:
        return {
          summary: t.mobileSummary.allClear,
          nextStepTo: href("/dashboard/timeline"),
        };
    }
  }, [
    flaggedBiomarkers,
    metrics.pendingDocuments,
    metrics.pendingTodos,
    t.mobileSummary,
  ]);

  return (
    <PullToRefresh>
      <div className="space-y-6 md:space-y-8">
        {isBrandNew ? null : (
          <MobilePageSummary
            summary={mobileSummary.summary}
            nextStepLabel={t.mobileSummary.nextStep}
            nextStepTo={mobileSummary.nextStepTo}
          />
        )}

        <HeroSection
          key={`hero-${language}`}
          metrics={metrics}
          supportTeamMembers={supportTeamMembers}
          hasTasks={todos.length > 0}
          hasSymptomNotes={selfReportHighlights.length > 0}
          isBrandNew={isBrandNew}
        />

        {isBrandNew ? null : (
          <>
            <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-2">
              <RecentDocumentsPanel documents={recentDocuments} />
              <TimelinePanel events={recentTimeline} />
            </div>

            <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-2">
              <TodoPanel todos={todos} />
              <BiomarkerPanel biomarkers={biomarkerHighlights} />
            </div>

            <div className="grid gap-4 md:gap-6">
              <SelfReportPanel selfReports={selfReportHighlights} />
            </div>
          </>
        )}

        <PageFeedback page="dashboard_overview" />
      </div>
    </PullToRefresh>
  );
}

function HeroSection({
  metrics,
  supportTeamMembers,
  hasTasks,
  hasSymptomNotes,
  isBrandNew,
}: {
  metrics: PatientOverviewData["metrics"];
  supportTeamMembers: number;
  hasTasks: boolean;
  hasSymptomNotes: boolean;
  isBrandNew: boolean;
}) {
  const translations = useTranslations().dashboard;
  const t = translations.overview;

  if (isBrandNew) {
    return (
      <Card className="gap-4 border border-border/60 bg-muted/20 py-4 shadow-sm">
        <CardHeader className="px-4">
          <PageHeader
            size="md"
            mobilePresentation="content"
            title={t.nextSteps.firstTimeTitle}
            description={t.nextSteps.firstTimeDescription}
            titleClassName="text-xl leading-tight sm:text-2xl"
          />
        </CardHeader>
        <CardContent className="flex flex-col gap-2 px-4 sm:flex-row sm:flex-wrap">
          <Button size="sm" className="w-full sm:w-auto" asChild>
            <Link
              to={href("/dashboard/documents")}
              prefetch="intent"
              onClick={() => void trackUxEvent("upload_records_clicked")}
            >
              {translations.uploadDocument}
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            asChild
          >
            <Link to={href("/dashboard/assistant")} prefetch="intent">
              {translations.sidebar.items.assistant}
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const steps = [
    {
      id: "upload",
      done: metrics.totalDocuments > 0,
      title: t.nextSteps.steps.upload,
    },
    {
      id: "tasks",
      done: hasTasks || hasSymptomNotes,
      title: t.nextSteps.steps.tasksOrNotes,
    },
  ] as const;

  const completedCount = steps.filter((step) => step.done).length;
  const isAllDone = completedCount === steps.length;
  const progress = formatTranslation(t.nextSteps.progressTemplate, {
    completed: completedCount,
    total: steps.length,
  });

  const primaryAction = (() => {
    const nextStep = steps.find((step) => !step.done);
    if (!nextStep) {
      return {
        label: translations.reviewTimeline,
        to: href("/dashboard/timeline"),
      };
    }

    switch (nextStep.id) {
      case "upload":
        return {
          label: translations.uploadDocument,
          to: href("/dashboard/documents"),
        };
      case "tasks":
        return {
          label: t.nextSteps.addTask,
          to: patientRoutes.tasks(),
        };
      default:
        return {
          label: translations.reviewTimeline,
          to: href("/dashboard/timeline"),
        };
    }
  })();

  const trackUpload =
    primaryAction.to === href("/dashboard/documents")
      ? () => void trackUxEvent("upload_records_clicked")
      : undefined;

  return (
    <Card className="gap-4 border border-border/60 bg-muted/20 py-4 shadow-sm">
      <CardHeader className="px-4">
        <PageHeader
          size="md"
          mobilePresentation="content"
          title={isAllDone ? t.nextSteps.allSetTitle : t.nextSteps.title}
          description={
            isAllDone ? t.nextSteps.allSetDescription : t.nextSteps.description
          }
          titleClassName="text-xl leading-tight sm:text-2xl"
        />
      </CardHeader>
      <CardContent className="space-y-4 px-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button size="sm" className="w-full sm:w-auto" asChild>
            <Link to={primaryAction.to} prefetch="intent" onClick={trackUpload}>
              {primaryAction.label}
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            asChild
          >
            <Link to="/dashboard/guidelines" prefetch="intent">
              {translations.sidebar.items.guidelines}
            </Link>
          </Button>
          {supportTeamMembers === 0 && (
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              asChild
            >
              <Link to={patientRoutes.caregivers()} prefetch="intent">
                {translations.inviteSupportTeam}
              </Link>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="hidden w-full sm:w-auto md:inline-flex"
            asChild
          >
            <Link to={href("/dashboard/assistant")} prefetch="intent">
              {translations.sidebar.items.assistant}
            </Link>
          </Button>
        </div>

        {!isAllDone ? (
          <>
            <div className="text-muted-foreground text-sm">{progress}</div>
            <div className="grid gap-2">
              {steps.map((step) => (
                <div
                  key={step.id}
                  className="flex items-center gap-3 rounded-lg border border-border/60 bg-background p-2 sm:p-3"
                >
                  {step.done ? (
                    <CheckCircle2Icon
                      className="size-4 text-emerald-600"
                      aria-hidden
                    />
                  ) : (
                    <CircleIcon
                      className="size-4 text-muted-foreground"
                      aria-hidden
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-sm">{step.title}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}

function RecentDocumentsPanel({
  documents,
}: {
  documents: PatientOverviewData["recentDocuments"];
}) {
  const {
    dashboard: { overview: t },
  } = useTranslations();
  const formatRelativeTime = useRelativeTimeFormatter();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <FileTextIcon className="size-4" aria-hidden />
          {t.latestDocuments}
        </CardTitle>
        <CardDescription>{t.latestDocumentsDescription}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {documents.length === 0 ? (
          <CoachState
            title={t.buildYourHealthRecord}
            description={t.buildYourHealthRecordDescription}
            action={{
              label: t.uploadDocumentAction,
              to: href("/dashboard/documents"),
            }}
          >
            <AiTipBadge>{t.autoExtractTip}</AiTipBadge>
          </CoachState>
        ) : (
          <ul className="space-y-3">
            {documents.map((doc) => (
              <li
                className="flex items-start justify-between gap-3"
                key={doc.id}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-sm">
                    <Link
                      to={href("/dashboard/documents/:documentId", {
                        documentId: doc.id,
                      })}
                      prefetch="intent"
                      className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      {doc.title || doc.documentType || t.untitledDocument}
                    </Link>
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {t.uploaded} {formatRelativeTime(doc.uploadedAt)}
                  </p>
                  {doc.insight?.summary && (
                    <Markdown className="[&>*]:overflow-wrap-anywhere mt-2 line-clamp-2 text-muted-foreground text-xs">
                      {doc.insight.summary}
                    </Markdown>
                  )}
                </div>
                <StatusBadge
                  status={doc.status as StatusBadgeProps["status"]}
                />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function TimelinePanel({
  events,
}: {
  events: PatientOverviewData["recentTimeline"];
}) {
  const translations = useTranslations();
  const t = translations.dashboard.overview;
  const actions = translations.common.actions;
  const timelineDateCopy = translations.dashboard.timeline;
  const isMobile = useIsMobile();
  const [isExpanded, setIsExpanded] = useState(false);
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);
  const dateFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(localeTag, { dateStyle: "medium" });
    } catch {
      return new Intl.DateTimeFormat(getIntlLocaleTag(undefined), {
        dateStyle: "medium",
      });
    }
  }, [localeTag]);

  const shouldCollapse = isMobile && events.length > 2;
  const formatTimelineEventDate = (
    event: PatientOverviewData["recentTimeline"][number],
  ) => {
    const timestamp = Date.parse(`${event.eventDate}T00:00:00Z`);
    return formatPatientDateDisplayText(event, {
      storedDate: event.eventDate,
      formattedDate: Number.isNaN(timestamp)
        ? event.eventDate
        : dateFormatter.format(new Date(timestamp)),
      unknownLabel: timelineDateCopy.dateUnknown,
      unknownDetail: formatTranslation(
        timelineDateCopy.uploadedDateDetailTemplate,
        { date: event.eventDate },
      ),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarClockIcon className="size-4" aria-hidden />
          {t.recentTimelineEvents}
        </CardTitle>
        <CardDescription>{t.recentTimelineEventsDescription}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {events.length === 0 ? (
          <CoachState
            title={t.timelineStartsHere}
            description={t.timelineStartsHereDescription}
            action={{ label: t.openTimeline, to: href("/dashboard/timeline") }}
          >
            <WorkspaceActionCard
              title={t.visitBrief}
              description={t.visitBriefDescription}
              cta={{
                label: t.createTimelineEntry,
                to: href("/dashboard/timeline"),
              }}
            />
          </CoachState>
        ) : (
          <div className="space-y-3">
            <ul className="space-y-3">
              {(shouldCollapse ? events.slice(0, 2) : events).map((event) => {
                const dateLabel = formatTimelineEventDate(event);

                return (
                  <li
                    key={event.id}
                    className="rounded-md border border-border/60 p-3"
                  >
                    <p className="font-medium text-sm">{event.title}</p>
                    <p className="text-muted-foreground text-xs">{dateLabel}</p>
                    <Markdown className="[&>*]:overflow-wrap-anywhere mt-2 line-clamp-3 text-muted-foreground text-sm">
                      {event.description}
                    </Markdown>
                  </li>
                );
              })}
            </ul>

            {shouldCollapse ? (
              <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
                <CollapsibleContent className="data-[state=closed]:hidden">
                  <ul className="space-y-3 pt-3">
                    {events.slice(2).map((event) => {
                      const dateLabel = formatTimelineEventDate(event);

                      return (
                        <li
                          key={event.id}
                          className="rounded-md border border-border/60 p-3"
                        >
                          <p className="font-medium text-sm">{event.title}</p>
                          <p className="text-muted-foreground text-xs">
                            {dateLabel}
                          </p>
                          <Markdown className="[&>*]:overflow-wrap-anywhere mt-2 line-clamp-3 text-muted-foreground text-sm">
                            {event.description}
                          </Markdown>
                        </li>
                      );
                    })}
                  </ul>
                </CollapsibleContent>
                <CollapsibleTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="min-h-10 w-full"
                  >
                    {isExpanded ? actions.close : actions.more}
                  </Button>
                </CollapsibleTrigger>
              </Collapsible>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TodoPanel({ todos }: { todos: PatientOverviewData["todos"] }) {
  const { todos: todosT } = useTranslations();
  const formatRelativeTime = useRelativeTimeFormatter();
  const formatRelativeTimeDistance = useRelativeTimeDistanceFormatter();
  const pendingTodos = todos.filter((t) => !t.completed);
  const overdueTodos = pendingTodos.filter((todo) => {
    if (!todo.dueDate) {
      return false;
    }
    const dueDate = parseIsoDate(todo.dueDate);
    return dueDate ? dueDate.getTime() < Date.now() : false;
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ListTodoIcon className="size-4" aria-hidden />
          {todosT.title}
        </CardTitle>
        <CardDescription>
          {pendingTodos.length === 0
            ? todosT.summary.caughtUp
            : formatTranslation(
                overdueTodos.length > 0
                  ? todosT.summary.pendingOverdueTemplate
                  : todosT.summary.pendingTemplate,
                {
                  pending: pendingTodos.length,
                  overdue: overdueTodos.length,
                },
              )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {todos.length === 0 ? (
          <CoachState
            title={todosT.emptyState.title}
            description={todosT.emptyState.description}
            action={{ label: todosT.addTask, to: patientRoutes.tasks() }}
          />
        ) : (
          <ul className="space-y-2">
            {todos.slice(0, 5).map((todo) => {
              const dueDate = todo.dueDate ? parseIsoDate(todo.dueDate) : null;
              const isOverdue =
                dueDate && dueDate.getTime() < Date.now() && !todo.completed;
              const isDueToday = dueDate && isSameLocalDay(dueDate, new Date());
              const dueDateValue = todo.dueDate ?? "";

              return (
                <li
                  key={todo.id}
                  className="flex items-start gap-3 rounded-md border border-border/60 p-3"
                >
                  {todo.completed ? (
                    <CheckCircle2Icon
                      className="mt-0.5 size-4 text-emerald-600"
                      aria-hidden
                    />
                  ) : (
                    <CircleIcon
                      className="mt-0.5 size-4 text-muted-foreground"
                      aria-hidden
                    />
                  )}
                  <div className="flex-1">
                    <p
                      className={`font-medium text-sm ${
                        todo.completed
                          ? "text-muted-foreground line-through"
                          : ""
                      }`}
                    >
                      {todo.title}
                    </p>
                    {dueDate && (
                      <p
                        className={`text-xs ${
                          isOverdue
                            ? "text-destructive"
                            : isDueToday
                              ? "text-orange-600"
                              : "text-muted-foreground"
                        }`}
                      >
                        {isOverdue
                          ? formatTranslation(todosT.item.overdueByTemplate, {
                              distance:
                                formatRelativeTimeDistance(dueDateValue),
                            })
                          : isDueToday
                            ? todosT.item.dueToday
                            : formatTranslation(todosT.item.dueTemplate, {
                                distance: formatRelativeTime(dueDateValue),
                              })}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {todos.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            className="min-h-10 w-full"
            asChild
          >
            <Link to={patientRoutes.tasks()} prefetch="intent">
              {todosT.viewAllTasks}
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function BiomarkerPanel({
  biomarkers,
}: {
  biomarkers: PatientOverviewData["biomarkerHighlights"];
}) {
  const translations = useTranslations();
  const t = translations.dashboard.overview;
  const biomarkerDateCopy = translations.dashboard.biomarkers;
  const actions = translations.common.actions;
  const isMobile = useIsMobile();
  const [isExpanded, setIsExpanded] = useState(false);
  const { language } = useI18n();
  const shouldCollapse = isMobile && biomarkers.length > 2;
  const formatBiomarkerObservedDate = (
    marker: PatientOverviewData["biomarkerHighlights"][number],
  ) =>
    formatPatientDateDisplayText(marker, {
      storedDate: marker.observedAt,
      formattedDate: formatBiomarkerDate(marker.observedAt, { language }),
      unknownLabel: biomarkerDateCopy.dateUnknown,
      unknownDetail: formatTranslation(
        biomarkerDateCopy.uploadedDateDetailTemplate,
        { date: marker.observedAt },
      ),
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ActivityIcon className="size-4" aria-hidden />

          {t.biomarkerHighlights}
        </CardTitle>

        <CardDescription>{t.biomarkerHighlightsDescription}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {biomarkers.length === 0 ? (
          <CoachState
            title={t.trackFirstBiomarker}
            description={t.trackFirstBiomarkerDescription}
            action={{
              label: t.logBiomarker,

              to: href("/dashboard/biomarkers"),
            }}
          >
            <AiTipBadge tone="warning">{t.baselineLabsTip}</AiTipBadge>
          </CoachState>
        ) : (
          <div className="space-y-3">
            <ul className="space-y-3">
              {(shouldCollapse ? biomarkers.slice(0, 2) : biomarkers).map(
                (marker) => (
                  <li
                    key={marker.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border/60 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-sm">
                        {marker.biomarker}
                      </p>

                      <p className="truncate text-muted-foreground text-xs">
                        {t.observed} {formatBiomarkerObservedDate(marker)}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={`font-semibold ${
                          marker.isFlagged ? "text-destructive" : ""
                        }`}
                      >
                        {marker.value} {marker.unit}
                      </p>

                      {(marker.referenceMin || marker.referenceMax) && (
                        <p className="text-muted-foreground text-xs">
                          {t.range} {marker.referenceMin ?? "-"}–
                          {marker.referenceMax ?? "-"}
                        </p>
                      )}
                    </div>
                  </li>
                ),
              )}
            </ul>

            {shouldCollapse ? (
              <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
                <CollapsibleContent className="data-[state=closed]:hidden">
                  <ul className="space-y-3 pt-3">
                    {biomarkers.slice(2).map((marker) => (
                      <li
                        key={marker.id}
                        className="flex items-center justify-between gap-3 rounded-md border border-border/60 p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-sm">
                            {marker.biomarker}
                          </p>

                          <p className="truncate text-muted-foreground text-xs">
                            {t.observed} {formatBiomarkerObservedDate(marker)}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <p
                            className={`font-semibold ${
                              marker.isFlagged ? "text-destructive" : ""
                            }`}
                          >
                            {marker.value} {marker.unit}
                          </p>

                          {(marker.referenceMin || marker.referenceMax) && (
                            <p className="text-muted-foreground text-xs">
                              {t.range} {marker.referenceMin ?? "-"}–
                              {marker.referenceMax ?? "-"}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </CollapsibleContent>
                <CollapsibleTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="min-h-10 w-full"
                  >
                    {isExpanded ? actions.close : actions.more}
                  </Button>
                </CollapsibleTrigger>
              </Collapsible>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SelfReportPanel({
  selfReports,
}: {
  selfReports: PatientOverviewData["selfReportHighlights"];
}) {
  const translations = useTranslations();
  const t = translations.dashboard.overview;
  const actions = translations.common.actions;
  const isMobile = useIsMobile();
  const [isExpanded, setIsExpanded] = useState(false);
  const { language } = useI18n();
  const shouldCollapse = isMobile && selfReports.length > 2;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <NotebookPenIcon className="size-4" aria-hidden />

          {t.selfReportedNotes}
        </CardTitle>

        <CardDescription>{t.selfReportedNotesDescription}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {selfReports.length === 0 ? (
          <CoachState
            title={t.captureHowYouFeel}
            description={t.captureHowYouFeelDescription}
            action={{
              label: t.addSelfReport,

              to: href("/dashboard/self-reports"),
            }}
          >
            <AiTipBadge tone="success">{t.sharingPatternTip}</AiTipBadge>
          </CoachState>
        ) : (
          <div className="space-y-3">
            <ul className="space-y-3">
              {(shouldCollapse ? selfReports.slice(0, 2) : selfReports).map(
                (report) => (
                  <li
                    key={report.id}
                    className="rounded-md border border-border/60 p-3"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <p className="font-medium text-sm">{report.category}</p>

                      <p className="text-muted-foreground text-xs">
                        {formatSelfReportRecordedDate(report.recordedAt, {
                          language,
                        })}
                      </p>
                    </div>

                    {report.symptom && (
                      <p className="mt-1 text-muted-foreground text-xs">
                        {t.symptom} {report.symptom}
                      </p>
                    )}

                    {report.notes && (
                      <Markdown className="[&>*]:overflow-wrap-anywhere mt-2 text-sm leading-relaxed">
                        {report.notes}
                      </Markdown>
                    )}
                  </li>
                ),
              )}
            </ul>

            {shouldCollapse ? (
              <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
                <CollapsibleContent className="data-[state=closed]:hidden">
                  <ul className="space-y-3 pt-3">
                    {selfReports.slice(2).map((report) => (
                      <li
                        key={report.id}
                        className="rounded-md border border-border/60 p-3"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <p className="font-medium text-sm">
                            {report.category}
                          </p>

                          <p className="text-muted-foreground text-xs">
                            {formatSelfReportRecordedDate(report.recordedAt, {
                              language,
                            })}
                          </p>
                        </div>

                        {report.symptom && (
                          <p className="mt-1 text-muted-foreground text-xs">
                            {t.symptom} {report.symptom}
                          </p>
                        )}

                        {report.notes && (
                          <Markdown className="[&>*]:overflow-wrap-anywhere mt-2 text-sm leading-relaxed">
                            {report.notes}
                          </Markdown>
                        )}
                      </li>
                    ))}
                  </ul>
                </CollapsibleContent>
                <CollapsibleTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="min-h-10 w-full"
                  >
                    {isExpanded ? actions.close : actions.more}
                  </Button>
                </CollapsibleTrigger>
              </Collapsible>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function parseIsoDate(value: string) {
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

function isSameLocalDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function OverviewSkeleton() {
  const stepPlaceholders = ["step-a", "step-b", "step-c"];
  const itemPlaceholders = ["item-a", "item-b", "item-c"];
  const panelRows = [
    ["panel-docs", "panel-timeline"],
    ["panel-todos", "panel-labs"],
    ["panel-notes"],
  ] as const;
  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-80" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-4 w-32" />
          <div className="space-y-2">
            {stepPlaceholders.map((key) => (
              <Skeleton key={key} className="h-10" />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-8 w-28" />
          </div>
        </CardContent>
      </Card>
      {panelRows.map((row) => (
        <div key={row.join("-")} className="grid gap-6 lg:grid-cols-2">
          {row.map((key) => (
            <Card key={key}>
              <CardHeader>
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-52" />
              </CardHeader>
              <CardContent className="space-y-3">
                {itemPlaceholders.map((itemKey) => (
                  <Skeleton key={itemKey} className="h-16" />
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      ))}
    </div>
  );
}

function OverviewError() {
  const translations = useTranslations();
  const t = translations.dashboard.overview;
  const revalidator = useRevalidator();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.unableToLoadDashboard}</CardTitle>
        <CardDescription>{t.unableToLoadDashboardDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          type="button"
          variant="outline"
          disabled={revalidator.state !== "idle"}
          onClick={() => revalidator.revalidate()}
        >
          {translations.common.actions.reloadPage}
        </Button>
      </CardContent>
    </Card>
  );
}
