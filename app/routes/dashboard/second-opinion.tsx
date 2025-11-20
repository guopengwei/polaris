import { getRuntimeEnv } from "@workers/shared/bindings";
import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { BookOpenCheckIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  redirect,
  useFetcher,
  useLoaderData,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";

import { ActionPlanTab } from "~/components/second-opinion/ActionPlanTab";
import { CandidAssessmentTab } from "~/components/second-opinion/CandidAssessmentTab";
import { CriticalIssuesTab } from "~/components/second-opinion/CriticalIssuesTab";
import { DiagnosticReviewTab } from "~/components/second-opinion/DiagnosticReviewTab";
import { ExecutiveSummaryTab } from "~/components/second-opinion/ExecutiveSummaryTab";
import { TreatmentOptionsTab } from "~/components/second-opinion/TreatmentOptionsTab";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Textarea } from "~/components/ui/textarea";
import { isPatientRole } from "~/lib/constants/roles";
import {
  fetchGuidelineAnalyses,
  fetchGuidelineJobs,
  type GuidelineAnalysisView,
  type GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import { scheduleSecondOpinionJob } from "~/lib/services/second-opinion-worker.server";
import { requireUser } from "~/middlewares/auth-guard";

type LoaderData = {
  patient: { name: string | null };
  analyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
};

type ActionData =
  | {
      success: true;
      intent: "second-opinion";
      guidelineId: string;
      jobId?: string;
    }
  | {
      success: false;
      intent?: string;
      error: string;
    };

type RouteLoaderContext = {
  cloudflare: {
    env: Env;
  };
};

const ROUTE_PATH = "/dashboard/second-opinion" as const;

export const meta: MetaFunction = () => [{ title: "Second Opinion" }];

export const handle = {
  breadcrumb: () => ({
    label: "Second Opinion",
    to: ROUTE_PATH,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }

  const [analyses, jobs] = await Promise.all([
    fetchGuidelineAnalyses(user.id),
    fetchGuidelineJobs(user.id),
  ]);

  return data<LoaderData>({
    patient: { name: user.name ?? null },
    analyses,
    jobs,
  });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & { context: RouteLoaderContext }) {
  try {
    const { user } = await requireUser(request.headers);
    if (!isPatientRole(user.role)) {
      throw redirect("/dashboard/caregiver");
    }

    if (!context?.cloudflare?.env) {
      console.error("Second opinion action missing env context", {
        hasContext: !!context,
        hasCloudflare: !!context?.cloudflare,
      });
      return data<ActionData>(
        {
          success: false,
          error: "Server configuration error. Please try again.",
        },
        { status: 500 },
      );
    }

    const env = getRuntimeEnv();
    const formData = await request.formData();
    const intent = formData.get("intent");
    if (intent !== "second-opinion") {
      return data<ActionData>(
        { success: false, error: "unknown_intent" },
        { status: 400 },
      );
    }

    const guidelineId = parseString(formData.get("guidelineId"));
    if (!guidelineId) {
      return data<ActionData>(
        { success: false, intent, error: "missing_guideline" },
        { status: 400 },
      );
    }

    const contextHash = parseString(formData.get("contextHash"));
    if (!contextHash) {
      return data<ActionData>(
        {
          success: false,
          intent,
          error: "missing_analysis_context",
        },
        { status: 400 },
      );
    }

    const question = parseString(formData.get("question"));
    const questions = question ? [question] : undefined;

    const job = await scheduleSecondOpinionJob(env, {
      patientId: user.id,
      guidelineId,
      contextHash,
      questions,
      force: formData.get("force") === "1",
    });

    return data<ActionData>({
      success: true,
      intent,
      guidelineId,
      jobId: job.jobId,
    });
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    console.error("Second opinion action error", error);
    return data<ActionData>(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
      },
      { status: 500 },
    );
  }
}

export default function SecondOpinionPage() {
  const { analyses, jobs } = useLoaderData<typeof loader>();
  const revalidator = useRevalidator();
  const jobAcksRef = useRef<Set<string>>(new Set());
  const notifyJobQueued = useCallback(
    (jobId?: string | null) => {
      if (!jobId) return;
      if (jobAcksRef.current.has(jobId)) return;
      jobAcksRef.current.add(jobId);
      revalidator.revalidate();
    },
    [revalidator],
  );

  const secondOpinionJobs = useMemo(
    () => jobs.filter((job) => job.type === "second-opinion"),
    [jobs],
  );

  const hasPendingJobs = secondOpinionJobs.some((job) =>
    isGuidelineJobPending(job),
  );

  useEffect(() => {
    if (!hasPendingJobs) return;
    const interval = setInterval(() => {
      revalidator.revalidate();
    }, 4000);
    return () => clearInterval(interval);
  }, [hasPendingJobs, revalidator]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-semibold text-3xl tracking-tight">
          Independent Second Opinion
        </h1>
        <p className="mt-2 max-w-3xl text-muted-foreground text-sm">
          Request a candid, NCCN-informed second opinion that reviews diagnostic
          certainty, uncovers treatment gaps, and outlines precise next steps
          tailored to your case.
        </p>
      </header>

      {analyses.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No guideline analyses yet</CardTitle>
            <CardDescription>
              Run a guideline analysis first to unlock second opinions.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        analyses.map((analysis) => (
          <SecondOpinionSection
            key={analysis.id}
            analysis={analysis}
            jobs={secondOpinionJobs}
            onJobQueued={notifyJobQueued}
          />
        ))
      )}

      {secondOpinionJobs.length > 0 && (
        <SecondOpinionJobTable jobs={secondOpinionJobs} />
      )}
    </div>
  );
}

