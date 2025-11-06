import { formatDistanceToNowStrict, parseISO } from "date-fns";
import {
  CheckCircle2Icon,
  GraduationCapIcon,
  InfoIcon,
  ScaleIcon,
  SparklesIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useMemo } from "react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import {
  data,
  redirect,
  useNavigate,
  useRouteLoaderData,
  useSubmit,
} from "react-router";
import { toast } from "sonner";

import { ProgressRing } from "~/components/patient/progress-ring";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Separator } from "~/components/ui/separator";
import { isPatientRole } from "~/lib/constants/roles";
import {
  computeGuidelineStats,
  type GuidelineAssessment,
  type GuidelineSummaryStats,
  getGuidelineAssessments,
} from "~/lib/services/guideline-assessments.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";

export const middleware = [requireAuth];

type DashboardLayoutLoaderData = {
  profile?: {
    preferredName: string | null;
  } | null;
};

type LoaderData = {
  assessments: GuidelineAssessment[];
  stats: GuidelineSummaryStats;
  patient: {
    name: string | null;
  };
};

const LAYOUT_ROUTE_ID = "routes/dashboard/layout";
const GUIDELINES_ROUTE = "/dashboard/guidelines" as const;

export const meta: MetaFunction = () => [
  { title: "NCCN guideline comparison" },
];

export const handle = {
  breadcrumb: () => ({
    label: "Guidelines",
    to: GUIDELINES_ROUTE,
  }),
};

export async function loader(_: LoaderFunctionArgs) {
  const { user } = requireUser();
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

export default function GuidelinesRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const { assessments, stats, patient } = loaderData;
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>(LAYOUT_ROUTE_ID) ?? null;
  const preferredName =
    layoutData?.profile?.preferredName ?? patient.name ?? "there";
  const navigate = useNavigate();
  const submit = useSubmit();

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
          title="No guideline assessments yet"
          description="As Polaris reviews more documents, NCCN guideline comparisons will appear here with compliance details."
          icon={<ScaleIcon className="size-5" aria-hidden />}
          cta={{ label: "Upload documents", to: "/dashboard/documents" }}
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
              NCCN guideline comparison
            </CardTitle>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {preferredName}, Polaris translated NCCN guidance into actionable
              scorecards so you can see where care plans align and where
              follow-up is needed.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="capitalize">
              {latestAssessment?.overallAssessment ?? "insight pending"}
            </Badge>
            {latestAssessment ? (
              <span className="text-muted-foreground text-xs">
                Updated {formatRelative(latestAssessment.analyzedAt)}
              </span>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-[220px,1fr]">
          <div className="flex flex-col items-center gap-4 rounded-xl border border-border/60 bg-muted/30 p-4 text-center">
            <ProgressRing
              value={stats.averageScore ?? 0}
              label="Average compliance"
              tone={readinessTone as "primary" | "emerald" | "sky" | "amber"}
              caption={
                stats.total > 0
                  ? `${stats.total} guideline${stats.total === 1 ? "" : "s"} reviewed`
                  : undefined
              }
            />
            <div className="flex flex-col gap-2 text-muted-foreground text-xs">
              <span>
                <strong className="text-foreground">
                  {stats.compliantCount}
                </strong>{" "}
                aligned
              </span>
              <span>
                <strong className="text-foreground">
                  {stats.partialCount}
                </strong>{" "}
                partial progress
              </span>
              <span>
                <strong className="text-foreground">
                  {stats.needsAttentionCount}
                </strong>{" "}
                need attention
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background p-5 shadow-sm">
            <p className="font-medium text-foreground text-sm">
              How Polaris checks compliance
            </p>
            <p className="text-muted-foreground text-sm leading-relaxed">
              We align your documented therapies, biomarkers, and follow-up plan
              against the NCCN pathway for your cancer type. Scorecards
              highlight what’s on track, what’s partially complete, and which
              guideline components need follow-up.
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">NCCN-referenced</Badge>
              <Badge variant="outline">Document sourced</Badge>
              <Badge variant="outline">Care team ready</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  toast.message("Assistant ready", {
                    description:
                      "Tell the assistant which guideline to deep dive and it will draft talking points.",
                  });
                  navigate("/dashboard/assistant");
                }}
              >
                Ask the assistant
              </Button>
              <Button
                variant="outline"
                onClick={() => submit(null, { action: "/dashboard/documents" })}
              >
                Review source documents
              </Button>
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
            Compliance score {assessment.complianceScore ?? "n/a"} / 100
          </p>
        </div>
        <Badge variant="secondary" className="capitalize">
          {assessment.overallAssessment ?? "status pending"}
        </Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-[160px,1fr]">
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border/60 bg-muted/30 p-4">
          <ProgressRing
            value={assessment.complianceScore ?? 0}
            label="Guideline readiness"
            tone={tone}
            size={140}
          />
          <span className="text-muted-foreground text-xs">
            Assessed {formatRelative(assessment.analyzedAt)}
          </span>
        </div>

        <div className="flex flex-col gap-4">
          {assessment.summary ? (
            <InfoSection
              icon={<SparklesIcon className="size-4" aria-hidden />}
              title="Summary"
              tone="info"
              items={[assessment.summary]}
            />
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <InfoSection
              icon={<CheckCircle2Icon className="size-4" aria-hidden />}
              title="Recommendations"
              items={assessment.recommendations}
            />
            <InfoSection
              icon={<InfoIcon className="size-4" aria-hidden />}
              title="Gaps to address"
              tone="warning"
              items={assessment.gaps}
            />
          </div>

          <InfoSection
            icon={<GraduationCapIcon className="size-4" aria-hidden />}
            title="Education"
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
