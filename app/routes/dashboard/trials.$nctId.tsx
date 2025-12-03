import { formatDistanceToNowStrict, parseISO } from "date-fns";
import {
  ArrowLeftIcon,
  BeakerIcon,
  CompassIcon,
  ExternalLinkIcon,
  Loader2Icon,
  SparklesIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import {
  data,
  href,
  Link,
  redirect,
  useFetcher,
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
import { Separator } from "~/components/ui/separator";
import { isPatientRole } from "~/lib/constants/roles";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import {
  getPatientTrialDetail,
  getPatientTrialMatchById,
} from "~/lib/services/clinical-trials.server";
import { triggerSingleTrialAssessment } from "~/lib/services/trial-matching.worker.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/trials.$nctId";

type TrialDetail = Exclude<
  Awaited<ReturnType<typeof getPatientTrialDetail>>,
  null
>;

export const meta: Route.MetaFunction = ({ data: loaderData }) => {
  const trial = loaderData as TrialDetail | undefined;
  const title =
    trial?.title ?? (trial?.nctId ? `NCT ${trial.nctId}` : "Trial Details");
  return [{ title: `${title} · Trials` }];
};

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: TrialDetail | undefined,
  ) => {
    const label = loaderData?.title ?? t("dashboard.trials.detailModal.title");
    return [
      {
        label: t("dashboard.trials.breadcrumb"),
        to: href("/dashboard/trials"),
      },
      { label },
    ];
  },
};

export async function loader({ params, request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const nctId = params.nctId;

  if (!nctId) {
    throw new Response("Missing NCT ID", { status: 400 });
  }

  const trial = await getPatientTrialDetail(user.id, nctId);
  if (!trial) {
    throw new Response("Trial not found", { status: 404 });
  }

  return data(trial as TrialDetail);
}

export async function action({
  request,
  params,
  context,
}: Route.ActionArgs & { context: { cloudflare: { env: Env } } }) {
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }

  const formData = await request.formData();
  const intent = formData.get("_intent");
  const languageInput = formData.get("language");
  const language =
    typeof languageInput === "string" && isLanguageCode(languageInput)
      ? languageInput
      : DEFAULT_LANGUAGE;

  if (intent === "assess-trial") {
    const trialId = formData.get("trialId");
    const nctId = params.nctId;

    if (typeof trialId !== "string" || !trialId) {
      return data({ error: "Trial ID is required" }, { status: 400 });
    }

    if (!nctId) {
      return data({ error: "NCT ID is required" }, { status: 400 });
    }

    const normalizedNctId = nctId.trim().toUpperCase();
    const match = await getPatientTrialMatchById(user.id, trialId);
    const matchNctId = match?.nctId?.trim().toUpperCase();
    if (!match || matchNctId !== normalizedNctId) {
      return data({ error: "Trial not found" }, { status: 404 });
    }

    const env = context.cloudflare?.env;
    if (!env) {
      return data(
        { success: false, error: "Cloudflare environment unavailable." },
        { status: 500 },
      );
    }

    try {
      const { jobId } = await triggerSingleTrialAssessment(env, {
        patientId: user.id,
        trialId: match.id,
        nctId: match.nctId,
        requestedBy: user.id,
        userRole: user.role,
        language,
      });
      return data({ success: true, jobId });
    } catch (error) {
      console.error("Failed to trigger single trial assessment", error);
      return data(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to assess trial. Please try again.",
        },
        { status: 500 },
      );
    }
  }

  return data({ error: "Unsupported action." }, { status: 400 });
}

