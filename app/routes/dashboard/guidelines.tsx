import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { desc, eq } from "drizzle-orm";
import {
  BookOpenCheckIcon,
  CheckCircle2Icon,
  GraduationCapIcon,
  LightbulbIcon,
  ScaleIcon,
  SparklesIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useMemo } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  redirect,
  useFetcher,
  useNavigate,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";

import { ProgressRing } from "~/components/patient/progress-ring";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Separator } from "~/components/ui/separator";
import { Textarea } from "~/components/ui/textarea";
import { isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  guidelineAnalysisRuns,
  secondOpinionReports,
} from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import {
  computeGuidelineStats,
  type GuidelineAssessment,
  type GuidelineSummaryStats,
  getGuidelineAssessments,
} from "~/lib/services/guideline-assessments.server";
import {
  requestGuidelineRecommendations,
  triggerGuidelineAnalysis,
  triggerSecondOpinion,
} from "~/lib/services/guideline-worker.server";
import { cn } from "~/lib/utils";
import { requireUser } from "~/middlewares/auth-guard";

function useGuidelineTranslations() {
  const translations = useTranslations().dashboard.guidelines;
  if (!translations) {
    throw new Error("Missing dashboard.guidelines translations");
  }
  return translations;
}

type LoaderData = {
  assessments: GuidelineAssessment[];
  stats: GuidelineSummaryStats;
  patient: { name: string | null };
  recommendations: GuidelineRecommendation[];
  analyses: GuidelineAnalysisView[];
};

type ActionData =
  | {
      success: true;
      intent: "run-analysis";
      guidelineId: string;
    }
  | {
      success: true;
      intent: "second-opinion";
      guidelineId: string;
      analysisRunId: string;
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

const GUIDELINES_ROUTE = "/dashboard/guidelines" as const;

export const meta: MetaFunction = () => [{ title: "Your Guideline Analysis" }];

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.guidelines.breadcrumb"),
    to: GUIDELINES_ROUTE,
  }),
};

export async function loader({
  request,
  context,
}: LoaderFunctionArgs & { context: RouteLoaderContext }) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const [assessments, recommendationsResponse, analyses] = await Promise.all([
    getGuidelineAssessments(user.id),
    fetchRecommendationsSafe(context.cloudflare.env, user.id),
    fetchGuidelineAnalyses(user.id),
  ]);
  const stats = computeGuidelineStats(assessments);

  return data<LoaderData>({
    assessments,
    stats,
    patient: { name: user.name ?? null },
    recommendations: recommendationsResponse,
    analyses,
  });
}

export async function action({
  request,
  context,
}: ActionFunctionArgs & { context: RouteLoaderContext }) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const env = context.cloudflare.env;
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "run-analysis") {
    const guidelineId = parseString(formData.get("guidelineId"));
    if (!guidelineId) {
      return data<ActionData>(
        { success: false, intent, error: "missing_guideline" },
        { status: 400 },
      );
    }
    await triggerGuidelineAnalysis(env, {
      patientId: user.id,
      guidelineId,
      force: formData.get("force") === "1",
    });
    return data<ActionData>({ success: true, intent, guidelineId });
  }

  if (intent === "second-opinion") {
    const guidelineId = parseString(formData.get("guidelineId"));
    const analysisRunId = parseString(formData.get("analysisRunId"));
    if (!guidelineId || !analysisRunId) {
      return data<ActionData>(
        { success: false, intent, error: "missing_fields" },
        { status: 400 },
      );
    }
    const questionsRaw = parseString(formData.get("questions"));
    const questions = questionsRaw
      ? questionsRaw
          .split(/\n+/u)
          .map((entry) => entry.trim())
          .filter(Boolean)
      : [];
    await triggerSecondOpinion(env, {
      patientId: user.id,
      guidelineId,
      questions,
    });
    return data<ActionData>({
      success: true,
      intent,
      guidelineId,
      analysisRunId,
    });
  }

  return data<ActionData>(
    {
      success: false,
      intent: intent ? String(intent) : undefined,
      error: "invalid_intent",
    },
    { status: 400 },
  );
}

