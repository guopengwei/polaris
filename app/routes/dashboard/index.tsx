import {
  format,
  formatDistanceToNowStrict,
  isPast,
  isToday,
  parseISO,
} from "date-fns";
import { motion } from "framer-motion";
import {
  ActivityIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  CircleIcon,
  FileTextIcon,
  ListTodoIcon,
  NotebookPenIcon,
} from "lucide-react";
import { type ReactNode, Suspense, useMemo } from "react";
import { Await, data, href, Link, redirect } from "react-router";

import { AiTipBadge } from "~/components/patient/ai-tip-badge";
import { AssistantSummaryCard } from "~/components/patient/assistant-summary-card";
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
  HorizontalScroll,
  HorizontalScrollItem,
} from "~/components/ui/horizontal-scroll";
import { PullToRefresh } from "~/components/ui/pull-to-refresh";
import { Skeleton } from "~/components/ui/skeleton";
import { useIsMobile } from "~/hooks/use-mobile";
import { isPatientRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { FadeIn, MotionListItem, StaggerGrid } from "~/lib/motion";
import {
  fadeInUp,
  getStaggerDelay,
  hoverLift,
  skeletonPulse,
  staggerContainer,
} from "~/lib/motion/patterns";
import {
  composeBiomarkerSummary,
  composeSelfReportSummary,
  formatBiomarkerDate,
  formatSelfReportRecordedDate,
} from "~/lib/patient-insights/summaries";
import {
  getPatientDashboardOverview,
  type PatientOverviewData,
} from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/index";

export const meta: Route.MetaFunction = () => [{ title: "Your Dashboard" }];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.overview.breadcrumb"),
    to: href("/dashboard"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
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
    patient,
    metrics,
    recentDocuments,
    recentTimeline,
    biomarkerHighlights,
    selfReportHighlights,
    assistantSummary,
    todos,
  } = overview;

  const displayName = patient.preferredName || patient.name || "there";
  const isMobile = useIsMobile();
  const staggerDelay = getStaggerDelay(isMobile);

  return (
    <PullToRefresh>
      <div className="space-y-8">
        <HeroSection
          name={displayName}
          metrics={metrics}
          assistantSummary={assistantSummary}
        />

        <MetricCards metrics={metrics} />

        <StaggerGrid
          staggerDelay={staggerDelay}
          delayChildren={0.5}
          className="grid gap-6 lg:grid-cols-2"
        >
          <MotionListItem>
            <RecentDocumentsPanel documents={recentDocuments} />
          </MotionListItem>
          <MotionListItem>
            <TimelinePanel events={recentTimeline} />
          </MotionListItem>
        </StaggerGrid>

        <StaggerGrid
          staggerDelay={staggerDelay}
          delayChildren={0.65}
          className="grid gap-6 lg:grid-cols-2"
        >
          <MotionListItem>
            <TodoPanel todos={todos} />
          </MotionListItem>
          <MotionListItem>
            <BiomarkerPanel
              biomarkers={biomarkerHighlights}
              assistantSummary={assistantSummary}
            />
          </MotionListItem>
        </StaggerGrid>

        <StaggerGrid
          staggerDelay={staggerDelay}
          delayChildren={0.8}
          className="grid gap-6 lg:grid-cols-2"
        >
          <MotionListItem>
            <SelfReportPanel
              selfReports={selfReportHighlights}
              assistantSummary={assistantSummary}
            />
          </MotionListItem>
        </StaggerGrid>
      </div>
    </PullToRefresh>
  );
}

function HeroSection({
  name,
  metrics,
  assistantSummary,
}: {
  name: string;
  metrics: PatientOverviewData["metrics"];
  assistantSummary: PatientOverviewData["assistantSummary"];
}) {
  const translations = useTranslations().dashboard;
  const t = translations.overview;
  const pendingText = metrics.pendingDocuments === 1 ? t.document : t.documents;

  return (
    <FadeIn delay={0.1}>
      <Card className="border border-primary/30 bg-gradient-to-r from-primary/10 via-background to-background shadow-md">
        <CardHeader>
          <CardDescription className="font-semibold text-primary text-xs uppercase tracking-wide">
            {t.welcomeBack}
          </CardDescription>
          <CardTitle className="text-2xl sm:text-3xl">
            {`${translations.greeting.replace(
              "{preferredName}",
              name,
            )} ${t.healthSummary}`}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <motion.div {...fadeInUp({ delay: 0.2 })}>
            <p className="text-muted-foreground text-sm">{t.pendingReviews}</p>
            <p className="font-semibold text-xl">
              {metrics.pendingDocuments} {pendingText}
            </p>
          </motion.div>
          <motion.div {...fadeInUp({ delay: 0.3 })}>
            <p className="text-muted-foreground text-sm">{t.upcomingEvents}</p>
            <p className="font-semibold text-xl">
              {metrics.upcomingEvents || t.none}
            </p>
          </motion.div>
          <motion.div {...fadeInUp({ delay: 0.4 })}>
            <p className="text-muted-foreground text-sm">{t.assistantStatus}</p>
            <p className="font-semibold text-xl">
              {assistantSummary.activeSession ? t.ready : t.wakingUp}
            </p>
          </motion.div>
        </CardContent>
      </Card>
    </FadeIn>
  );
}