export default function TrialDetailRoute({
  loaderData: trial,
}: Route.ComponentProps) {
  const t = useTranslations().dashboard.trials;
  const { language } = useI18n();
  const detailT = t?.detailModal;
  const ctgovUrl = `https://clinicaltrials.gov/study/${trial.nctId}`;

  const assessFetcher = useFetcher<{
    success?: boolean;
    error?: string;
    jobId?: string;
  }>();
  const isAssessing = assessFetcher.state !== "idle";
  const wasAssessing = useRef(false);
  const revalidator = useRevalidator();

  // Check if trial needs assessment (has "Manual review required" in rationale)
  const needsAssessment = trial.rationale?.includes("Manual review required");

  useEffect(() => {
    const submitting = assessFetcher.state !== "idle";
    if (wasAssessing.current && !submitting) {
      if (assessFetcher.data?.success) {
        toast.success(
          "Assessment started. The page will refresh when complete.",
        );
        revalidator.revalidate();
      } else if (assessFetcher.data?.error) {
        toast.error(assessFetcher.data.error);
      }
    }
    wasAssessing.current = submitting;
  }, [assessFetcher.data, assessFetcher.state, revalidator]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link to={href("/dashboard/trials")} prefetch="intent">
            <ArrowLeftIcon className="mr-2 size-4" aria-hidden />
            Back to trials
          </Link>
        </Button>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary" className="capitalize">
            {trial.source === "match"
              ? (t?.eligibility.badge.recommendation ??
                "Polaris recommendation")
              : (t?.eligibility.badge.research ?? "Deep research")}
          </Badge>
          <Badge
            variant={trial.isRecruiting ? "default" : "outline"}
            className={
              trial.isRecruiting ? "bg-emerald-600 text-emerald-50" : ""
            }
          >
            {trial.status ?? detailT?.labels.notSpecified ?? "Status unknown"}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <TrialOverviewPanel
          trial={trial}
          ctgovUrl={ctgovUrl}
          t={t}
          needsAssessment={needsAssessment}
          assessFetcher={assessFetcher}
          isAssessing={isAssessing}
          language={language}
        />
        <TrialSummaryPanel trial={trial} ctgovUrl={ctgovUrl} t={t} />
      </div>
    </div>
  );
}

