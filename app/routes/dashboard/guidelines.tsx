import { formatDistanceToNowStrict, parseISO } from "date-fns";
import {
  CheckCircle2Icon,
  GraduationCapIcon,
  InfoIcon,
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
  useSubmit,
} from "react-router";
import { toast } from "sonner";
import { useTranslations } from "~/lib/i18n/context";

function useGuidelineTranslations() {
  const translations = useTranslations().dashboard.guidelines;
  if (!translations) {
    throw new Error("Missing dashboard.guidelines translations");
  }
  return translations;
}

import { ProgressRing } from "~/components/patient/progress-ring";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Separator } from "~/components/ui/separator";
import { isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { env } from "~/lib/env.server";
import { runGuidelineAnalysis } from "~/lib/services/guideline-analysis.server";
import {
  computeGuidelineStats,
  type GuidelineAssessment,
  type GuidelineSummaryStats,
  getGuidelineAssessments,
} from "~/lib/services/guideline-assessments.server";
import { requireUser } from "~/middlewares/auth-guard";

type LoaderData = {
  assessments: GuidelineAssessment[];
  stats: GuidelineSummaryStats;
  patient: {
    name: string | null;
  };
};

type ActionData =
  | {
      success: true;
      refreshed: boolean;
    }
  | {
      success: false;
      error: string;
    };

const GUIDELINES_ROUTE = "/dashboard/guidelines" as const;

export const meta: MetaFunction = () => [{ title: "Your Guideline Analysis" }];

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
  const assessments = await getGuidelineAssessments(user.id);
  const stats = computeGuidelineStats(assessments);

  return data<LoaderData>({
    assessments,
    stats,
    patient: {
      name: user.name ?? null,
    },
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }

  const formData = await request.formData();
  const intent = formData.get("intent");
  if (intent !== "restart-guidelines") {
    return data<ActionData>(
      { success: false, error: "invalid_intent" },
      { status: 400 },
    );
  }

  try {
    const refreshed = await runGuidelineAnalysis({
      db,
      patientId: user.id,
      apiKey: env.GEMINI_API_KEY,
      force: true,
      logger: console,
    });
    return data<ActionData>({ success: true, refreshed });
  } catch (error) {
    console.error("Failed to restart guideline analysis", error);
    return data<ActionData>(
      { success: false, error: "restart_failed" },
      { status: 500 },
    );
  }
}

export default function GuidelinesRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const t = useGuidelineTranslations();
  const { assessments, stats } = loaderData;
  const navigate = useNavigate();
  const submit = useSubmit();
  const restartFetcher = useFetcher<typeof action>();
  const isRestartingAnalysis = restartFetcher.state !== "idle";

  useEffect(() => {
    if (restartFetcher.state !== "idle") {
      return;
    }
    const result = restartFetcher.data;
    if (!result) {
      return;
    }
    if (result.success) {
      toast.success(t.howItWorks.actions.restartToastTitle, {
        description: t.howItWorks.actions.restartToastDescription,
      });
    } else {
      toast.error(t.howItWorks.actions.restartToastErrorTitle, {
        description: t.howItWorks.actions.restartToastErrorDescription,
      });
    }
  }, [restartFetcher.state, restartFetcher.data, t]);

  const latestAssessment = assessments.at(0) ?? null;

  const readinessTone = useMemo(() => {
    if (!stats.averageScore) return "primary";
    if (stats.averageScore >= 85) return "emerald";
    if (stats.averageScore >= 65) return "sky";
    return "amber";
  }, [stats.averageScore]);

  if (assessments.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <WorkspaceActionCard
          title={t.empty.title}
          description={t.empty.description}
          icon={<ScaleIcon className="size-5" aria-hidden />}
          cta={{ label: t.empty.cta, to: "/dashboard/documents" }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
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
        <CardContent className="grid gap-4 md:grid-cols-[220px,1fr]">
          <div className="flex flex-col items-center gap-4 rounded-xl border border-border/60 bg-muted/30 p-4 text-center">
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
                onClick={() => submit(null, { action: "/dashboard/documents" })}
              >
                {t.howItWorks.actions.reviewDocuments}
              </Button>
              <restartFetcher.Form method="post" className="flex">
                <input type="hidden" name="intent" value="restart-guidelines" />
                <Button type="submit" disabled={isRestartingAnalysis}>
                  {isRestartingAnalysis
                    ? t.howItWorks.actions.restartPending
                    : t.howItWorks.actions.restart}
                </Button>
              </restartFetcher.Form>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        {assessments.map((assessment) => (
          <GuidelineCard key={assessment.id} assessment={assessment} />
        ))}
      </div>
    </div>
  );
}

function GuidelineCard({ assessment }: { assessment: GuidelineAssessment }) {
  const t = useGuidelineTranslations();
  const bucket = assessment.overallAssessment?.toLowerCase() ?? "";
  const tone =
    bucket === "compliant"
      ? ("emerald" as const)
      : bucket.includes("partial")
        ? ("sky" as const)
        : ("amber" as const);

  return (
    <Card className="flex flex-col gap-4 border-border/70 bg-background p-5 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold text-lg leading-tight">
            {assessment.guidelineName}
          </h3>
          <p className="text-muted-foreground text-sm">
            {(
              t.card.alignmentScore ?? "Alignment Score: {score} / 100"
            ).replace("{score}", String(assessment.complianceScore ?? "n/a"))}
          </p>
        </div>
        <Badge variant="secondary" className="capitalize">
          {assessment.overallAssessment ?? t.card.statusPending}
        </Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-[160px,1fr]">
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border/60 bg-muted/30 p-4">
          <ProgressRing
            value={assessment.complianceScore ?? 0}
            label={t.card.alignmentLabel}
            tone={tone}
            size={140}
          />
          <span className="text-muted-foreground text-xs">
            {t.card.updated.replace(
              "{time}",
              formatRelative(assessment.analyzedAt),
            )}
          </span>
        </div>

        <div className="flex flex-col gap-4">
          {assessment.summary ? (
            <InfoSection
              icon={<SparklesIcon className="size-4" aria-hidden />}
              title={t.card.sections.summary}
              tone="info"
              items={[assessment.summary]}
            />
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <InfoSection
              icon={<CheckCircle2Icon className="size-4" aria-hidden />}
              title={t.card.sections.recommendations}
              items={assessment.recommendations}
            />
            <InfoSection
              icon={<InfoIcon className="size-4" aria-hidden />}
              title={t.card.sections.gaps}
              tone="warning"
              items={assessment.gaps}
            />
          </div>

          <InfoSection
            icon={<GraduationCapIcon className="size-4" aria-hidden />}
            title={t.card.sections.education}
            tone="education"
            items={assessment.education}
          />
        </div>
      </div>
    </Card>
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
      className={`flex flex-col gap-2 rounded-lg border p-3 ${toneStyles[tone]}`}
    >
      <div className="flex items-center gap-2 font-semibold text-sm">
        <span>{icon}</span>
        <span>{title}</span>
      </div>
      <Separator className="opacity-60" />
      <ul className="space-y-2 text-sm leading-relaxed">
        {items.map((item) => {
          const slug = item
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "");
          const hash = Array.from(item).reduce(
            (acc, char, position) => acc + char.charCodeAt(0) * (position + 1),
            0,
          );
          return (
            <li
              key={`${title}-${slug || "item"}-${hash}`}
              className="flex gap-2"
            >
              <span
                className="mt-1.5 size-1.5 rounded-full bg-current"
                aria-hidden
              />
              <span>{item}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function formatRelative(date: string) {
  try {
    return formatDistanceToNowStrict(parseISO(date), { addSuffix: true });
  } catch {
    return date;
  }
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