function SecondOpinionSection({
  analysis,
  jobs,
  onJobQueued,
}: {
  analysis: GuidelineAnalysisView;
  jobs: GuidelineJobView[];
  onJobQueued: (jobId?: string | null) => void;
}) {
  const opinionFetcher = useFetcher<ActionData>();
  const pendingJob = useMemo(
    () =>
      jobs.find(
        (job) =>
          job.guidelineId === analysis.guidelineId &&
          job.contextHash === analysis.contextHash &&
          isGuidelineJobPending(job),
      ),
    [analysis.contextHash, analysis.guidelineId, jobs],
  );

  const [question, setQuestion] = useState("");

  useEffect(() => {
    const result = opinionFetcher.data;
    if (result?.success && result.intent === "second-opinion") {
      if (result.jobId) {
        onJobQueued(result.jobId);
      }
      toast.success("Second opinion requested", {
        description: `${analysis.guidelineId} will refresh in a few minutes.`,
      });
      setQuestion("");
    } else if (result?.success === false) {
      toast.error("Unable to queue second opinion", {
        description: result.error,
      });
    }
  }, [analysis.guidelineId, onJobQueued, opinionFetcher.data]);

  const latestOpinion = analysis.secondOpinions[0] ?? null;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="font-semibold text-xl">
              {analysis.guidelineId}
            </CardTitle>
            <CardDescription>
              Latest analysis {formatRelative(analysis.generatedAt)}
            </CardDescription>
          </div>
          {pendingJob && (
            <Badge variant="outline" className="text-xs">
              {formatGuidelineJobStatus(pendingJob)}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {analysis.executiveSummary && (
          <div>
            <h3 className="mb-2 flex items-center gap-2 font-semibold text-sm">
              <BookOpenCheckIcon className="size-4 text-sky-600" />
              Guideline Summary
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {analysis.executiveSummary}
            </p>
          </div>
        )}

        <opinionFetcher.Form method="post" className="space-y-4">
          <input type="hidden" name="intent" value="second-opinion" />
          <input
            type="hidden"
            name="guidelineId"
            value={analysis.guidelineId}
          />
          <input
            type="hidden"
            name="contextHash"
            value={analysis.contextHash}
          />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                className="font-medium text-foreground text-sm"
                htmlFor={`question-${analysis.id}`}
              >
                Optional focus question
              </label>
              <span className="text-muted-foreground text-xs">
                {question.length} / 500 characters
              </span>
            </div>

            <Textarea
              id={`question-${analysis.id}`}
              name="question"
              value={question}
              onChange={(event) =>
                setQuestion(event.target.value.slice(0, 500))
              }
              placeholder="e.g. Are there biomarker-driven trials we should prioritize? Should we consider second-line therapy given recent progression?"
              rows={3}
              className="resize-none"
            />

            <p className="text-muted-foreground text-xs">
              Ask a specific question to focus the second opinion, or leave
              blank for a comprehensive review based on default clinical
              questions.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              type="submit"
              disabled={opinionFetcher.state !== "idle" || !!pendingJob}
              className="w-full sm:w-auto"
            >
              {pendingJob ? "Queued" : "Request Second Opinion"}
            </Button>
            {pendingJob && (
              <p className="text-muted-foreground text-xs">
                We&apos;ll send a notification once the report is ready
                (typically 2-5 minutes).
              </p>
            )}
          </div>
        </opinionFetcher.Form>

        {latestOpinion ? (
          <SecondOpinionDisplay
            opinion={latestOpinion}
            guidelineId={analysis.guidelineId}
          />
        ) : (
          <p className="text-muted-foreground text-sm">
            No second opinion generated yet for this guideline.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function SecondOpinionDisplay({
  opinion,
  guidelineId,
}: {
  opinion: GuidelineAnalysisView["secondOpinions"][number];
  guidelineId: string;
}) {
  const [activeTab, setActiveTab] = useState("overview");

  if (!opinion.report) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Second Opinion</CardTitle>
          <CardDescription>Report data unavailable.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const report = opinion.report;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Independent Second Opinion</CardTitle>
        <CardDescription>
          {guidelineId} • Generated {formatRelative(opinion.generatedAt)}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value)}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="diagnosis">Diagnosis</TabsTrigger>
            <TabsTrigger value="treatment">Treatment</TabsTrigger>
            <TabsTrigger value="critical">Critical</TabsTrigger>
            <TabsTrigger value="actions">Actions</TabsTrigger>
            <TabsTrigger value="candid">Candid</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <ExecutiveSummaryTab
              report={report}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          </TabsContent>

          <TabsContent value="diagnosis">
            <DiagnosticReviewTab report={report} />
          </TabsContent>

          <TabsContent value="treatment">
            <TreatmentOptionsTab report={report} />
          </TabsContent>

          <TabsContent value="critical">
            <CriticalIssuesTab report={report} />
          </TabsContent>

          <TabsContent value="actions">
            <ActionPlanTab report={report} />
          </TabsContent>

          <TabsContent value="candid">
            <CandidAssessmentTab report={report} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function SecondOpinionJobTable({ jobs }: { jobs: GuidelineJobView[] }) {
  if (jobs.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Second Opinion Jobs</CardTitle>
        <CardDescription>
          Processing history for the last 10 requests
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Guideline</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Attempts</TableHead>
                <TableHead>Queued</TableHead>
                <TableHead>Completed</TableHead>
                <TableHead>Error</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.slice(0, 10).map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="text-xs">
                    {job.guidelineId ?? "—"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {formatGuidelineJobStatus(job)}
                  </TableCell>
                  <TableCell className="text-xs">{job.attempts}</TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {formatDate(job.queuedAt)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {job.completedAt ? formatRelative(job.completedAt) : "—"}
                  </TableCell>
                  <TableCell className="text-destructive/70 text-xs">
                    {job.lastError ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function parseString(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function isGuidelineJobPending(job: GuidelineJobView | null | undefined) {
  if (!job) return false;
  return job.status === "queued" || job.status === "processing";
}

function formatGuidelineJobStatus(job: GuidelineJobView) {
  if (job.status === "completed") return "Completed";
  if (job.status === "failed") return "Failed";
  if (job.status === "processing") return "Processing";
  if (job.status === "queued") return "Queued";
  return job.status;
}

function formatDate(value: string | null) {
  if (!value) return "—";
  try {
    return format(parseISO(value), "PP p");
  } catch {
    return value;
  }
}

function formatRelative(date: string | Date | number | null | undefined) {
  if (!date) {
    return "unknown";
  }
  try {
    const parsed =
      typeof date === "string"
        ? parseISO(date)
        : date instanceof Date
          ? date
          : new Date(date);
    return formatDistanceToNowStrict(parsed, { addSuffix: true });
  } catch {
    return "unknown";
  }
}