function MetricCards({ metrics }: { metrics: PatientOverviewData["metrics"] }) {
  const t = useTranslations().dashboard.overview;
  const isMobile = useIsMobile();
  const staggerDelay = getStaggerDelay(isMobile);

  const items = [
    {
      label: t.totalDocuments,
      value: metrics.totalDocuments,
      icon: FileTextIcon,
    },
    {
      label: t.timelineEventsTracked,
      value: metrics.timelineEventsTracked,
      icon: CalendarClockIcon,
    },
    {
      label: t.biomarkersTracked,
      value: metrics.trackedBiomarkers,
      icon: ActivityIcon,
    },
    {
      label: t.selfReportsThisWeek,
      value: metrics.selfReportsThisWeek,
      icon: NotebookPenIcon,
    },
  ];

  return (
    <HorizontalScroll
      className="gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-4"
      mobileOnly
    >
      <motion.div
        variants={staggerContainer({
          staggerChildren: staggerDelay,
          delayChildren: 0.2,
        })}
        initial="hidden"
        animate="show"
        className="flex gap-4 sm:contents"
      >
        {items.map((item) => (
          <HorizontalScrollItem
            key={item.label}
            className="sm:min-w-0"
            minWidth="200px"
          >
            <MotionListItem className="h-full">
              <motion.div {...hoverLift} className="h-full">
                <Card className="h-full bg-card/60">
                  <CardContent className="flex items-center justify-between gap-3 py-6">
                    <div>
                      <p className="text-muted-foreground text-xs uppercase tracking-wide">
                        {item.label}
                      </p>
                      <p className="mt-2 font-semibold text-2xl">
                        {item.value}
                      </p>
                    </div>
                    <item.icon
                      className="size-5 text-muted-foreground"
                      aria-hidden
                    />
                  </CardContent>
                </Card>
              </motion.div>
            </MotionListItem>
          </HorizontalScrollItem>
        ))}
      </motion.div>
    </HorizontalScroll>
  );
}

