import {
  format,
  formatDistanceToNowStrict,
  isPast,
  isToday,
  parseISO,
} from "date-fns";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  ActivityIcon,
  ArrowRightIcon,
  BookOpenCheckIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  ChevronRightIcon,
  CircleIcon,
  FileTextIcon,
  FlaskConicalIcon,
  ListTodoIcon,
  NotebookPenIcon,
  SearchIcon,
  SparklesIcon,
  StethoscopeIcon,
} from "lucide-react";
import { type ReactNode, Suspense } from "react";
import { Await, data, href, Link, redirect } from "react-router";

import { AiTipBadge } from "~/components/patient/ai-tip-badge";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Badge } from "~/components/ui/badge";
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
  staggerItem,
} from "~/lib/motion/patterns";
import {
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
        <WorkflowIllustrations />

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
            <BiomarkerPanel biomarkers={biomarkerHighlights} />
          </MotionListItem>
        </StaggerGrid>

        <StaggerGrid
          staggerDelay={staggerDelay}
          delayChildren={0.8}
          className="grid gap-6 lg:grid-cols-2"
        >
          <MotionListItem>
            <SelfReportPanel selfReports={selfReportHighlights} />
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

type WorkflowStep = {
  title: string;
  description: string;
  icon: LucideIcon;
  badge: string;
  accent: string;
  lightAccent: string;
  iconGlow: string;
};

type AdvancedTool = {
  title: string;
  description: string;
  icon: LucideIcon;
  tag: string;
  color: {
    icon: string;
    chip: string;
    border: string;
    accent: string;
  };
  highlights: string[];
};

function WorkflowIllustrations() {
  const isMobile = useIsMobile();
  const staggerDelay = getStaggerDelay(isMobile);
  const translations =
    useTranslations().dashboard.overview.workflowIllustrations;

  const workflowSteps: WorkflowStep[] = [
    {
      title: translations.steps.uploadRecords.title,
      description: translations.steps.uploadRecords.description,
      icon: FileTextIcon,
      badge: translations.steps.uploadRecords.badge,
      accent:
        "from-amber-500/20 via-amber-500/5 to-transparent dark:from-amber-400/10 dark:via-amber-900/10",
      lightAccent: "text-amber-600 dark:text-amber-400",
      iconGlow: "bg-amber-400",
    },
    {
      title: translations.steps.seeTimeline.title,
      description: translations.steps.seeTimeline.description,
      icon: CalendarClockIcon,
      badge: translations.steps.seeTimeline.badge,
      accent:
        "from-sky-500/20 via-sky-500/5 to-transparent dark:from-sky-400/10 dark:via-sky-900/10",
      lightAccent: "text-sky-600 dark:text-sky-400",
      iconGlow: "bg-sky-400",
    },
    {
      title: translations.steps.reviewGuidelines.title,
      description: translations.steps.reviewGuidelines.description,
      icon: BookOpenCheckIcon,
      badge: translations.steps.reviewGuidelines.badge,
      accent:
        "from-emerald-500/20 via-emerald-500/5 to-transparent dark:from-emerald-400/10 dark:via-emerald-900/10",
      lightAccent: "text-emerald-600 dark:text-emerald-400",
      iconGlow: "bg-emerald-400",
    },
  ];

  const advancedTools: AdvancedTool[] = [
    {
      title: translations.advanced.tools.secondOpinion.title,
      description: translations.advanced.tools.secondOpinion.description,
      icon: StethoscopeIcon,
      tag: translations.advanced.tools.secondOpinion.tag,
      color: {
        icon: "bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-300",
        chip: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-300 dark:border-rose-800",
        border: "group-hover:border-rose-200 dark:group-hover:border-rose-800",
        accent:
          "from-rose-500/10 via-rose-500/5 to-transparent dark:from-rose-400/5 dark:via-rose-900/5",
      },
      highlights: translations.advanced.tools.secondOpinion.highlights,
    },
    {
      title: translations.advanced.tools.deepSearch.title,
      description: translations.advanced.tools.deepSearch.description,
      icon: SearchIcon,
      tag: translations.advanced.tools.deepSearch.tag,
      color: {
        icon: "bg-sky-100 text-sky-600 dark:bg-sky-900/30 dark:text-sky-300",
        chip: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-900/20 dark:text-sky-300 dark:border-sky-800",
        border: "group-hover:border-sky-200 dark:group-hover:border-sky-800",
        accent:
          "from-sky-500/10 via-sky-500/5 to-transparent dark:from-sky-400/5 dark:via-sky-900/5",
      },
      highlights: translations.advanced.tools.deepSearch.highlights,
    },
    {
      title: translations.advanced.tools.trialMatching.title,
      description: translations.advanced.tools.trialMatching.description,
      icon: FlaskConicalIcon,
      tag: translations.advanced.tools.trialMatching.tag,
      color: {
        icon: "bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-300",
        chip: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-300 dark:border-violet-800",
        border:
          "group-hover:border-violet-200 dark:group-hover:border-violet-800",
        accent:
          "from-violet-500/10 via-violet-500/5 to-transparent dark:from-violet-400/5 dark:via-violet-900/5",
      },
      highlights: translations.advanced.tools.trialMatching.highlights,
    },
  ];

  const workflowVariants = staggerContainer({
    staggerChildren: staggerDelay,
    delayChildren: 0.15,
  });

  const advancedVariants = staggerContainer({
    staggerChildren: staggerDelay,
    delayChildren: 0.25,
  });

  return (
    <FadeIn delay={0.15}>
      <section className="grid gap-6 lg:grid-cols-[1.6fr,1fr]">
        {/* Workflow Column */}
        <Card className="relative flex flex-col overflow-hidden border border-primary/10 bg-gradient-to-br from-blue-50/50 via-background to-background shadow-sm dark:from-blue-950/10">
          <div
            aria-hidden
            className="-right-12 -top-12 pointer-events-none absolute size-48 rounded-full bg-primary/5 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-0 left-0 size-40 rounded-full bg-emerald-500/5 blur-3xl"
          />

          <CardHeader className="relative pb-2">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                <SparklesIcon className="size-4" />
              </div>
              <h2 className="font-semibold text-lg tracking-tight">
                {translations.title}
              </h2>
            </div>
            <CardDescription className="max-w-xl text-balance text-base">
              {translations.description}
            </CardDescription>
          </CardHeader>

          <CardContent className="relative flex-1">
            <motion.div
              variants={workflowVariants}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
              className="grid gap-4 sm:grid-cols-3 lg:gap-6"
            >
              {workflowSteps.map((step, index) => (
                <motion.div
                  key={step.title}
                  variants={staggerItem}
                  {...hoverLift}
                  className="group relative flex flex-col"
                >
                  {/* Flow connector arrow - hidden on mobile, visible on sm+ */}
                  {index < workflowSteps.length - 1 && (
                    <div
                      aria-hidden
                      className="-right-2 -translate-y-1/2 lg:-right-3 absolute top-1/2 z-20 hidden translate-x-full sm:block"
                    >
                      <div className="flex size-6 items-center justify-center rounded-full border border-border/50 bg-background shadow-sm">
                        <ChevronRightIcon className="size-3.5 text-muted-foreground/60" />
                      </div>
                    </div>
                  )}

                  {/* Card */}
                  <div className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-border/50 bg-background/50 p-5 shadow-sm transition-all hover:border-border hover:shadow-md dark:bg-background/80">
                    <div
                      aria-hidden
                      className={`absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-500 group-hover:opacity-100 ${step.accent}`}
                    />

                    <div className="relative z-10 flex flex-1 flex-col gap-4">
                      <div className="flex items-center justify-between">
                        {/* Enhanced icon with glow effect */}
                        <div className="relative">
                          <div
                            aria-hidden
                            className={`absolute inset-0 rounded-xl opacity-0 blur-md transition-opacity duration-300 group-hover:opacity-40 ${step.iconGlow}`}
                          />
                          <div
                            className={`relative rounded-xl bg-background p-2.5 shadow-sm ring-1 ring-black/5 ring-inset dark:ring-white/5 ${step.lightAccent}`}
                          >
                            <step.icon className="size-5" aria-hidden />
                          </div>
                        </div>
                        {/* Enhanced step number badge */}
                        <div className="flex size-7 items-center justify-center rounded-full bg-primary/5 ring-1 ring-primary/10 ring-inset">
                          <span className="font-semibold text-primary/70 text-xs">
                            {index + 1}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h3 className="font-semibold text-base leading-tight">
                          {step.title}
                        </h3>
                        <p className="text-[13px] text-muted-foreground leading-relaxed">
                          {step.description}
                        </p>
                      </div>

                      <div className="mt-auto pt-2">
                        <Badge
                          variant="secondary"
                          className="bg-background/80 text-[10px] text-muted-foreground backdrop-blur-sm group-hover:bg-background/60"
                        >
                          {step.badge}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            {/* Get Started CTA */}
            <div className="mt-6 flex justify-center">
              <Button variant="outline" size="sm" className="gap-2" asChild>
                <Link to={href("/dashboard/documents")} prefetch="intent">
                  {translations.cta}
                  <ArrowRightIcon className="size-3.5" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Advanced Tools Column */}
        <Card className="flex flex-col border border-border/50 bg-gradient-to-br from-slate-50/50 via-background to-background shadow-sm dark:from-slate-900/20">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-lg tracking-tight">
                {translations.advanced.title}
              </h2>
              <Badge
                variant="outline"
                className="text-[10px] uppercase tracking-wider"
              >
                {translations.advanced.badge}
              </Badge>
            </div>
            <CardDescription className="text-base">
              {translations.advanced.description}
            </CardDescription>
          </CardHeader>

          <CardContent className="flex-1">
            <motion.div
              variants={advancedVariants}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
              className="space-y-3"
            >
              {advancedTools.map((tool) => (
                <motion.div
                  key={tool.title}
                  variants={staggerItem}
                  {...hoverLift}
                  className={`group relative overflow-hidden rounded-xl border border-border/50 bg-background/50 p-4 shadow-sm transition-all hover:shadow-md ${tool.color.border}`}
                >
                  {/* Hover gradient accent */}
                  <div
                    aria-hidden
                    className={`absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-500 group-hover:opacity-100 ${tool.color.accent}`}
                  />

                  <div className="relative z-10 flex gap-4">
                    <div
                      className={`mt-1 flex size-10 shrink-0 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-105 ${tool.color.icon}`}
                    >
                      <tool.icon className="size-5" aria-hidden />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-sm">{tool.title}</h3>
                        <Badge
                          variant="secondary"
                          className="h-5 px-1.5 font-medium text-[10px]"
                        >
                          {tool.tag}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground text-xs leading-relaxed">
                        {tool.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {tool.highlights.map((highlight) => (
                          <span
                            key={highlight}
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 font-medium text-[10px] ${tool.color.chip}`}
                          >
                            {highlight}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </CardContent>
        </Card>
      </section>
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
}: {
  biomarkers: PatientOverviewData["biomarkerHighlights"];
}) {
  const t = useTranslations().dashboard.overview;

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
}: {
  selfReports: PatientOverviewData["selfReportHighlights"];
}) {
  const t = useTranslations().dashboard.overview;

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
