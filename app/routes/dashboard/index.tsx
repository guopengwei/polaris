import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { motion } from "framer-motion";
import {
  ActivityIcon,
  CalendarClockIcon,
  FileTextIcon,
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
import { Skeleton } from "~/components/ui/skeleton";
import { isPatientRole } from "~/lib/constants/roles";
import { FadeIn, MotionListItem, StaggerGrid } from "~/lib/motion";
import {
  fadeInUp,
  hoverLift,
  skeletonPulse,
  staggerItem,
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
  breadcrumb: () => ({ label: "Overview", to: href("/dashboard") }),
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
  } = overview;

  const displayName = patient.preferredName || patient.name || "there";

  return (
    <div className="space-y-8">
      <HeroSection
        name={displayName}
        metrics={metrics}
        assistantSummary={assistantSummary}
      />

      <MetricCards metrics={metrics} />

      <StaggerGrid
        staggerDelay={0.15}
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
        staggerDelay={0.15}
        delayChildren={0.7}
        className="grid gap-6 lg:grid-cols-2"
      >
        <MotionListItem>
          <BiomarkerPanel
            biomarkers={biomarkerHighlights}
            assistantSummary={assistantSummary}
          />
        </MotionListItem>
        <MotionListItem>
          <SelfReportPanel
            selfReports={selfReportHighlights}
            assistantSummary={assistantSummary}
          />
        </MotionListItem>
      </StaggerGrid>
    </div>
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
  const pendingText = metrics.pendingDocuments === 1 ? "document" : "documents";

  return (
    <FadeIn delay={0.1}>
      <Card className="border border-primary/30 bg-gradient-to-r from-primary/10 via-background to-background shadow-md">
        <CardHeader>
          <CardDescription className="font-semibold text-primary text-xs uppercase tracking-wide">
            Welcome back
          </CardDescription>
          <CardTitle className="text-2xl sm:text-3xl">
            {`Hi, ${name}. Here's your current health summary.`}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <motion.div {...fadeInUp({ delay: 0.2 })}>
            <p className="text-muted-foreground text-sm">Pending reviews</p>
            <p className="font-semibold text-xl">
              {metrics.pendingDocuments} {pendingText}
            </p>
          </motion.div>
          <motion.div {...fadeInUp({ delay: 0.3 })}>
            <p className="text-muted-foreground text-sm">Upcoming events</p>
            <p className="font-semibold text-xl">
              {metrics.upcomingEvents || "None"}
            </p>
          </motion.div>
          <motion.div {...fadeInUp({ delay: 0.4 })}>
            <p className="text-muted-foreground text-sm">Assistant status</p>
            <p className="font-semibold text-xl">
              {assistantSummary.activeSession ? "Ready" : "Waking up"}
            </p>
          </motion.div>
        </CardContent>
      </Card>
    </FadeIn>
  );
}

function MetricCards({ metrics }: { metrics: PatientOverviewData["metrics"] }) {
  const items = [
    {
      label: "Total documents",
      value: metrics.totalDocuments,
      icon: FileTextIcon,
    },
    {
      label: "Timeline events tracked",
      value: metrics.timelineEventsTracked,
      icon: CalendarClockIcon,
    },
    {
      label: "Biomarkers tracked",
      value: metrics.trackedBiomarkers,
      icon: ActivityIcon,
    },
    {
      label: "Self Reports This Week",
      value: metrics.selfReportsThisWeek,
      icon: NotebookPenIcon,
    },
  ];

  return (
    <StaggerGrid
      staggerDelay={0.1}
      delayChildren={0.2}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {items.map((item) => (
        <MotionListItem key={item.label}>
          <motion.div {...hoverLift} className="h-full">
            <Card className="h-full bg-card/60">
              <CardContent className="flex items-center justify-between gap-3 py-6">
                <div>
                  <p className="text-muted-foreground text-xs uppercase tracking-wide">
                    {item.label}
                  </p>
                  <p className="mt-2 font-semibold text-2xl">{item.value}</p>
                </div>
                <item.icon
                  className="size-5 text-muted-foreground"
                  aria-hidden
                />
              </CardContent>
            </Card>
          </motion.div>
        </MotionListItem>
      ))}
    </StaggerGrid>
  );
}

function RecentDocumentsPanel({
  documents,
}: {
  documents: PatientOverviewData["recentDocuments"];
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <FileTextIcon className="size-4" />
          Latest documents
        </CardTitle>
        <CardDescription>
          Your most recently added documents and their status.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {documents.length === 0 ? (
          <CoachState
            title="Build Your Health Record"
            description="Start by uploading your first medical record. Polaris will automatically organize it and generate summaries and timeline entries for you."
            action={{
              label: "Upload document",
              to: href("/dashboard/documents"),
            }}
          >
            <AiTipBadge>
              Polaris auto-extracts diagnoses, medications, and biomarkers so
              they appear across the hub within seconds.
            </AiTipBadge>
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
                    {doc.title || doc.documentType || "Untitled document"}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    Uploaded{" "}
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
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarClockIcon className="size-4" />
          Recent timeline events
        </CardTitle>
        <CardDescription>
          Key milestones and activities from your health journey.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {events.length === 0 ? (
          <CoachState
            title="Your Health Timeline Starts Here"
            description="As you add documents, key milestones will appear automatically. You can also add your own events, like appointments or treatments."
            action={{ label: "Open timeline", to: href("/dashboard/timeline") }}
          >
            <WorkspaceActionCard
              title="Need a visit brief?"
              description="Start a timeline entry to generate a printable summary for your next appointment."
              cta={{
                label: "Create timeline entry",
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

function BiomarkerPanel({
  biomarkers,
  assistantSummary,
}: {
  biomarkers: PatientOverviewData["biomarkerHighlights"];
  assistantSummary: PatientOverviewData["assistantSummary"];
}) {
  const summary = useMemo(
    () => composeBiomarkerSummary(biomarkers),
    [biomarkers],
  );

  const meta = useMemo(
    () => [
      {
        label:
          summary.trackedCount === 1
            ? "tracked biomarker"
            : "tracked biomarkers",
        value: String(summary.trackedCount),
      },
      {
        label: summary.flaggedCount === 1 ? "flagged value" : "flagged values",
        value: String(summary.flaggedCount),
      },
    ],
    [summary.flaggedCount, summary.trackedCount],
  );

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ActivityIcon className="size-4" />
          Biomarker highlights
        </CardTitle>
        <CardDescription>
          Your latest lab results and AI-powered insights.
        </CardDescription>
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
            title="Track your first biomarker"
            description="Log a recent lab result to track trends and get AI-powered alerts on important changes."
            action={{
              label: "Log biomarker",
              to: href("/dashboard/biomarkers"),
            }}
          >
            <AiTipBadge tone="warning">
              Bring baseline labs from the last 90 days—Polaris will highlight
              out-of-range values instantly.
            </AiTipBadge>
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
                    Observed {formatBiomarkerDate(marker.observedAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`font-semibold ${marker.isFlagged ? "text-destructive" : ""}`}
                  >
                    {marker.value} {marker.unit}
                  </p>
                  {(marker.referenceMin || marker.referenceMax) && (
                    <p className="text-muted-foreground text-xs">
                      Range {marker.referenceMin ?? "-"}–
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
  const summary = useMemo(
    () => composeSelfReportSummary(selfReports),
    [selfReports],
  );

  const meta = useMemo(() => {
    const items: Array<{ label: string; value: string }> = [
      {
        label: summary.entriesCount === 1 ? "entry logged" : "entries logged",
        value: String(summary.entriesCount),
      },
      {
        label:
          summary.categoriesCount === 1
            ? "category tracked"
            : "categories tracked",
        value: String(summary.categoriesCount),
      },
    ];
    if (summary.highSeverityCount > 0) {
      items.push({
        label:
          summary.highSeverityCount === 1
            ? "high severity note"
            : "high severity notes",
        value: String(summary.highSeverityCount),
      });
    }
    return items;
  }, [
    summary.categoriesCount,
    summary.entriesCount,
    summary.highSeverityCount,
  ]);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <NotebookPenIcon className="size-4" />
          Self-reported notes
        </CardTitle>
        <CardDescription>
          Your recent symptom entries and notes.
        </CardDescription>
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
            title="Capture how you’re feeling"
            description="Short daily notes help your care team see what’s working. Start with symptoms, mood, or medication effects."
            action={{
              label: "Add self report",
              to: href("/dashboard/self-reports"),
            }}
          >
            <AiTipBadge tone="success">
              Sharing a pattern with your support team? Tag your note so they
              receive the update in their briefing.
            </AiTipBadge>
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
                    Symptom: {report.symptom}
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
  return (
    <Card>
      <CardHeader>
        <CardTitle>Unable to load dashboard</CardTitle>
        <CardDescription>
          Please refresh the page or try again in a few moments.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