function RecentDocumentsPanel({
  documents,
}: {
  documents: PatientOverviewData["recentDocuments"];
}) {
  const t = useTranslations().dashboard.overview;
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <FileTextIcon className="size-4" />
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
                key={doc.id}
                className="flex items-start justify-between gap-3"
              >
                <div>
                  <p className="font-medium text-sm">
                    {doc.title || doc.documentType || t.untitledDocument}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {t.uploaded}{" "}
                    {formatDistanceToNowStrict(parseISO(doc.uploadedAt), {
                      addSuffix: true,
                    })}
                  </p>
                  {doc.insight?.summary && (
                    <p className="mt-2 line-clamp-2 text-muted-foreground text-xs">
                      {doc.insight.summary}
                    </p>
                  )}
                </div>
                <StatusBadge status={doc.status} />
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
  const t = useTranslations().dashboard.overview;
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarClockIcon className="size-4" />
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
          <ul className="space-y-3">
            {events.map((event) => (
              <li
                key={event.id}
                className="rounded-md border border-border/60 p-3"
              >
                <p className="font-medium text-sm">{event.title}</p>
                <p className="text-muted-foreground text-xs">
                  {format(parseISO(`${event.eventDate}T00:00:00Z`), "PPP")}
                </p>
                <p className="mt-2 line-clamp-3 text-muted-foreground text-sm">
                  {event.description}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function TodoPanel({ todos }: { todos: PatientOverviewData["todos"] }) {
  const { todos: todosT } = useTranslations();
  const pendingTodos = todos.filter((t) => !t.completed);
  const overdueTodos = pendingTodos.filter(
    (t) => t.dueDate && isPast(parseISO(t.dueDate)),
  );

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ListTodoIcon className="size-4" />
          {todosT.title}
        </CardTitle>
        <CardDescription>
          {pendingTodos.length === 0
            ? "All caught up!"
            : `${pendingTodos.length} pending${overdueTodos.length > 0 ? `, ${overdueTodos.length} overdue` : ""}`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {todos.length === 0 ? (
          <CoachState
            title="No tasks yet"
            description="Create your first task to keep track of important actions."
            action={{ label: todosT.addTask, to: href("/dashboard/todos") }}
          />
        ) : (
          <ul className="space-y-2">
            {todos.slice(0, 5).map((todo) => {
              const dueDate = todo.dueDate ? parseISO(todo.dueDate) : null;
              const isOverdue = dueDate && isPast(dueDate) && !todo.completed;
              const isDueToday = dueDate && isToday(dueDate);

              return (
                <li
                  key={todo.id}
                  className="flex items-start gap-3 rounded-md border border-border/60 p-3"
                >
                  {todo.completed ? (
                    <CheckCircle2Icon className="mt-0.5 size-4 text-emerald-600" />
                  ) : (
                    <CircleIcon className="mt-0.5 size-4 text-muted-foreground" />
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
                            ? "text-red-600"
                            : isDueToday
                              ? "text-orange-600"
                              : "text-muted-foreground"
                        }`}
                      >
                        {isOverdue
                          ? `Overdue by ${formatDistanceToNowStrict(dueDate)}`
                          : isDueToday
                            ? "Due today"
                            : `Due ${formatDistanceToNowStrict(dueDate, {
                                addSuffix: true,
                              })}`}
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
            <Link to={href("/dashboard/todos")} prefetch="intent">
              View all tasks
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function BiomarkerPanel({
  biomarkers,

  assistantSummary,
}: {
  biomarkers: PatientOverviewData["biomarkerHighlights"];

  assistantSummary: PatientOverviewData["assistantSummary"];
}) {
  const t = useTranslations().dashboard.overview;

  const summary = useMemo(
    () => composeBiomarkerSummary(biomarkers),

    [biomarkers],
  );

  const meta = useMemo(
    () => [
      {
        label:
          summary.trackedCount === 1 ? t.trackedBiomarker : t.trackedBiomarkers,

        value: String(summary.trackedCount),
      },

      {
        label: summary.flaggedCount === 1 ? t.flaggedValue : t.flaggedValues,

        value: String(summary.flaggedCount),
      },
    ],

    [
      summary.flaggedCount,

      summary.trackedCount,

      t.flaggedValue,

      t.flaggedValues,

      t.trackedBiomarker,

      t.trackedBiomarkers,
    ],
  );

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ActivityIcon className="size-4" />

          {t.biomarkerHighlights}
        </CardTitle>

        <CardDescription>{t.biomarkerHighlightsDescription}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <AssistantSummaryCard
          summary={summary.summary}
          tone={summary.tone}
          updatedAt={summary.updatedAt}
          assistantActive={assistantSummary.activeSession}
          meta={meta}
        />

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
          <ul className="space-y-3">
            {biomarkers.map((marker) => (
              <li
                key={marker.id}
                className="flex items-center justify-between rounded-md border border-border/60 p-3"
              >
                <div>
                  <p className="font-medium text-sm">{marker.biomarker}</p>

                  <p className="text-muted-foreground text-xs">
                    {t.observed} {formatBiomarkerDate(marker.observedAt)}
                  </p>
                </div>

                <div className="text-right">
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
        )}
      </CardContent>
    </Card>
  );
}

function SelfReportPanel({
  selfReports,

  assistantSummary,
}: {
  selfReports: PatientOverviewData["selfReportHighlights"];

  assistantSummary: PatientOverviewData["assistantSummary"];
}) {
  const t = useTranslations().dashboard.overview;

  const summary = useMemo(
    () => composeSelfReportSummary(selfReports),

    [selfReports],
  );

  const meta = useMemo(() => {
    const items: Array<{ label: string; value: string }> = [
      {
        label: summary.entriesCount === 1 ? t.entryLogged : t.entriesLogged,

        value: String(summary.entriesCount),
      },

      {
        label:
          summary.categoriesCount === 1
            ? t.categoryTracked
            : t.categoriesTracked,

        value: String(summary.categoriesCount),
      },
    ];

    if (summary.highSeverityCount > 0) {
      items.push({
        label:
          summary.highSeverityCount === 1
            ? t.highSeverityNote
            : t.highSeverityNotes,

        value: String(summary.highSeverityCount),
      });
    }

    return items;
  }, [
    summary.categoriesCount,

    summary.entriesCount,

    summary.highSeverityCount,

    t.categoriesTracked,

    t.categoryTracked,

    t.entriesLogged,

    t.entryLogged,

    t.highSeverityNote,

    t.highSeverityNotes,
  ]);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <NotebookPenIcon className="size-4" />

          {t.selfReportedNotes}
        </CardTitle>

        <CardDescription>{t.selfReportedNotesDescription}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <AssistantSummaryCard
          summary={summary.summary}
          tone={summary.tone}
          updatedAt={summary.updatedAt}
          assistantActive={assistantSummary.activeSession}
          meta={meta}
        />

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
          <ul className="space-y-3">
            {selfReports.map((report) => (
              <li
                key={report.id}
                className="rounded-md border border-border/60 p-3"
              >
                <div className="flex items-center justify-between gap-4">
                  <p className="font-medium text-sm">{report.category}</p>

                  <p className="text-muted-foreground text-xs">
                    {formatSelfReportRecordedDate(report.recordedAt)}
                  </p>
                </div>

                {report.symptom && (
                  <p className="mt-1 text-muted-foreground text-xs">
                    {t.symptom} {report.symptom}
                  </p>
                )}

                {report.notes && (
                  <p className="mt-2 text-sm leading-relaxed">{report.notes}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-amber-100 text-amber-900",
    processing: "bg-amber-100 text-amber-900",
    ready: "bg-emerald-100 text-emerald-900",
    failed: "bg-rose-100 text-rose-900",
    archived: "bg-muted text-muted-foreground",
  };
  const style = colors[status] ?? "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 font-medium text-xs ${style}`}
    >
      {status}
    </span>
  );
}

type CoachStateProps = {
  title: string;
  description: string;
  action?: {
    label: string;
    to: string;
  };
  children?: ReactNode;
};

function CoachState({ title, description, action, children }: CoachStateProps) {
  return (
    <div className="space-y-4 rounded-xl border border-border/60 border-dashed bg-muted/20 p-6 text-sm">
      <div className="space-y-1">
        <h3 className="font-semibold text-base text-foreground">{title}</h3>
        <p className="text-muted-foreground leading-relaxed">{description}</p>
      </div>
      {children ? <div className="space-y-3">{children}</div> : null}
      {action ? (
        <Button size="sm" className="gap-2 self-start" asChild>
          <Link to={action.to} prefetch="intent">
            {action.label}
          </Link>
        </Button>
      ) : null}
    </div>
  );
}

function OverviewSkeleton() {
  const metricPlaceholders = ["metric-a", "metric-b", "metric-c", "metric-d"];
  const panelPlaceholders = ["panel-a", "panel-b", "panel-c", "panel-d"];
  const cardPlaceholders = ["card-a", "card-b", "card-c"];
  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <motion.div {...skeletonPulse}>
            <Skeleton className="h-4 w-28" />
          </motion.div>
          <motion.div {...skeletonPulse}>
            <Skeleton className="h-8 w-72" />
          </motion.div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <motion.div {...skeletonPulse}>
            <Skeleton className="h-12" />
          </motion.div>
          <motion.div {...skeletonPulse}>
            <Skeleton className="h-12" />
          </motion.div>
          <motion.div {...skeletonPulse}>
            <Skeleton className="h-12" />
          </motion.div>
        </CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metricPlaceholders.map((key) => (
          <Card key={key}>
            <CardContent className="py-6">
              <motion.div {...skeletonPulse}>
                <Skeleton className="h-3 w-20" />
              </motion.div>
              <motion.div {...skeletonPulse}>
                <Skeleton className="mt-3 h-7 w-12" />
              </motion.div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {panelPlaceholders.map((key) => (
          <Card key={key}>
            <CardHeader>
              <motion.div {...skeletonPulse}>
                <Skeleton className="h-5 w-40" />
              </motion.div>
              <motion.div {...skeletonPulse}>
                <Skeleton className="h-4 w-52" />
              </motion.div>
            </CardHeader>
            <CardContent className="space-y-3">
              {cardPlaceholders.map((cardKey) => (
                <motion.div key={cardKey} {...skeletonPulse}>
                  <Skeleton className="h-16" />
                </motion.div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function OverviewError() {
  const t = useTranslations().dashboard.overview;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.unableToLoadDashboard}</CardTitle>
        <CardDescription>{t.unableToLoadDashboardDescription}</CardDescription>
      </CardHeader>
    </Card>
  );
}