export default function GuidelinesRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const t = useGuidelineTranslations();
  const { assessments, stats, recommendations, analyses } = loaderData;
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const analyzeFetcher = useFetcher<ActionData>();

  // Auto-revalidate when there are pending analyses
  useEffect(() => {
    const hasPending = analyses.some(
      (analysis) => analysis.status === "pending",
    );
    if (hasPending) {
      const interval = setInterval(() => {
        revalidator.revalidate();
      }, 3000); // Poll every 3 seconds
      return () => clearInterval(interval);
    }
  }, [analyses, revalidator]);

  useEffect(() => {
    if (analyzeFetcher.state !== "idle" || !analyzeFetcher.data) {
      return;
    }
    if (analyzeFetcher.data.success) {
      toast.success(
        t.howItWorks.actions.analyzeToastTitle ?? "Guideline analysis started",
        {
          description:
            t.howItWorks.actions.analyzeToastDescription ??
            "Rebuilding NCCN alignment now. Refresh shortly for results.",
        },
      );
      revalidator.revalidate();
    } else {
      toast.error(
        t.howItWorks.actions.analyzeToastErrorTitle ??
          "Unable to start analysis",
        {
          description:
            t.howItWorks.actions.analyzeToastErrorDescription ??
            "Please try again or contact support.",
        },
      );
    }
  }, [
    analyzeFetcher.state,
    analyzeFetcher.data,
    revalidator,
    t.howItWorks.actions.analyzeToastTitle,
    t.howItWorks.actions.analyzeToastDescription,
    t.howItWorks.actions.analyzeToastErrorTitle,
    t.howItWorks.actions.analyzeToastErrorDescription,
  ]);

  const latestAssessment = assessments.at(0) ?? null;
  const readinessTone = useMemo(() => {
    if (!stats.averageScore) return "primary";
    if (stats.averageScore >= 85) return "emerald";
    if (stats.averageScore >= 65) return "sky";
    return "amber";
  }, [stats.averageScore]);

  return (
    <div className="flex flex-col gap-6">
      {assessments.length === 0 ? (
        <WorkspaceActionCard
          title={t.empty.title}
          description={t.empty.description}
          icon={<ScaleIcon className="size-5" aria-hidden />}
          cta={{ label: t.empty.cta, to: "/dashboard/documents" }}
        />
      ) : null}

      <Card className="border-primary/40 bg-primary/5">
        <CardHeader className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-2 text-xl">
              <ScaleIcon className="size-5 text-primary" aria-hidden />
              {t.pageTitle}
            </CardTitle>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {t.pageDescription}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="capitalize">
              {latestAssessment?.overallAssessment ?? t.header.badgePending}
            </Badge>
            {latestAssessment ? (
              <span className="text-muted-foreground text-xs">
                {t.header.updated.replace(
                  "{time}",
                  formatRelative(latestAssessment.analyzedAt),
                )}
              </span>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-[200px,1fr]">
          <div className="flex flex-col items-center gap-3 rounded-xl border border-border/60 bg-muted/30 p-3 text-center md:p-4">
            <div className="w-32 md:w-auto">
              <ProgressRing
                value={stats.averageScore ?? 0}
                label={t.header.ringAverageLabel}
                tone={readinessTone as "primary" | "emerald" | "sky" | "amber"}
                caption={
                  stats.total > 0
                    ? t.header.ringAverageCaption.replace(
                        "{avg}",
                        String(stats.averageScore ?? 0),
                      )
                    : undefined
                }
              />
            </div>
            <div className="flex flex-col gap-2 text-muted-foreground text-xs">
              <span>
                <strong className="text-foreground">
                  {stats.compliantCount}
                </strong>{" "}
                {t.header.aligned}
              </span>
              <span>
                <strong className="text-foreground">
                  {stats.partialCount}
                </strong>{" "}
                {t.header.partial}
              </span>
              <span>
                <strong className="text-foreground">
                  {stats.needsAttentionCount}
                </strong>{" "}
                {t.header.needsAttention}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background p-5 shadow-sm">
            <p className="font-medium text-foreground text-sm">
              {t.howItWorks.title}
            </p>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {t.howItWorks.description}
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">{t.howItWorks.badges.nccn}</Badge>
              <Badge variant="outline">{t.howItWorks.badges.sourced}</Badge>
              <Badge variant="outline">
                {t.howItWorks.badges.readyToShare}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  toast.message(t.howItWorks.actions.askAssistantToastTitle, {
                    description: t.howItWorks.actions.askAssistantToastDesc,
                  });
                  navigate("/dashboard/assistant");
                }}
              >
                {t.howItWorks.actions.askAssistant}
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/dashboard/documents")}
              >
                {t.howItWorks.actions.reviewDocuments}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <RecommendationsCard
        recommendations={recommendations}
        analyzeFetcher={analyzeFetcher}
      />

      <GuidelineAnalysisSection analyses={analyses} revalidator={revalidator} />
    </div>
  );
}

