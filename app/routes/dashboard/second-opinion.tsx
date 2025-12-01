import type { SecondOpinionPayload } from "@workers/second-opinion/shared";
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
import { SecondOpinionProgressCard } from "~/components/patient/second-opinion/SecondOpinionProgressCard";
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
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { resolveRequestLanguage } from "~/lib/i18n/server";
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

    let env = context.cloudflare?.env as Env | undefined;
    if (!env) {
      try {
        env = getRuntimeEnv();
      } catch (runtimeError) {
        console.error("Second opinion action missing env context", {
          hasContext: !!context,
          hasCloudflare: !!context?.cloudflare,
          error: runtimeError instanceof Error ? runtimeError.message : null,
        });
        return data<ActionData>(
          {
            success: false,
            error: "Server configuration error. Please try again.",
          },
          { status: 500 },
        );
      }
    }

    const { language: requestLanguage } = await resolveRequestLanguage(request);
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
      language: requestLanguage,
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
  const t = useTranslations().dashboard.secondOpinionPage;
  const latestAnalyses = useMemo(() => {
    const sortedAnalyses = [...analyses].sort((a, b) => {
      const aTime = a.generatedAt ? new Date(a.generatedAt).getTime() : 0;
      const bTime = b.generatedAt ? new Date(b.generatedAt).getTime() : 0;
      return bTime - aTime;
    });
    const seenGuidelines = new Set<string>();
    return sortedAnalyses.filter((analysis) => {
      if (seenGuidelines.has(analysis.guidelineId)) {
        return false;
      }
      seenGuidelines.add(analysis.guidelineId);
      return true;
    });
  }, [analyses]);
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

  const pendingJobs = secondOpinionJobs.filter((job) =>
    isGuidelineJobPending(job),
  );

  const hasPendingJobs = pendingJobs.length > 0;

  useEffect(() => {
    if (pendingJobs.length === 0) return;

    // Calculate longest running job duration
    const longestRunningJob = Math.max(
      ...pendingJobs.map(
        (job) => Date.now() - new Date(job.queuedAt).getTime(),
      ),
    );

    // Adaptive polling: 2s → 4s → 8s based on job duration
    const interval =
      longestRunningJob < 60000
        ? 2000
        : longestRunningJob < 120000
          ? 4000
          : 8000;

    const timer = setInterval(() => {
      revalidator.revalidate();
    }, interval);

    return () => clearInterval(timer);
  }, [pendingJobs, revalidator]);

  return (
    <div className="space-y-8">
      <header className="sr-only">
        <h1>{t?.title ?? "Independent Second Opinion"}</h1>
        <p>
          {t?.description ??
            "Request a candid, NCCN-informed second opinion that reviews diagnostic certainty, uncovers treatment gaps, and outlines precise next steps tailored to your case."}
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>{t?.title ?? "Independent Second Opinion"}</CardTitle>
          <CardDescription>
            {t?.description ??
              "Request a candid, NCCN-informed second opinion that reviews diagnostic certainty, uncovers treatment gaps, and outlines precise next steps tailored to your case."}
          </CardDescription>
        </CardHeader>
      </Card>

      {hasPendingJobs && (
        <div className="space-y-4">
          {pendingJobs.map((job) => (
            <SecondOpinionProgressCard
              key={job.id}
              job={job}
              guidelineId={
                job.guidelineId ??
                t?.progress?.unknownGuideline ??
                "Guideline analysis"
              }
            />
          ))}
        </div>
      )}

      {latestAnalyses.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>
              {t?.emptyTitle ?? "No guideline analyses yet"}
            </CardTitle>
            <CardDescription>
              {t?.emptyDescription ??
                "Run a guideline analysis first to unlock second opinions."}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        latestAnalyses.map((analysis) => (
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
  const t = useTranslations().dashboard.secondOpinionPage;
  const { language: uiLanguage } = useI18n();
  const opinionFetcher = useFetcher<ActionData>();
  const latestOpinion = useMemo(() => {
    const match = analysis.secondOpinions.find(
      (opinion) => (opinion.language ?? "en") === uiLanguage,
    );
    return match ?? analysis.secondOpinions[0] ?? null;
  }, [analysis.secondOpinions, uiLanguage]);
  const latestRelevantJob = useMemo(
    () =>
      jobs.find(
        (job) =>
          job.guidelineId === analysis.guidelineId &&
          job.contextHash === analysis.contextHash &&
          (job.language ?? "en") === uiLanguage,
      ) ?? null,
    [analysis.contextHash, analysis.guidelineId, jobs, uiLanguage],
  );
  const pendingJob =
    latestRelevantJob && isGuidelineJobPending(latestRelevantJob)
      ? latestRelevantJob
      : null;

  const [question, setQuestion] = useState("");
  const [clearedOpinionId, setClearedOpinionId] = useState<string | null>(null);
  const handleOpinionSubmit = useCallback(() => {
    if (latestOpinion) {
      setClearedOpinionId(latestOpinion.id);
    }
  }, [latestOpinion]);
  const lastProcessedJobRef = useRef<string | null>(null);

  useEffect(() => {
    const result = opinionFetcher.data;
    if (result?.success && result.intent === "second-opinion") {
      // Only show toast if this is a new job we haven't processed yet
      if (result.jobId && result.jobId !== lastProcessedJobRef.current) {
        lastProcessedJobRef.current = result.jobId;
        onJobQueued(result.jobId);
        const toastTitle = t?.toasts.queuedTitle ?? "Second opinion requested";
        const template =
          t?.toasts.queuedDescriptionTemplate ??
          "{guideline} will refresh in a few minutes.";
        const description = template.replace(
          "{guideline}",
          analysis.guidelineId,
        );
        toast.success(toastTitle, { description });
        setQuestion("");
      }
    } else if (result?.success === false && opinionFetcher.state === "idle") {
      // Only show error when fetcher has finished loading
      const errorTitle =
        t?.toasts.errorTitle ?? "Unable to queue second opinion";
      toast.error(errorTitle, {
        description: result.error,
      });
      setClearedOpinionId(null);
    }
  }, [
    analysis.guidelineId,
    onJobQueued,
    opinionFetcher.data,
    opinionFetcher.state,
    t?.toasts?.queuedTitle,
    t?.toasts?.queuedDescriptionTemplate,
    t?.toasts?.errorTitle,
  ]);

  useEffect(() => {
    if (!clearedOpinionId) return;
    if (!latestOpinion) return;
    if (latestOpinion.id !== clearedOpinionId) {
      setClearedOpinionId(null);
      return;
    }
    if (latestRelevantJob && latestRelevantJob.status === "failed") {
      setClearedOpinionId(null);
    }
  }, [clearedOpinionId, latestOpinion, latestRelevantJob]);

  const hasPendingJob = Boolean(pendingJob);
  const isClearingOpinion = Boolean(
    clearedOpinionId && latestOpinion && clearedOpinionId === latestOpinion.id,
  );
  const isRefreshingOpinion = hasPendingJob || isClearingOpinion;
  const shouldShowOpinion = Boolean(latestOpinion) && !isRefreshingOpinion;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="font-semibold text-xl">
              {analysis.guidelineId}
            </CardTitle>
            <CardDescription>
              {(() => {
                const time = formatRelative(analysis.generatedAt);
                const template =
                  t?.section.latestAnalysisTemplate ?? "Latest analysis {time}";
                return template.replace("{time}", time);
              })()}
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
              {t?.section.summaryHeading ?? "Guideline Summary"}
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {analysis.executiveSummary}
            </p>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <h3 className="mb-3 font-semibold text-sm">
              {t?.section.defaultQuestionsHeading ??
                "Default Clinical Questions"}
            </h3>
            <div className="space-y-2 rounded-lg border bg-muted/30 p-4">
              <p className="text-muted-foreground text-xs leading-relaxed">
                {t?.section.defaultQuestionsIntro ??
                  "Our comprehensive second opinion automatically addresses:"}
              </p>
              <ul className="ml-4 list-disc space-y-1.5 text-muted-foreground text-xs">
                <li>
                  <span className="font-medium text-foreground">
                    {t?.section.defaultQuestionsItems.diagnostic.title ??
                      "Diagnostic certainty:"}
                  </span>{" "}
                  {t?.section.defaultQuestionsItems.diagnostic.description ??
                    "Are there gaps in the diagnostic workup or additional tests that should be considered?"}
                </li>
                <li>
                  <span className="font-medium text-foreground">
                    {t?.section.defaultQuestionsItems.treatment.title ??
                      "Treatment alignment:"}
                  </span>{" "}
                  {t?.section.defaultQuestionsItems.treatment.description ??
                    "Does the current treatment plan align with the latest NCCN guidelines and clinical evidence?"}
                </li>
                <li>
                  <span className="font-medium text-foreground">
                    {t?.section.defaultQuestionsItems.alternatives.title ??
                      "Alternative options:"}
                  </span>{" "}
                  {t?.section.defaultQuestionsItems.alternatives.description ??
                    "Are there other guideline-recommended therapies or clinical trials that should be explored?"}
                </li>
                <li>
                  <span className="font-medium text-foreground">
                    {t?.section.defaultQuestionsItems.biomarkers.title ??
                      "Biomarker-driven opportunities:"}
                  </span>{" "}
                  {t?.section.defaultQuestionsItems.biomarkers.description ??
                    "Based on available biomarkers, are there targeted therapies or precision medicine approaches to consider?"}
                </li>
                <li>
                  <span className="font-medium text-foreground">
                    {t?.section.defaultQuestionsItems.gaps.title ??
                      "Critical gaps:"}
                  </span>{" "}
                  {t?.section.defaultQuestionsItems.gaps.description ??
                    "What are the most important next steps or information gaps that need to be addressed?"}
                </li>
              </ul>
            </div>
          </div>

          <opinionFetcher.Form
            method="post"
            className="space-y-4"
            onSubmit={handleOpinionSubmit}
          >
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

            <details className="group">
              <summary className="cursor-pointer text-muted-foreground text-sm hover:text-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="text-xs">▸</span>
                  <span className="group-open:hidden">
                    Add a specific focus question (optional)
                  </span>
                  <span className="hidden group-open:inline">
                    Add a specific focus question (optional)
                  </span>
                </span>
              </summary>

              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    className="font-medium text-foreground text-sm"
                    htmlFor={`question-${analysis.id}`}
                  >
                    {t?.form.questionLabel ?? "Your specific question"}
                  </label>
                  <span className="text-muted-foreground text-xs">
                    {(
                      t?.form.counterTemplate ?? "{count} / 500 characters"
                    ).replace("{count}", String(question.length))}
                  </span>
                </div>

                <Textarea
                  id={`question-${analysis.id}`}
                  name="question"
                  value={question}
                  onChange={(event) =>
                    setQuestion(event.target.value.slice(0, 500))
                  }
                  placeholder={
                    t?.form.placeholder ??
                    "e.g. Should we consider switching to combination therapy given the recent scan results?"
                  }
                  rows={3}
                  className="resize-none"
                />

                <p className="text-muted-foreground text-xs">
                  {t?.form.helper ??
                    "This will be addressed in addition to the default clinical questions above."}
                </p>
              </div>
            </details>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="submit"
                disabled={opinionFetcher.state !== "idle" || !!pendingJob}
                className="w-full sm:w-auto"
              >
                {pendingJob
                  ? (t?.form.submitQueuedLabel ?? "Queued")
                  : (t?.form.submitLabel ?? "Request Second Opinion")}
              </Button>
              {pendingJob && (
                <p className="text-muted-foreground text-xs">
                  {t?.form.queuedHelper ??
                    "We'll send a notification once the report is ready (typically 2-5 minutes)."}
                </p>
              )}
            </div>
          </opinionFetcher.Form>
        </div>

        {shouldShowOpinion && latestOpinion ? (
          <SecondOpinionDisplay
            opinion={latestOpinion}
            guidelineId={analysis.guidelineId}
          />
        ) : isRefreshingOpinion ? (
          <div className="rounded-lg border border-dashed bg-muted/30 p-4">
            <p className="font-semibold text-sm">
              {t?.section.inProgressTitle ?? "Second Opinion in Progress"}
            </p>
            <p className="text-muted-foreground text-sm">
              {t?.section.inProgressDescriptionFallback ??
                "Processing your second opinion..."}
            </p>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            {t?.list.noOpinionYet ??
              "No second opinion generated yet for this guideline."}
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

  const report = normalizeSecondOpinionReport(opinion.report);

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
          <TabsList className="flex w-full flex-wrap gap-2 overflow-x-auto">
            <TabsTrigger
              value="overview"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              Overview
            </TabsTrigger>
            <TabsTrigger
              value="diagnosis"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              Diagnosis
            </TabsTrigger>
            <TabsTrigger
              value="treatment"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              Treatment
            </TabsTrigger>
            <TabsTrigger
              value="critical"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              Critical
            </TabsTrigger>
            <TabsTrigger
              value="actions"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              Actions
            </TabsTrigger>
            <TabsTrigger
              value="candid"
              className="min-w-[140px] whitespace-normal text-xs sm:text-sm"
            >
              Candid
            </TabsTrigger>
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

function normalizeSecondOpinionReport(
  report: SecondOpinionPayload | null,
): SecondOpinionPayload {
  const fallback = createFallbackSecondOpinionReport();
  if (!report) {
    return fallback;
  }

  return {
    executiveSummary: report.executiveSummary ?? fallback.executiveSummary,
    overallConfidence: report.overallConfidence ?? fallback.overallConfidence,
    diagnosticCertainty: {
      assessment:
        report.diagnosticCertainty?.assessment ??
        fallback.diagnosticCertainty.assessment,
      confidence:
        report.diagnosticCertainty?.confidence ??
        fallback.diagnosticCertainty.confidence,
      explanation:
        report.diagnosticCertainty?.explanation ??
        fallback.diagnosticCertainty.explanation,
      differentialDiagnoses:
        report.diagnosticCertainty?.differentialDiagnoses ?? [],
      recommendedTests: report.diagnosticCertainty?.recommendedTests ?? [],
      diagnosticQuality:
        report.diagnosticCertainty?.diagnosticQuality ??
        fallback.diagnosticCertainty.diagnosticQuality,
    },
    treatmentReview: {
      currentApproachAssessment:
        report.treatmentReview?.currentApproachAssessment ??
        fallback.treatmentReview.currentApproachAssessment,
      alignmentWithStandards:
        report.treatmentReview?.alignmentWithStandards ??
        fallback.treatmentReview.alignmentWithStandards,
      alternativeOptions: report.treatmentReview?.alternativeOptions ?? [],
      clinicalTrialMatching:
        report.treatmentReview?.clinicalTrialMatching ?? [],
      emergingTherapies: report.treatmentReview?.emergingTherapies ?? [],
    },
    gapsIdentified: report.gapsIdentified ?? [],
    redFlags: report.redFlags ?? [],
    questionsForOncologist: report.questionsForOncologist ?? [],
    patientActions: report.patientActions ?? [],
    candidAssessment: report.candidAssessment ?? fallback.candidAssessment,
    keyTakeaways: report.keyTakeaways ?? [],
  };
}

function createFallbackSecondOpinionReport(): SecondOpinionPayload {
  return {
    executiveSummary:
      "This second opinion could not load complete details. Please re-run the analysis if you need refreshed insights.",
    overallConfidence: "moderate",
    diagnosticCertainty: {
      assessment: "needs_verification",
      confidence: "moderate",
      explanation:
        "Diagnostic certainty details were unavailable in this report.",
      differentialDiagnoses: [],
      recommendedTests: [],
      diagnosticQuality: "No diagnostic quality notes were provided.",
    },
    treatmentReview: {
      currentApproachAssessment:
        "Treatment assessment details were missing from this report.",
      alignmentWithStandards: "Alignment with standards was not provided.",
      alternativeOptions: [],
      clinicalTrialMatching: [],
      emergingTherapies: [],
    },
    gapsIdentified: [],
    redFlags: [],
    questionsForOncologist: [],
    patientActions: [],
    candidAssessment: "Candid assessment not available.",
    keyTakeaways: [],
  };
}

function SecondOpinionJobTable({ jobs }: { jobs: GuidelineJobView[] }) {
  const t = useTranslations().dashboard.secondOpinionPage;
  if (jobs.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t?.jobs.title ?? "Recent Second Opinion Jobs"}</CardTitle>
        <CardDescription>
          {t?.jobs.description ?? "Processing history for the last 10 requests"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  {t?.jobs.columns.guideline ?? "Guideline"}
                </TableHead>
                <TableHead>{t?.jobs.columns.status ?? "Status"}</TableHead>
                <TableHead>{t?.jobs.columns.attempts ?? "Attempts"}</TableHead>
                <TableHead>{t?.jobs.columns.queued ?? "Queued"}</TableHead>
                <TableHead>
                  {t?.jobs.columns.completed ?? "Completed"}
                </TableHead>
                <TableHead>{t?.jobs.columns.error ?? "Error"}</TableHead>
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
                    {formatJobErrorMessage(job)}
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

function formatJobErrorMessage(job: GuidelineJobView) {
  if (!job.lastError) return "—";
  if (job.status === "failed") {
    return "We couldn't finish this request. Please try again.";
  }
  if (job.status === "processing" || job.status === "queued") {
    return "Retrying automatically...";
  }
  return "—";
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
