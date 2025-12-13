import { formatDistanceToNowStrict, parseISO } from "date-fns";
import {
  ArrowLeftIcon,
  BeakerIcon,
  Building2Icon,
  ExternalLinkIcon,
  Loader2Icon,
  MapPinIcon,
  ShieldCheckIcon,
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
import { Progress } from "~/components/ui/progress";
import { Separator } from "~/components/ui/separator";
import { isPatientRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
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
  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  recordAiLanguageResolution({
    env: context.cloudflare?.env,
    feature: "trials.single",
    userRole: user.role,
    resolution: languageResolution,
  });
  const language = languageResolution.language;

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

  const therapyCategory = deriveTherapyCategory(trial);
  const matchedDistance = trial.matchedAt
    ? formatDistanceToNowStrict(parseISO(trial.matchedAt), { addSuffix: true })
    : null;
  const notProvided = detailT?.labels.notSpecified ?? "Not specified";
  const statusLabel = trial.status ?? notProvided;
  const phaseLabel = trial.phase ?? notProvided;
  const groupingCopy: Record<
    "targeted" | "immunotherapy" | "cell",
    string | undefined
  > = detailT?.therapyFocus ?? {
    targeted: undefined,
    immunotherapy: undefined,
    cell: undefined,
  };
  const groupLabel =
    (therapyCategory && groupingCopy[therapyCategory]) ||
    (therapyCategory === "targeted"
      ? "Targeted therapy focus"
      : therapyCategory === "immunotherapy"
        ? "Immunotherapy focus"
        : therapyCategory === "cell"
          ? "Cell therapy focus"
          : null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link to={href("/dashboard/trials")} prefetch="intent">
            <ArrowLeftIcon className="mr-2 size-4" aria-hidden />
            Back to trials
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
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
            {statusLabel}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="h-full">
          <CardHeader className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2 text-2xl">
                  <BeakerIcon className="size-5" />
                  {trial.title}
                </CardTitle>
                <CardDescription className="flex flex-wrap items-center gap-2">
                  <a
                    href={ctgovUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                  >
                    NCT {trial.nctId}
                    <ExternalLinkIcon className="size-3" aria-hidden />
                  </a>
                  <span>·</span>
                  <span>{phaseLabel}</span>
                </CardDescription>
              </div>
              {groupLabel ? (
                <Badge variant="outline" className="capitalize">
                  {groupLabel}
                </Badge>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="capitalize">
                {trial.decision}
              </Badge>
              <Badge variant="outline">
                {(detailT?.labels.score ?? "Score") +
                  ` ${Math.round(trial.rankingScore)}/100`}
              </Badge>
              <Badge variant="outline">
                {matchedDistance
                  ? (detailT?.labels.matchedOn ?? "Matched {time}").replace(
                      "{time}",
                      matchedDistance,
                    )
                  : (detailT?.labels.matchedUnknown ??
                    "Match timing unavailable")}
              </Badge>
            </div>
            <Progress
              value={Math.min(Math.max(trial.rankingScore, 0), 100)}
              className="h-2"
              aria-label={detailT?.labels.matchStrength ?? "Match strength"}
            />
          </CardHeader>
          <CardContent className="space-y-8">
            <DetailSection
              title={detailT?.sections.whyFit ?? "Why this may fit you"}
              icon={<ShieldCheckIcon className="size-4 text-emerald-600" />}
              body={
                <>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {trial.rationale ??
                      detailT?.fallbacks?.rationale ??
                      "Eligibility summary will appear here once assessed."}
                  </p>
                  {trial.matchedCriteria.length > 0 && (
                    <PillList
                      items={trial.matchedCriteria}
                      label={
                        detailT?.labels.matchedCriteria ?? "Matched criteria"
                      }
                      badgeVariant="outline"
                    />
                  )}
                </>
              }
            />

            <DetailSection
              title={detailT?.sections.doubleCheck ?? "What to double-check"}
              icon={<SparklesIcon className="size-4 text-amber-600" />}
              body={
                trial.missingInformation.length > 0 ? (
                  <PillList
                    items={trial.missingInformation}
                    label={
                      detailT?.sections.missingInfo ?? "Missing information"
                    }
                    badgeVariant="outline"
                    badgeClassName="bg-amber-50 text-amber-800 dark:bg-amber-950"
                  />
                ) : (
                  <p className="text-muted-foreground text-sm">
                    {detailT?.fallbacks?.noMissing ??
                      "No gaps flagged. Your care team can confirm final eligibility."}
                  </p>
                )
              }
            />

            <DetailSection
              title={detailT?.sections.participation ?? "Participation basics"}
              icon={<MapPinIcon className="size-4 text-sky-600" />}
              body={
                <div className="grid gap-4 sm:grid-cols-2">
                  <DetailRow
                    label={detailT?.labels.location ?? "Location"}
                    value={trial.location ?? notProvided}
                  />
                  <DetailRow
                    label={detailT?.labels.sponsor ?? "Sponsor"}
                    value={trial.sponsor ?? notProvided}
                  />
                  <DetailRow
                    label={detailT?.labels.status ?? "Status"}
                    value={statusLabel}
                  />
                  <DetailRow
                    label={detailT?.labels.phase ?? "Phase"}
                    value={phaseLabel}
                  />
                  <DetailRow
                    label={detailT?.labels.origin ?? "Matched via"}
                    value={trial.originHint ?? "Polaris matching"}
                  />
                  <DetailRow
                    label={detailT?.labels.matchedOn ?? "Matched on"}
                    value={matchedDistance ?? notProvided}
                  />
                </div>
              }
            />

            <DetailSection
              title={detailT?.sections.nextSteps ?? "Next steps"}
              icon={<Building2Icon className="size-4 text-indigo-600" />}
              body={
                <div className="flex flex-wrap gap-3">
                  <Button asChild variant="default">
                    <a
                      href={ctgovUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2"
                    >
                      <ExternalLinkIcon className="size-4" aria-hidden />
                      View on ClinicalTrials.gov
                    </a>
                  </Button>

                  {needsAssessment && (
                    <assessFetcher.Form method="post">
                      <input
                        type="hidden"
                        name="_intent"
                        value="assess-trial"
                      />
                      <input type="hidden" name="trialId" value={trial.id} />
                      <input type="hidden" name="language" value={language} />
                      <Button
                        type="submit"
                        variant="outline"
                        disabled={isAssessing}
                        className="gap-2"
                      >
                        {isAssessing ? (
                          <Loader2Icon
                            className="size-4 animate-spin"
                            aria-hidden
                          />
                        ) : (
                          <SparklesIcon className="size-4" aria-hidden />
                        )}
                        {isAssessing
                          ? (detailT?.buttons?.assessing ?? "Assessing...")
                          : (detailT?.buttons?.rerun ?? "Re-run assessment")}
                      </Button>
                    </assessFetcher.Form>
                  )}
                </div>
              }
              footer={
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {detailT?.notes?.safety ??
                    "These details are informational. Confirm eligibility and logistics with your care team and the trial coordinator."}
                </p>
              }
            />
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <SparklesIcon className="size-4" />
              {detailT?.summary?.title ?? "Summary"}
            </CardTitle>
            <CardDescription>
              {detailT?.summary?.description ??
                "Key facts to share with caregivers or clinicians."}
            </CardDescription>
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
              label={detailT?.labels.therapyFocus ?? "Therapy focus"}
              value={
                groupLabel ?? detailT?.labels.therapyFocusUnknown ?? notProvided
              }
            />
            <DetailRow
              label={detailT?.labels.status ?? "Status"}
              value={statusLabel}
            />
            <DetailRow
              label={detailT?.labels.score ?? "Score"}
              value={`${Math.round(trial.rankingScore)}/100`}
            />
            <DetailRow
              label={detailT?.labels.location ?? "Location"}
              value={trial.location ?? notProvided}
            />
            {trial.missingInformation.length > 0 && (
              <PillList
                items={trial.missingInformation.slice(0, 5)}
                label={
                  detailT?.labels.needsClarification ?? "Needs clarification"
                }
                badgeVariant="outline"
                badgeClassName="bg-amber-50 text-amber-800 dark:bg-amber-950"
              />
            )}
            <Separator />
            <p className="text-muted-foreground text-xs leading-relaxed">
              {detailT?.notes?.focus ??
                "We focus on targeted therapy, immunotherapy, and cell therapy trials first. Re-run matching if new records or biomarkers are available."}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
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

function DetailSection({
  title,
  icon,
  body,
  footer,
}: {
  title: string;
  icon: ReactNode;
  body: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-lg border border-border/60 p-4">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="font-semibold text-base">{title}</h3>
      </div>
      <div className="space-y-2">{body}</div>
      {footer ? <div>{footer}</div> : null}
    </section>
  );
}

function PillList({
  label,
  items,
  badgeVariant = "outline",
  badgeClassName,
}: {
  label: string;
  items: string[];
  badgeVariant?: "outline" | "secondary" | "default";
  badgeClassName?: string;
}) {
  if (!items.length) return null;
  return (
    <div className="space-y-2">
      <p className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <Badge
            key={item}
            variant={badgeVariant}
            className={cn("h-auto whitespace-normal", badgeClassName)}
          >
            {item}
          </Badge>
        ))}
      </div>
    </div>
  );
}

function deriveTherapyCategory(
  trial: TrialDetail,
): "targeted" | "immunotherapy" | "cell" | null {
  const sourceText = (
    [...trial.matchedCriteria, trial.rationale ?? ""].join(" ") || ""
  ).toLowerCase();

  if (sourceText.match(/cell therapy|car[-\s]?t|t[-\s]?cell/)) {
    return "cell";
  }
  if (sourceText.match(/immuno|checkpoint|pd-?l1|ctla-?4|tmb|msi/)) {
    return "immunotherapy";
  }
  if (sourceText.match(/targeted|mutation|variant|her2|egfr|alk|braf/)) {
    return "targeted";
  }

  return null;
}

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