function RecommendationsCard({
  recommendations,
  analyzeFetcher,
}: {
  recommendations: GuidelineRecommendation[];
  analyzeFetcher: ReturnType<typeof useFetcher<ActionData>>;
}) {
  if (recommendations.length === 0) {
    return null;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-semibold text-base">
          <BookOpenCheckIcon className="size-4" aria-hidden />
          NCCN guideline recommendations
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 md:space-y-4">
        {recommendations.map((recommendation) => (
          <div
            key={recommendation.guidelineId}
            className="flex flex-col gap-3 rounded-lg border border-border/60 p-3 md:flex-row md:items-center md:justify-between md:p-4"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sm">
                {recommendation.guidelineId}
              </p>
              <p className="text-muted-foreground text-xs">
                {recommendation.rationale}
              </p>
            </div>
            <analyzeFetcher.Form method="post" className="flex gap-2">
              <input type="hidden" name="intent" value="run-analysis" />
              <input
                type="hidden"
                name="guidelineId"
                value={recommendation.guidelineId}
              />
              <Button
                type="submit"
                disabled={analyzeFetcher.state !== "idle"}
                className="w-full md:w-auto"
              >
                {analyzeFetcher.state !== "idle" ? "Starting…" : "Run analysis"}
              </Button>
            </analyzeFetcher.Form>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function GuidelineAnalysisSection({
  analyses,
  revalidator,
}: {
  analyses: GuidelineAnalysisView[];
  revalidator: ReturnType<typeof useRevalidator>;
}) {
  if (analyses.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground text-sm">
          No guideline analyses have been generated yet. Select a suggested NCCN
          guideline above to begin.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      {analyses.map((analysis) => (
        <GuidelineAnalysisCard
          key={analysis.id}
          analysis={analysis}
          onRefresh={revalidator.revalidate}
        />
      ))}
    </div>
  );
}

function GuidelineAnalysisCard({
  analysis,
  onRefresh,
}: {
  analysis: GuidelineAnalysisView;
  onRefresh: () => void;
}) {
  const secondOpinionFetcher = useFetcher<ActionData>();
  const t = useGuidelineTranslations();

  // Generate stage-specific status message
  const getStatusMessage = () => {
    if (analysis.status === "completed") {
      return analysis.overallAssessment ?? t.card.statusPending;
    }
    if (analysis.status === "failed") {
      return t.card.status?.analysisFailed ?? "Analysis Failed";
    }
    if (analysis.status === "pending") {
      if (analysis.currentStage === "initializing") {
        return t.card.status?.initializing ?? "Initializing...";
      }
      if (analysis.currentStage === "loading_context") {
        return t.card.status?.loadingContext ?? "Loading Patient Context...";
      }
      if (analysis.currentStage === "analyzing_compliance") {
        return (
          t.card.status?.analyzingCompliance ?? "Analyzing Compliance..."
        );
      }
      return t.card.status?.pending ?? "Pending...";
    }
    return analysis.overallAssessment ?? t.card.statusPending;
  };

  useEffect(() => {
    if (secondOpinionFetcher.state !== "idle" || !secondOpinionFetcher.data) {
      return;
    }
    if (secondOpinionFetcher.data.success) {
      toast.success(
        t.secondOpinion?.toasts.draftedTitle ?? "Second opinion drafted",
        {
          description:
            t.secondOpinion?.toasts.draftedDescription ??
            "We added a clinician-focused opinion for this guideline.",
        },
      );
      onRefresh();
    } else {
      toast.error(
        t.secondOpinion?.toasts.errorTitle ?? "Unable to draft second opinion",
        {
          description:
            t.secondOpinion?.toasts.errorDescription ??
            "Please try again in a minute.",
        },
      );
    }
  }, [
    secondOpinionFetcher.state,
    secondOpinionFetcher.data,
    onRefresh,
    t.secondOpinion?.toasts.draftedTitle,
    t.secondOpinion?.toasts.draftedDescription,
    t.secondOpinion?.toasts.errorTitle,
    t.secondOpinion?.toasts.errorDescription,
  ]);

  return (
    <Card className="flex flex-col gap-4 border-border/70 bg-background p-5 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold text-lg leading-tight">
            {analysis.guidelineId}
          </h3>
          <p className="text-muted-foreground text-sm">
            {analysis.summary ?? "No summary available."}
          </p>
        </div>
        <Badge
          variant={analysis.status === "pending" ? "outline" : "secondary"}
          className={cn(
            "capitalize",
            analysis.status === "pending" && "animate-pulse",
          )}
        >
          {getStatusMessage()}
        </Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-[160px,1fr]">
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border/60 bg-muted/30 p-3 md:p-4">
          <div className="w-28 md:w-auto">
            <ProgressRing
              value={analysis.complianceScore ?? 0}
              label={t.card.alignmentLabel}
              tone={resolveTone(analysis.overallAssessment)}
              size={120}
            />
          </div>
          <span className="text-muted-foreground text-xs">
            {analysis.generatedAt ? formatRelative(analysis.generatedAt) : "—"}
          </span>
        </div>

        <div className="flex flex-col gap-3 md:gap-4">
          <InfoSection
            icon={<SparklesIcon className="size-4" aria-hidden />}
            title={t.card.sections.recommendations}
            tone="info"
            items={analysis.recommendations}
          />
          <div className="grid gap-3 md:grid-cols-2 md:gap-4">
            <InfoSection
              icon={<CheckCircle2Icon className="size-4" aria-hidden />}
              title={t.card.sections.gaps}
              tone="warning"
              items={analysis.gaps}
            />
            <InfoSection
              icon={<GraduationCapIcon className="size-4" aria-hidden />}
              title={t.card.sections.education}
              tone="education"
              items={analysis.education}
            />
          </div>
          <div className="rounded-lg border border-border/60 p-3 md:p-4">
            <p className="mb-2 flex items-center gap-2 font-medium text-sm">
              <LightbulbIcon className="size-4" aria-hidden />
              {t.secondOpinion?.title ?? "AI second opinion"}
            </p>
            <secondOpinionFetcher.Form method="post" className="space-y-3">
              <input type="hidden" name="intent" value="second-opinion" />
              <input
                type="hidden"
                name="guidelineId"
                value={analysis.guidelineId}
              />
              <input type="hidden" name="analysisRunId" value={analysis.id} />
              <Textarea
                name="questions"
                placeholder={
                  t.secondOpinion?.form.placeholder ??
                  "Optional: list specific questions or concerns"
                }
                rows={3}
              />
              <Button
                type="submit"
                size="sm"
                disabled={secondOpinionFetcher.state !== "idle"}
              >
                {secondOpinionFetcher.state !== "idle"
                  ? (t.secondOpinion?.form.generating ??
                    "Generating second opinion…")
                  : (t.secondOpinion?.form.generate ??
                    "Generate second opinion")}
              </Button>
            </secondOpinionFetcher.Form>
            {analysis.secondOpinions.length > 0 ? (
              <div className="mt-4 space-y-4">
                {analysis.secondOpinions.map((report) => (
                  <SecondOpinionDisplay key={report.id} report={report} />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Card>
  );
}

function SecondOpinionDisplay({ report }: { report: SecondOpinionView }) {
  const t = useGuidelineTranslations();
  if (!report.report) {
    return null;
  }
  const payload = report.report;
  return (
    <div className="rounded-md border border-border/50 p-4 text-sm">
      <p className="text-muted-foreground text-xs">
        {report.generatedAt
          ? (
              t.secondOpinion?.display.draftedAtTemplate ?? "Drafted {time}"
            ).replace("{time}", formatRelative(report.generatedAt))
          : (t.secondOpinion?.display.recently ?? "recently")}
      </p>
      <p className="mt-2 font-semibold">
        {t.secondOpinion?.display.clinicianOverview ?? "Clinician overview"}
      </p>
      <p className="text-muted-foreground">{payload.overview}</p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <OpinionList
          title={t.secondOpinion?.display.keyFindings ?? "Key findings"}
          items={payload.keyFindings}
        />
        <OpinionList
          title={t.secondOpinion?.display.concerns ?? "Concerns"}
          items={payload.concerns}
        />
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <OpinionList
          title={
            t.secondOpinion?.display.recommendedActions ?? "Recommended actions"
          }
          items={payload.recommendedActions}
        />
        <OpinionList
          title={
            t.secondOpinion?.display.questionsForOncologist ??
            "Questions for oncologist"
          }
          items={payload.questionsForOncologist}
        />
      </div>
      {report.questions.length > 0 ? (
        <div className="mt-3 text-muted-foreground text-xs">
          {(t.secondOpinion?.display.promptedWithPrefix ?? "Prompted with:") +
            " " +
            report.questions.join(", ")}
        </div>
      ) : null}
    </div>
  );
}

function OpinionList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) {
    return null;
  }
  return (
    <div>
      <p className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
        {title}
      </p>
      <ul className="mt-2 space-y-1 text-sm">
        {items.map((item) => (
          <li
            key={createListKey(title, item)}
            className="flex gap-2 text-muted-foreground"
          >
            <span
              className="mt-1 size-1.5 rounded-full bg-foreground/40"
              aria-hidden
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function InfoSection({
  title,
  items,
  icon,
  tone = "neutral",
}: {
  title: string;
  items: string[];
  icon: ReactNode;
  tone?: "info" | "warning" | "education" | "neutral";
}) {
  if (items.length === 0) {
    return null;
  }

  const toneStyles: Record<typeof tone, string> = {
    info: "bg-sky-50 border-sky-200/60 text-sky-900 dark:bg-sky-950/20 dark:border-sky-500/30 dark:text-sky-100",
    warning:
      "bg-amber-50 border-amber-200/60 text-amber-900 dark:bg-amber-950/20 dark:border-amber-500/30 dark:text-amber-100",
    education:
      "bg-emerald-50 border-emerald-200/60 text-emerald-900 dark:bg-emerald-950/20 dark:border-emerald-500/30 dark:text-emerald-100",
    neutral:
      "bg-muted/30 border-border/50 text-foreground dark:bg-muted/20 dark:border-border/40",
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg border p-3",
        toneStyles[tone],
      )}
    >
      <div className="flex items-center gap-2 font-semibold text-sm">
        <span>{icon}</span>
        <span>{title}</span>
      </div>
      <Separator className="opacity-60" />
      <ul className="space-y-2 text-sm leading-relaxed">
        {items.map((item) => (
          <li key={createListKey(title, item)} className="flex gap-2">
            <span
              className="mt-1.5 size-1.5 rounded-full bg-current"
              aria-hidden
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function resolveTone(
  value: string | null,
): "primary" | "emerald" | "sky" | "amber" {
  if (!value) return "primary";
  if (value.includes("compliant")) return "emerald";
  if (value.includes("partial")) return "sky";
  if (value.includes("needs")) return "amber";
  return "primary";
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

async function fetchRecommendationsSafe(env: Env, patientId: string) {
  try {
    const response = await requestGuidelineRecommendations(env, patientId);
    return response.recommendations;
  } catch (error) {
    console.error("Failed to fetch guideline recommendations", error);
    return [];
  }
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

  const opinionsByRun = opinions.reduce<Record<string, SecondOpinionView[]>>(
    (acc, report) => {
      const list = acc[report.analysisRunId] ?? [];
      acc[report.analysisRunId] = [
        ...list,
        {
          id: report.id,
          generatedAt: toIso(report.generatedAt),
          questions: safeParse<string[]>(report.questions) ?? [],
          report: safeParse<SecondOpinionPayload>(report.report),
        },
      ];
      return acc;
    },
    {},
  );

  return runs.map((run) => {
    const sections = safeParse<GuidelineSections>(run.sections) ?? {};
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
      generatedAt: toIso(run.generatedAt),
      secondOpinions: opinionsByRun[run.id] ?? [],
    } satisfies GuidelineAnalysisView;
  });
}

function parseString(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function safeParse<T>(value: unknown): T | null {
  if (!value || typeof value !== "string") {
    return null;
  }
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function toIso(value: Date | number | null | undefined) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return new Date(value).toISOString();
}

function createListKey(prefix: string, value: string) {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/(^-|-$)/gu, "");
  return `${prefix}-${slug}`;
}
