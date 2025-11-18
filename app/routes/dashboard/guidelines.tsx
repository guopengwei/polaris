import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { desc, eq } from "drizzle-orm";
import {
  BookOpenCheckIcon,
  CheckCircle2Icon,
  GraduationCapIcon,
  LightbulbIcon,
  SparklesIcon,
  XCircleIcon,
} from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Separator } from "~/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { Textarea } from "~/components/ui/textarea";
import { isPatientRole } from "~/lib/constants/roles";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  secondOpinionReports,
  userGuidelineSelections,
} from "~/lib/database/schema";
import {
  enqueueGuidelineJob,
  waitForGuidelineJob,
} from "~/lib/services/guideline-queue.server";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import { requireUser } from "~/middlewares/auth-guard";

import nccnGuidelines from "../../../config/nccn.json";

type LoaderData = {
  patient: { name: string | null };
  selectedGuidelineId: string | null;
  currentAnalysis: GuidelineAnalysisView | null;
  allAnalyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
};

type ActionData =
  | {
      success: true;
      intent: "get-suggestions";
      recommendations: GuidelineRecommendation[];
      jobId?: string;
    }
  | {
      success: true;
      intent: "select-guideline";
      guidelineId: string;
    }
  | {
      success: true;
      intent: "run-analysis";
      guidelineId: string;
      jobId?: string;
    }
  | {
      success: true;
      intent: "second-opinion";
      guidelineId: string;
      analysisRunId?: string;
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

type GuidelineRecommendation = {
  guidelineId: string;
  rationale: string;
  confidence: number;
};

type GuidelineAnalysisView = {
  id: string;
  guidelineId: string;
  summary: string | null;
  overallAssessment: string | null;
  complianceScore: number | null;
  recommendations: string[];
  gaps: string[];
  education: string[];
  status: string;
  currentStage: string | null;
  generatedAt: string | null;
  secondOpinions: SecondOpinionView[];
};

type SecondOpinionView = {
  id: string;
  report: SecondOpinionPayload | null;
  questions: string[];
  generatedAt: string | null;
};

type GuidelineSections = {
  overallAssessment?: string;
  complianceScore?: number;
  recommendations?: string[];
  gaps?: string[];
  education?: string[];
};

type SecondOpinionPayload = {
  overview: string;
  keyFindings: string[];
  concerns: string[];
  recommendedActions: string[];
  questionsForOncologist: string[];
};

type GuidelineJobType = "recommendation" | "analysis" | "second-opinion";

type GuidelineJobView = {
  id: string;
  type: GuidelineJobType;
  guidelineId: string | null;
  contextHash: string | null;
  questionHash: string | null;
  status: "queued" | "processing" | "completed" | "failed";
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  payload: Record<string, unknown> | null;
  result: unknown | null;
  queuedAt: string;
  startedAt: string | null;
  completedAt: string | null;
};

const GUIDELINES_ROUTE = "/dashboard/guidelines" as const;
const DEFAULT_SECOND_OPINION_HASH = "default";

export const meta: MetaFunction = () => [{ title: "Guideline Analysis" }];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.guidelines.breadcrumb"),
    to: GUIDELINES_ROUTE,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }

  // Get user's selected guideline
  const selection = await db
    .select()
    .from(userGuidelineSelections)
    .where(eq(userGuidelineSelections.patientId, user.id))
    .limit(1);

  const selectedGuidelineId = selection[0]?.selectedGuidelineId ?? null;

  // Get all analyses
  const allAnalyses = await fetchGuidelineAnalyses(user.id);
  const jobs = await fetchGuidelineJobs(user.id);

  // Get current analysis for selected guideline
  const currentAnalysis = selectedGuidelineId
    ? (allAnalyses.find((a) => a.guidelineId === selectedGuidelineId) ?? null)
    : null;

  return data<LoaderData>({
    patient: { name: user.name ?? null },
    selectedGuidelineId,
    currentAnalysis,
    allAnalyses,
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

    // Defensive check for context
    if (!context?.cloudflare?.env) {
      console.error("Guidelines action: context.cloudflare.env is missing", {
        hasContext: !!context,
        hasCloudflare: !!context?.cloudflare,
        url: request.url,
        method: request.method,
      });
      return data<ActionData>(
        {
          success: false,
          error: "Server configuration error. Please try again.",
        },
        { status: 500 },
      );
    }

    const env = context.cloudflare.env;
    const formData = await request.formData();
    const intent = formData.get("intent");

    if (intent === "get-suggestions") {
      try {
        const hash = await ensureContextHash(user.id);
        if (!hash) {
          return data<ActionData>(
            {
              success: false,
              intent,
              error:
                "We need at least one processed medical document before suggesting guidelines. Upload a document and try again.",
            },
            { status: 400 },
          );
        }

        const job = await enqueueGuidelineJob(env, {
          type: "recommendation",
          patientId: user.id,
          contextHash: hash,
        });

        const awaited = await waitForGuidelineJob<{
          recommendations?: GuidelineRecommendation[];
        }>(job.jobId, { timeoutMs: 1500 });

        const recommendations = awaited?.parsedResult?.recommendations ?? [];

        return data<ActionData>({
          success: true,
          intent,
          recommendations,
          jobId: job.jobId,
        });
      } catch (_error) {
        const message =
          _error instanceof Error ? _error.message : "unknown_error";
        const isSnapshotError =
          message.includes("snapshot_missing") ||
          message.includes("context snapshot");
        return data<ActionData>(
          {
            success: false,
            intent,
            error: isSnapshotError
              ? "We couldn't find any processed documents yet. Please upload a medical record and wait for it to finish processing."
              : "Failed to get AI suggestions. Please try again.",
          },
          { status: 500 },
        );
      }
    }

    if (intent === "select-guideline") {
      const guidelineId = parseString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          { success: false, intent, error: "missing_guideline" },
          { status: 400 },
        );
      }

      const now = new Date();
      await db
        .insert(userGuidelineSelections)
        .values({
          patientId: user.id,
          selectedGuidelineId: guidelineId,
          selectedAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [userGuidelineSelections.patientId],
          set: {
            selectedGuidelineId: guidelineId,
            selectedAt: now,
            updatedAt: now,
          },
        });

      return data<ActionData>({ success: true, intent, guidelineId });
    }

    if (intent === "run-analysis") {
      const guidelineId = parseString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          { success: false, intent, error: "missing_guideline" },
          { status: 400 },
        );
      }
      const hash = await ensureContextHash(user.id);
      if (!hash) {
        return data<ActionData>(
          {
            success: false,
            intent,
            error:
              "We need at least one processed medical document before running an analysis.",
          },
          { status: 400 },
        );
      }
      const job = await enqueueGuidelineJob(env, {
        type: "analysis",
        patientId: user.id,
        guidelineId,
        contextHash: hash,
        force: formData.get("force") === "1",
      });
      return data<ActionData>({
        success: true,
        intent,
        guidelineId,
        jobId: job.jobId,
      });
    }

    if (intent === "second-opinion") {
      const guidelineId = parseString(formData.get("guidelineId"));
      const questionsRaw = formData.get("questions");
      const questions =
        typeof questionsRaw === "string" && questionsRaw.trim()
          ? [questionsRaw.trim()]
          : [];
      if (!guidelineId) {
        return data<ActionData>(
          { success: false, intent, error: "missing_guideline" },
          { status: 400 },
        );
      }
      const hash = await ensureContextHash(user.id);
      if (!hash) {
        return data<ActionData>(
          {
            success: false,
            intent,
            error:
              "We need at least one processed medical document before running a second opinion.",
          },
          { status: 400 },
        );
      }
      const questionHash =
        questions.length > 0
          ? await sha256Hex(questions.join("\n"))
          : DEFAULT_SECOND_OPINION_HASH;
      const job = await enqueueGuidelineJob(env, {
        type: "second-opinion",
        patientId: user.id,
        guidelineId,
        contextHash: hash,
        questionHash,
        questions,
      });
      return data<ActionData>({
        success: true,
        intent,
        guidelineId,
        jobId: job.jobId,
      });
    }

    return data<ActionData>(
      { success: false, error: "unknown_intent" },
      { status: 400 },
    );
  } catch (error) {
    // Re-throw redirect responses
    if (error instanceof Response) {
      throw error;
    }

    console.error("Guidelines action error:", error);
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

export default function GuidelinesPage() {
  const loaderData = useLoaderData<typeof loader>();
  const { selectedGuidelineId, currentAnalysis, allAnalyses, jobs } =
    loaderData;
  const suggestionsFetcher = useFetcher<ActionData>();
  const selectionFetcher = useFetcher<ActionData>();
  const analysisFetcher = useFetcher<ActionData>();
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

  const [showSuggestionsDialog, setShowSuggestionsDialog] = useState(false);
  const [showAllGuidelines, setShowAllGuidelines] = useState(false);
  const pendingJobs = useMemo(
    () => jobs.filter((job) => isGuidelineJobPending(job)),
    [jobs],
  );
  const latestRecommendationJob = useMemo(
    () => jobs.find((job) => job.type === "recommendation"),
    [jobs],
  );
  const pendingRecommendationJob = isGuidelineJobPending(
    latestRecommendationJob,
  );

  useEffect(() => {
    const suggestionsData = suggestionsFetcher.data;
    const analysisData = analysisFetcher.data;
    const jobId =
      (suggestionsData?.success && "jobId" in suggestionsData
        ? suggestionsData.jobId
        : null) ??
      (analysisData?.success && "jobId" in analysisData
        ? analysisData.jobId
        : null) ??
      null;
    if (jobId) {
      notifyJobQueued(jobId);
    }
  }, [analysisFetcher.data, notifyJobQueued, suggestionsFetcher.data]);

  useEffect(() => {
    if (pendingJobs.length === 0) return;
    const interval = setInterval(() => {
      revalidator.revalidate();
    }, 4000);
    return () => clearInterval(interval);
  }, [pendingJobs.length, revalidator]);

  const directRecommendations =
    suggestionsFetcher.data?.success === true &&
    suggestionsFetcher.data.intent === "get-suggestions"
      ? suggestionsFetcher.data.recommendations
      : [];
  const jobRecommendations = extractRecommendationResults(
    latestRecommendationJob,
  );
  const recommendations =
    directRecommendations.length > 0
      ? directRecommendations
      : jobRecommendations;

  const suggestionError =
    suggestionsFetcher.data?.success === false &&
    suggestionsFetcher.data.intent === "get-suggestions"
      ? suggestionsFetcher.data.error
      : null;

  const isLoadingSuggestions = suggestionsFetcher.state !== "idle";
  const isSelectingGuideline = selectionFetcher.state !== "idle";

  const handleGetSuggestions = () => {
    suggestionsFetcher.submit(
      { intent: "get-suggestions" },
      { method: "post" },
    );
    setShowSuggestionsDialog(true);
  };

  const handleSelectGuideline = (guidelineId: string) => {
    selectionFetcher.submit(
      { intent: "select-guideline", guidelineId },
      { method: "post" },
    );
    setShowSuggestionsDialog(false);
    setShowAllGuidelines(false);
    toast.success(`Selected: ${guidelineId}`);
  };

  useEffect(() => {
    if (suggestionError) {
      toast.error(suggestionError);
    }
  }, [suggestionError]);

  return (
    <div className="space-y-6">
      {pendingJobs.length > 0 && (
        <div className="rounded-lg border border-muted border-dashed p-4 text-sm">
          <p className="font-medium">AI analysis in progress</p>
          <p className="text-muted-foreground">
            {pendingJobs.length} job
            {pendingJobs.length === 1 ? "" : "s"} processing. This page will
            refresh automatically when results are ready.
          </p>
        </div>
      )}

      {/* Step 1: Guideline Selection */}
      {!selectedGuidelineId ? (
        <Card>
          <CardHeader>
            <CardTitle>Step 1: Select a Guideline</CardTitle>
            <CardDescription>
              Choose an NCCN clinical guideline to analyze your care plan
              against.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3">
              <Button
                onClick={handleGetSuggestions}
                disabled={isLoadingSuggestions || pendingRecommendationJob}
                className="w-full"
                size="lg"
              >
                <SparklesIcon className="mr-2 size-4" />
                {isLoadingSuggestions || pendingRecommendationJob
                  ? "Getting AI Suggestions..."
                  : "Get AI Suggestions"}
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    or
                  </span>
                </div>
              </div>

              <Button
                onClick={() => setShowAllGuidelines(true)}
                variant="outline"
                className="w-full"
                size="lg"
              >
                <BookOpenCheckIcon className="mr-2 size-4" />
                Browse All Guidelines ({Object.keys(nccnGuidelines).length})
              </Button>
            </div>

            {allAnalyses.length > 0 && (
              <div className="mt-6">
                <p className="mb-3 font-medium text-sm">Previous Analyses</p>
                <div className="space-y-2">
                  {allAnalyses.slice(0, 3).map((analysis) => (
                    <button
                      key={analysis.id}
                      type="button"
                      onClick={() =>
                        handleSelectGuideline(analysis.guidelineId)
                      }
                      disabled={isSelectingGuideline}
                      className="w-full rounded-lg border p-3 text-left transition-colors hover:bg-accent"
                    >
                      <p className="font-medium text-sm">
                        {analysis.guidelineId}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        Analyzed {formatRelative(analysis.generatedAt)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {pendingJobs.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Processing status</CardTitle>
                <CardDescription>
                  The analyses below are currently running.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <GuidelineJobTable jobs={pendingJobs} />
              </CardContent>
            </Card>
          )}

          {/* Selected Guideline Display */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>Selected Guideline</CardTitle>
                  <CardDescription className="mt-2">
                    {selectedGuidelineId}
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAllGuidelines(true)}
                >
                  Change
                </Button>
              </div>
            </CardHeader>
          </Card>

          {/* Step 2: Analysis */}
          {currentAnalysis ? (
            <GuidelineAnalysisCard
              analysis={currentAnalysis}
              analysisFetcher={analysisFetcher}
              jobs={jobs}
              onJobQueued={notifyJobQueued}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Step 2: Run Analysis</CardTitle>
                <CardDescription>
                  Analyze your care plan against the NCCN {selectedGuidelineId}{" "}
                  guidelines
                </CardDescription>
              </CardHeader>
              <CardContent>
                <analysisFetcher.Form method="post">
                  <input type="hidden" name="intent" value="run-analysis" />
                  <input
                    type="hidden"
                    name="guidelineId"
                    value={selectedGuidelineId}
                  />
                  <Button
                    type="submit"
                    disabled={analysisFetcher.state !== "idle"}
                    size="lg"
                    className="w-full"
                  >
                    {analysisFetcher.state !== "idle"
                      ? "Starting Analysis..."
                      : "▶ Run Analysis"}
                  </Button>
                </analysisFetcher.Form>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {jobs.length > 0 && <GuidelineJobHistory jobs={jobs} />}

      {/* AI Suggestions Dialog */}
      <Dialog
        open={showSuggestionsDialog}
        onOpenChange={setShowSuggestionsDialog}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>AI-Suggested Guidelines</DialogTitle>
            <DialogDescription>
              Based on your medical documents and health profile
            </DialogDescription>
          </DialogHeader>

          {isLoadingSuggestions || pendingRecommendationJob ? (
            <div className="py-8 text-center">
              <p className="text-muted-foreground">
                Analyzing your health data...
              </p>
            </div>
          ) : suggestionError ? (
            <div className="py-8 text-center">
              <p className="text-destructive">{suggestionError}</p>
              <p className="text-muted-foreground text-sm">
                Upload a medical document or wait for processing to finish, then
                try again.
              </p>
            </div>
          ) : recommendations.length > 0 ? (
            <div className="space-y-3">
              {recommendations.map((rec) => (
                <div
                  key={rec.guidelineId}
                  className="flex items-start justify-between gap-4 rounded-lg border p-4"
                >
                  <div className="flex-1">
                    <p className="font-semibold">{rec.guidelineId}</p>
                    <p className="mt-1 text-muted-foreground text-sm">
                      {rec.rationale}
                    </p>
                    <p className="mt-2 text-xs">
                      Confidence:{" "}
                      <span className="font-medium">
                        {Math.round(rec.confidence * 100)}%
                      </span>
                    </p>
                  </div>
                  <Button
                    onClick={() => handleSelectGuideline(rec.guidelineId)}
                    disabled={isSelectingGuideline}
                  >
                    Select
                  </Button>
                </div>
              ))}

              <div className="mt-4 flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowSuggestionsDialog(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowSuggestionsDialog(false);
                    setShowAllGuidelines(true);
                  }}
                  className="flex-1"
                >
                  Browse All Guidelines
                </Button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-muted-foreground">
                {pendingRecommendationJob
                  ? "Generating AI suggestions..."
                  : "No suggestions available. Please upload medical documents first."}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* All Guidelines Dialog */}
      <Dialog open={showAllGuidelines} onOpenChange={setShowAllGuidelines}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>All NCCN Guidelines</DialogTitle>
            <DialogDescription>
              Select the guideline that best matches your condition
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            {Object.keys(nccnGuidelines)
              .sort()
              .map((guidelineId) => (
                <button
                  key={guidelineId}
                  type="button"
                  onClick={() => handleSelectGuideline(guidelineId)}
                  disabled={isSelectingGuideline}
                  className="w-full rounded-lg border p-3 text-left transition-colors hover:bg-accent"
                >
                  <p className="font-medium">{guidelineId}</p>
                </button>
              ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function GuidelineAnalysisCard({
  analysis,
  analysisFetcher,
  jobs,
  onJobQueued,
}: {
  analysis: GuidelineAnalysisView;
  analysisFetcher: ReturnType<typeof useFetcher<ActionData>>;
  jobs: GuidelineJobView[];
  onJobQueued: (jobId?: string | null) => void;
}) {
  const [questionInput, setQuestionInput] = useState("");
  const opinionFetcher = useFetcher<ActionData>();
  const analysisJob = useMemo(
    () =>
      jobs.find(
        (job) =>
          job.type === "analysis" && job.guidelineId === analysis.guidelineId,
      ),
    [jobs, analysis.guidelineId],
  );
  const pendingAnalysisJob = isGuidelineJobPending(analysisJob);
  const analysisJobStatus = analysisJob
    ? formatGuidelineJobStatus(analysisJob)
    : null;
  const pendingSecondOpinionJob = useMemo(
    () =>
      jobs.find(
        (job) =>
          job.type === "second-opinion" &&
          job.guidelineId === analysis.guidelineId &&
          isGuidelineJobPending(job),
      ),
    [jobs, analysis.guidelineId],
  );

  useEffect(() => {
    const opinionData = opinionFetcher.data;
    if (opinionData?.success && "jobId" in opinionData && opinionData.jobId) {
      onJobQueued(opinionData.jobId);
    }
  }, [onJobQueued, opinionFetcher.data]);

  const sections = analysis.overallAssessment
    ? {
        overallAssessment: analysis.overallAssessment,
        complianceScore: analysis.complianceScore ?? 0,
        recommendations: analysis.recommendations,
        gaps: analysis.gaps,
        education: analysis.education,
      }
    : null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>Analysis Results</CardTitle>
              <CardDescription>
                {analysis.guidelineId} • {formatRelative(analysis.generatedAt)}
              </CardDescription>
            </div>
            <analysisFetcher.Form method="post">
              <input type="hidden" name="intent" value="run-analysis" />
              <input
                type="hidden"
                name="guidelineId"
                value={analysis.guidelineId}
              />
              <input type="hidden" name="force" value="1" />
              <Button
                type="submit"
                variant="outline"
                size="sm"
                disabled={
                  analysisFetcher.state !== "idle" || pendingAnalysisJob
                }
              >
                🔄 Re-run Analysis
              </Button>
            </analysisFetcher.Form>
            {pendingAnalysisJob && (
              <p className="text-muted-foreground text-sm">
                {analysisJobStatus ?? "Analysis queued"}
              </p>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {analysis.summary && (
            <div>
              <h3 className="mb-2 font-semibold text-sm">Summary</h3>
              <p className="text-muted-foreground text-sm">
                {analysis.summary}
              </p>
            </div>
          )}

          {sections && (
            <>
              <Separator />

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="mb-2 font-semibold text-sm">Assessment</h3>
                  <Badge
                    variant={getAssessmentVariant(sections.overallAssessment)}
                  >
                    {sections.overallAssessment?.replace(/_/g, " ")}
                  </Badge>
                </div>
                <div>
                  <h3 className="mb-2 font-semibold text-sm">
                    Compliance Score
                  </h3>
                  <p className="font-bold text-2xl">
                    {sections.complianceScore}%
                  </p>
                </div>
              </div>

              {sections.recommendations.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <h3 className="mb-3 flex items-center gap-2 font-semibold text-sm">
                      <CheckCircle2Icon className="size-4 text-emerald-600" />
                      Recommendations
                    </h3>
                    <ul className="space-y-2">
                      {sections.recommendations.map((rec) => (
                        <li
                          key={`${analysis.id}-rec-${rec}`}
                          className="text-muted-foreground text-sm"
                        >
                          • {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              {sections.gaps.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <h3 className="mb-3 flex items-center gap-2 font-semibold text-sm">
                      <XCircleIcon className="size-4 text-amber-600" />
                      Gaps
                    </h3>
                    <ul className="space-y-2">
                      {sections.gaps.map((gap) => (
                        <li
                          key={`${analysis.id}-gap-${gap}`}
                          className="text-muted-foreground text-sm"
                        >
                          • {gap}
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              {sections.education.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <h3 className="mb-3 flex items-center gap-2 font-semibold text-sm">
                      <GraduationCapIcon className="size-4 text-blue-600" />
                      Education
                    </h3>
                    <ul className="space-y-2">
                      {sections.education.map((edu) => (
                        <li
                          key={`${analysis.id}-edu-${edu}`}
                          className="text-muted-foreground text-sm"
                        >
                          • {edu}
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Second Opinion */}
      {analysis.secondOpinions.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Second Opinion</CardTitle>
            {pendingSecondOpinionJob && (
              <p className="text-muted-foreground text-sm">
                Running second opinion...
              </p>
            )}
          </CardHeader>
          <CardContent>
            {analysis.secondOpinions.map((opinion) => (
              <div key={opinion.id} className="space-y-4">
                {opinion.report && (
                  <>
                    <div>
                      <h3 className="mb-2 font-semibold text-sm">Overview</h3>
                      <p className="text-muted-foreground text-sm">
                        {opinion.report.overview}
                      </p>
                    </div>

                    {opinion.report.keyFindings.length > 0 && (
                      <div>
                        <h3 className="mb-2 font-semibold text-sm">
                          Key Findings
                        </h3>
                        <ul className="space-y-1">
                          {opinion.report.keyFindings.map((finding) => (
                            <li
                              key={`${opinion.id}-finding-${finding}`}
                              className="text-muted-foreground text-sm"
                            >
                              • {finding}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {opinion.report.recommendedActions.length > 0 && (
                      <div>
                        <h3 className="mb-2 font-semibold text-sm">
                          Recommended Actions
                        </h3>
                        <ul className="space-y-1">
                          {opinion.report.recommendedActions.map((action) => (
                            <li
                              key={`${opinion.id}-action-${action}`}
                              className="text-muted-foreground text-sm"
                            >
                              • {action}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Get a Second Opinion</CardTitle>
            <CardDescription>
              Ask specific questions about your care plan
            </CardDescription>
          </CardHeader>
          <CardContent>
            <opinionFetcher.Form method="post" className="space-y-4">
              <input type="hidden" name="intent" value="second-opinion" />
              <input
                type="hidden"
                name="guidelineId"
                value={analysis.guidelineId}
              />
              <Textarea
                name="questions"
                placeholder="Ask a specific question (optional)..."
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                rows={3}
              />
              <Button
                type="submit"
                disabled={
                  opinionFetcher.state !== "idle" || !!pendingSecondOpinionJob
                }
                className="w-full"
              >
                <LightbulbIcon className="mr-2 size-4" />
                {opinionFetcher.state !== "idle" || pendingSecondOpinionJob
                  ? "Generating Opinion..."
                  : "Get Second Opinion"}
              </Button>
              {pendingSecondOpinionJob && (
                <p className="text-muted-foreground text-xs">
                  Preparing your second opinion...
                </p>
              )}
            </opinionFetcher.Form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function parseString(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function isGuidelineJobPending(job: GuidelineJobView | null | undefined) {
  if (!job) return false;
  return job.status === "queued" || job.status === "processing";
}

function extractRecommendationResults(
  job: GuidelineJobView | null | undefined,
): GuidelineRecommendation[] {
  if (!job || !job.result) return [];
  try {
    const parsed = job.result as {
      recommendations?: GuidelineRecommendation[];
    };
    return parsed.recommendations ?? [];
  } catch {
    return [];
  }
}

function formatGuidelineJobStatus(job: GuidelineJobView) {
  if (job.status === "completed") return "Completed";
  if (job.status === "failed") return "Failed";
  if (job.status === "processing") return "Processing...";
  if (job.status === "queued") return "Queued";
  return job.status;
}

function GuidelineJobHistory({ jobs }: { jobs: GuidelineJobView[] }) {
  if (jobs.length === 0) return null;
  const sorted = [...jobs].sort(
    (a, b) => new Date(b.queuedAt).getTime() - new Date(a.queuedAt).getTime(),
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Guideline Jobs</CardTitle>
        <CardDescription>Recent AI guideline tasks</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Attempts</TableHead>
                <TableHead>Queued</TableHead>
                <TableHead>Completed</TableHead>
                <TableHead>Error</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="text-xs capitalize">
                    {job.type.replace("-", " ")}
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
                  <TableCell className="max-w-[200px] truncate text-destructive/80 text-xs">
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

function GuidelineJobTable({ jobs }: { jobs: GuidelineJobView[] }) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Guideline</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Attempts</TableHead>
            <TableHead>Queued</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {jobs.map((job) => (
            <TableRow key={job.id}>
              <TableCell className="text-xs">
                {job.guidelineId ?? "Recommendations"}
              </TableCell>
              <TableCell className="text-xs">
                {formatGuidelineJobStatus(job)}
              </TableCell>
              <TableCell className="text-xs">{job.attempts}</TableCell>
              <TableCell className="text-muted-foreground text-xs">
                {formatDate(job.queuedAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

async function fetchGuidelineAnalyses(
  patientId: string,
): Promise<GuidelineAnalysisView[]> {
  const [runs, opinions] = await Promise.all([
    db
      .select()
      .from(guidelineAnalysisRuns)
      .where(eq(guidelineAnalysisRuns.patientId, patientId))
      .orderBy(desc(guidelineAnalysisRuns.generatedAt)),
    db
      .select()
      .from(secondOpinionReports)
      .where(eq(secondOpinionReports.patientId, patientId))
      .orderBy(desc(secondOpinionReports.generatedAt)),
  ]);

  return runs.map((run) => {
    const sections = safeParseJson<GuidelineSections>(run.sections);
    const relatedOpinions = opinions.filter(
      (op) =>
        op.guidelineId === run.guidelineId &&
        op.contextHash === run.contextHash,
    );

    return {
      id: run.id,
      guidelineId: run.guidelineId,
      summary: run.summary,
      overallAssessment: sections?.overallAssessment ?? null,
      complianceScore: sections?.complianceScore ?? null,
      recommendations: sections?.recommendations ?? [],
      gaps: sections?.gaps ?? [],
      education: sections?.education ?? [],
      status: run.status,
      currentStage: run.currentStage,
      generatedAt: toIsoString(run.generatedAt),
      secondOpinions: relatedOpinions.map((op) => ({
        id: op.id,
        report: safeParseJson<SecondOpinionPayload>(op.report),
        questions: safeParseJson<string[]>(op.questions) ?? [],
        generatedAt: toIsoString(op.generatedAt),
      })),
    };
  });
}

function safeParseJson<T = unknown>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

async function fetchGuidelineJobs(
  patientId: string,
): Promise<GuidelineJobView[]> {
  const rows = await db
    .select()
    .from(guidelineJobs)
    .where(eq(guidelineJobs.patientId, patientId))
    .orderBy(desc(guidelineJobs.queuedAt))
    .limit(25);
  return rows.map((row) => ({
    id: row.id,
    type: row.type as GuidelineJobType,
    guidelineId: row.guidelineId,
    contextHash: row.contextHash,
    questionHash: row.questionHash,
    status: row.status as GuidelineJobView["status"],
    attempts: row.attempts ?? 0,
    maxAttempts: row.maxAttempts ?? 5,
    lastError: row.lastError,
    payload: safeParseJson<Record<string, unknown>>(row.payload),
    result: safeParseJson(row.result),
    queuedAt: toIsoString(row.queuedAt) ?? new Date().toISOString(),
    startedAt: toIsoString(row.startedAt),
    completedAt: toIsoString(row.completedAt),
  }));
}

async function ensureContextHash(patientId: string): Promise<string | null> {
  const snapshot = await updatePatientContextSnapshot(db, patientId);
  if (snapshot.hash) {
    return snapshot.hash;
  }
  return null;
}

function toIsoString(value: Date | null) {
  if (!value) return null;
  return value.toISOString();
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

function getAssessmentVariant(
  assessment: string | null | undefined,
): "default" | "destructive" | "outline" | "secondary" {
  if (!assessment) return "default";
  if (assessment.includes("compliant") && !assessment.includes("non"))
    return "default";
  if (assessment.includes("partial")) return "secondary";
  if (assessment.includes("needs")) return "outline";
  return "destructive";
}