function TrialOverviewPanel({
  trial,
  ctgovUrl,
  t,
  needsAssessment,
  assessFetcher,
  isAssessing,
  language,
}: {
  trial: TrialDetail;
  ctgovUrl: string;
  t: ReturnType<typeof useTranslations>["dashboard"]["trials"];
  needsAssessment: boolean | undefined;
  assessFetcher: ReturnType<typeof useFetcher>;
  isAssessing: boolean;
  language: string;
}) {
  const detailT = t?.detailModal;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <BeakerIcon className="size-5" />
          {trial.title}
        </CardTitle>
        <CardDescription className="flex items-center gap-2">
          <a
            href={ctgovUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
          >
            NCT {trial.nctId}
            <ExternalLinkIcon className="size-3" aria-hidden />
          </a>
          {trial.phase && ` · ${trial.phase}`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Eligibility Assessment Section */}
        <section className="space-y-4">
          <h3 className="font-semibold text-base">
            {detailT?.sections.eligibility ?? "Eligibility Assessment"}
          </h3>

          <DetailRow
            label={detailT?.labels.decision ?? "Decision"}
            value={
              <Badge variant="secondary" className="capitalize">
                {trial.decision}
              </Badge>
            }
          />

          <DetailRow
            label={detailT?.labels.score ?? "Score"}
            value={`${Math.round(trial.rankingScore)}/100`}
          />

          {trial.rationale && (
            <DetailRow
              label={detailT?.labels.rationale ?? "Rationale"}
              value={
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {trial.rationale}
                </p>
              }
            />
          )}
        </section>

        {trial.matchedCriteria.length > 0 && (
          <>
            <Separator />
            <section className="space-y-4">
              <h3 className="font-semibold text-base">
                {detailT?.sections.criteria ?? "Matched Criteria"}
              </h3>
              <div className="flex flex-col gap-2">
                {trial.matchedCriteria.map((criterion) => (
                  <Badge
                    key={criterion}
                    variant="outline"
                    className="shrink whitespace-normal text-left"
                  >
                    {criterion}
                  </Badge>
                ))}
              </div>
            </section>
          </>
        )}

        {trial.missingInformation.length > 0 && (
          <>
            <Separator />
            <section className="space-y-4">
              <h3 className="font-semibold text-base">
                {detailT?.sections.missingInfo ?? "Missing Information"}
              </h3>
              <div className="flex flex-col gap-2">
                {trial.missingInformation.map((info) => (
                  <Badge
                    key={info}
                    variant="outline"
                    className="shrink whitespace-normal bg-amber-50 text-left dark:bg-amber-950"
                  >
                    {info}
                  </Badge>
                ))}
              </div>
            </section>
          </>
        )}

        <Separator />

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="default">
            <a
              href={ctgovUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2"
            >
              <ExternalLinkIcon className="size-4" aria-hidden />
              {detailT?.viewOnCtGov ?? "View on ClinicalTrials.gov"}
            </a>
          </Button>

          {needsAssessment && (
            <assessFetcher.Form method="post">
              <input type="hidden" name="_intent" value="assess-trial" />
              <input type="hidden" name="trialId" value={trial.id} />
              <input type="hidden" name="language" value={language} />
              <Button
                type="submit"
                variant="outline"
                disabled={isAssessing}
                className="gap-2"
              >
                {isAssessing ? (
                  <Loader2Icon className="size-4 animate-spin" aria-hidden />
                ) : (
                  <SparklesIcon className="size-4" aria-hidden />
                )}
                {isAssessing ? "Assessing..." : "Assess Now"}
              </Button>
            </assessFetcher.Form>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function TrialSummaryPanel({
  trial,
  ctgovUrl,
  t,
}: {
  trial: TrialDetail;
  ctgovUrl: string;
  t: ReturnType<typeof useTranslations>["dashboard"]["trials"];
}) {
  const detailT = t?.detailModal;
  const matchedDistance = trial.matchedAt
    ? formatDistanceToNowStrict(parseISO(trial.matchedAt), {
        addSuffix: true,
      })
    : null;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <SparklesIcon className="size-4" />
          {detailT?.sections.overview ?? "Overview"}
        </CardTitle>
        <CardDescription>Trial details and metadata</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <DetailRow
          label={detailT?.labels.nctId ?? "NCT ID"}
          value={
            <a
              href={ctgovUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
            >
              {trial.nctId}
              <ExternalLinkIcon className="size-3" aria-hidden />
            </a>
          }
        />

        <DetailRow
          label={detailT?.labels.status ?? "Status"}
          value={
            trial.status ?? detailT?.labels.notSpecified ?? "Not specified"
          }
        />

        {trial.phase && (
          <DetailRow
            label={detailT?.labels.phase ?? "Phase"}
            value={trial.phase}
          />
        )}

        <DetailRow
          label={detailT?.labels.location ?? "Location"}
          value={
            trial.location ?? detailT?.labels.notSpecified ?? "Not specified"
          }
        />

        {trial.sponsor && (
          <DetailRow
            label={detailT?.labels.sponsor ?? "Sponsor"}
            value={trial.sponsor}
          />
        )}

        {trial.originHint && (
          <DetailRow
            label={detailT?.labels.origin ?? "Matched via"}
            value={trial.originHint}
          />
        )}

        <DetailRow
          label={detailT?.labels.score ?? "Score"}
          value={`${Math.round(trial.rankingScore)}/100`}
        />

        {trial.matchLevel && (
          <DetailRow
            label={detailT?.labels.matchLevel ?? "Match Level"}
            value={
              <Badge variant="secondary" className="capitalize">
                {trial.matchLevel}
              </Badge>
            }
          />
        )}

        {matchedDistance && (
          <DetailRow
            label={detailT?.labels.matchedOn ?? "Matched on"}
            value={matchedDistance}
          />
        )}

        <Separator />

        <div className="space-y-2">
          <p className="font-semibold text-sm">External Resources</p>
          <Button asChild variant="outline" size="sm" className="w-full">
            <a
              href={ctgovUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2"
            >
              <CompassIcon className="size-4" aria-hidden />
              Visit ClinicalTrials.gov
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="font-medium text-muted-foreground text-sm">{label}</dt>
      <dd className="text-foreground text-sm">
        {typeof value === "string" ? value : value}
      </dd>
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
