import {
  AlertCircleIcon,
  ArrowLeftIcon,
  BeakerIcon,
  Building2Icon,
  ExternalLinkIcon,
  Loader2Icon,
  MapPinIcon,
  SparklesIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  data,
  href,
  Link,
  redirect,
  useFetcher,
  useParams,
} from "react-router";
import { toast } from "sonner";
import { PurchaseCreditsDialog } from "~/components/billing";
import { TrialEligibilityNotice } from "~/components/dashboard/trials/TrialsPageSections";
import { PageHeader } from "~/components/layout/page-header";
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
import { useAuthUser } from "~/hooks/use-auth-user";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { isPatientRole } from "~/lib/constants/roles";
import { useTrialRunSelection } from "~/lib/hooks/use-trial-run-selection";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { formatTranslation } from "~/lib/i18n/format";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { createLogger } from "~/lib/observability/logger";
import {
  getPatientTrialDetail,
  getPublishedPatientTrialMatchById,
} from "~/lib/services/clinical-trials.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { selectedTrialPublication } from "~/lib/services/trial-matching/selection.server";
import { triggerSingleTrialAssessment } from "~/lib/services/trial-matching.worker.server";
import { cn } from "~/lib/utils";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/trials.$nctId";

const logger = /* @__PURE__ */ createLogger("dashboard.trials.$nctId");

type TrialDetail = Exclude<
  Awaited<ReturnType<typeof getPatientTrialDetail>>,
  null
>;

export const meta: Route.MetaFunction = ({ data: loaderData, matches }) => {
  const trial = loaderData as TrialDetail | undefined;
  const dictionary = getMetaDictionary(matches)?.dashboard?.trials;
  const title =
    trial?.title ??
    (trial?.nctId ? `NCT ${trial.nctId}` : dictionary?.detailModal?.title);
  if (typeof title !== "string") return pageTitle();
  if (typeof dictionary?.breadcrumb !== "string") return pageTitle(title);
  return [{ title: `${title} · ${dictionary.breadcrumb}` }];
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
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const nctId = params.nctId;

  if (!nctId) {
    throw new Response(null, { status: 400 });
  }

  const publishedJob = await selectedTrialPublication(request, user.id);
  const trial = await getPatientTrialDetail(
    user.id,
    nctId,
    publishedJob
      ? { ...publishedJob, resultSetId: publishedJob.id }
      : undefined,
  );
  if (!trial) {
    throw new Response(null, { status: 404 });
  }

  return data(trial as TrialDetail);
}

export async function action({
  request,
  params,
  context,
}: Route.ActionArgs & { context: { cloudflare: { env: Env } } }) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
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
  const actionsT = getMergedDictionary(language).dashboard.trials.actions;

  if (intent === "assess-trial") {
    const trialId = formData.get("trialId");
    const nctId = params.nctId;

    if (typeof trialId !== "string" || !trialId) {
      return data({ error: actionsT.trialIdRequired }, { status: 400 });
    }

    if (!nctId) {
      return data({ error: actionsT.nctIdRequired }, { status: 400 });
    }

    const normalizedNctId = nctId.trim().toUpperCase();
    const publishedJob = await selectedTrialPublication(request, user.id);
    const match = await getPublishedPatientTrialMatchById(
      user.id,
      trialId,
      publishedJob ? { ...publishedJob, resultSetId: publishedJob.id } : null,
    );
    const matchNctId = match?.nctId?.trim().toUpperCase();
    if (!match || matchNctId !== normalizedNctId) {
      return data({ error: actionsT.trialNotFound }, { status: 404 });
    }

    const env = context.cloudflare?.env;
    if (!env) {
      return data(
        { success: false, error: actionsT.cloudflareError },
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
      if (error instanceof PaymentRequiredError) {
        return data({
          success: false,
          error: "payment_required",
          creditBalance: error.creditBalance,
          freeTrialRemaining: error.freeTrialRemaining,
        });
      }
      logger.error(
        "Failed to trigger single trial assessment",
        undefined,
        error,
      );
      return data(
        {
          success: false,
          error: error instanceof Error ? error.message : actionsT.assessError,
        },
        { status: 500 },
      );
    }
  }

  return data({ error: actionsT.unsupportedAction }, { status: 400 });
}

export default function TrialDetailRoute({
  loaderData: trial,
}: Route.ComponentProps) {
  const { proxyPatientId } = useParams();
  const translations = useTranslations();
  const t = translations.dashboard.trials;
  const commonT = translations.common;
  const trialsBasePath = proxyPatientId
    ? `/dashboard/managed-patients/${proxyPatientId}/trials`
    : href("/dashboard/trials");
  const { language } = useI18n();
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const detailT = t.detailModal;
  const ctgovUrl = `https://clinicaltrials.gov/study/${trial.nctId}`;

  const assessFetcher = useFetcher<{
    success?: boolean;
    error?: string;
    jobId?: string;
    creditBalance?: number;
    freeTrialRemaining?: number;
  }>();
  const { user } = useAuthUser();
  const { observeTrial, pendingTrialId, suffix, cachedLabel } =
    useTrialRunSelection(proxyPatientId ?? user.id);
  const isAssessing = assessFetcher.state !== "idle" || Boolean(pendingTrialId);
  const wasAssessing = useRef(false);
  const submittedTrial = useRef<string | null>(null);
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);

  const needsAssessment = trial.needsAssessment;
  const paymentRequiredData =
    assessFetcher.data?.error === "payment_required" &&
    typeof assessFetcher.data.creditBalance === "number" &&
    typeof assessFetcher.data.freeTrialRemaining === "number"
      ? assessFetcher.data
      : null;

  useEffect(() => {
    const submitting = assessFetcher.state !== "idle";
    if (!wasAssessing.current && submitting) submittedTrial.current = trial.id;
    if (
      wasAssessing.current &&
      !submitting &&
      submittedTrial.current === trial.id
    ) {
      if (assessFetcher.data?.success && assessFetcher.data.jobId) {
        toast.success(t.toasts.assessmentStarted);
        observeTrial(assessFetcher.data.jobId, trial.id, trial.resultSetId);
      } else if (assessFetcher.data?.error) {
        toast.error(
          assessFetcher.data.error === "payment_required"
            ? t.matching.paymentRequiredToast
            : assessFetcher.data.error,
        );
      }
    }
    wasAssessing.current = submitting;
  }, [
    assessFetcher.data,
    assessFetcher.state,
    observeTrial,
    trial.id,
    trial.resultSetId,
    t.matching.paymentRequiredToast,
    t.toasts.assessmentStarted,
  ]);

  useEffect(() => {
    if (paymentRequiredData) {
      setShowPurchaseDialog(true);
    }
  }, [paymentRequiredData]);

  const therapyCategory = deriveTherapyCategory(trial);
  const matchedDistance = trial.matchedAt
    ? formatRelativeTime(trial.matchedAt)
    : null;
  const notProvided = detailT.labels.notSpecified;
  const statusLabel = trial.status
    ? `${trial.nctId} · ${trial.status}`
    : notProvided;
  const phaseLabel = trial.phase ?? notProvided;
  const groupLabel = therapyCategory
    ? detailT.therapyFocus[therapyCategory]
    : null;
  const originLabel =
    trial.originHint ??
    (trial.source === "match"
      ? t.eligibility.badge.recommendation
      : t.eligibility.badge.research);

  return (
    <>
      {cachedLabel && <p role="status">{cachedLabel}</p>}
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link to={trialsBasePath + suffix} prefetch="intent">
              <ArrowLeftIcon
                className="me-2 size-4 rtl:rotate-180"
                aria-hidden
              />
              {commonT.actions.back}
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="capitalize">
              {trial.source === "match"
                ? t.eligibility.badge.recommendation
                : t.eligibility.badge.research}
            </Badge>
            <Badge variant="outline">{statusLabel}</Badge>
          </div>
        </div>

        <TrialEligibilityNotice t={t} />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Card className="h-full">
            <CardHeader className="space-y-3">
              <PageHeader
                size="lg"
                title={
                  <span className="inline-flex items-center gap-2">
                    <BeakerIcon className="size-5" aria-hidden />
                    {trial.title}
                  </span>
                }
                description={
                  <span className="flex flex-wrap items-center gap-2">
                    <a
                      href={ctgovUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-link underline-offset-4 hover:underline"
                    >
                      {t.card.nctPrefix} {trial.nctId}
                      <ExternalLinkIcon className="size-3" aria-hidden />
                    </a>
                    <span aria-hidden>·</span>
                    <span>{phaseLabel}</span>
                  </span>
                }
                actions={
                  groupLabel ? (
                    <Badge variant="outline" className="capitalize">
                      {groupLabel}
                    </Badge>
                  ) : null
                }
              />
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="capitalize">
                  {detailT.labels.decision}: {trial.decision}
                </Badge>
                <Badge variant="outline">
                  {t.eligibility.labels.score}{" "}
                  {formatTranslation(detailT.labels.scoreValueTemplate, {
                    score: Math.round(trial.rankingScore),
                  })}
                </Badge>
                <Badge variant="outline">
                  {matchedDistance
                    ? formatTranslation(t.eligibility.labels.matchedOn, {
                        time: matchedDistance,
                      })
                    : detailT.labels.matchedUnknown}
                </Badge>
              </div>
              <Progress
                value={Math.min(Math.max(trial.rankingScore, 0), 100)}
                className="h-2"
                aria-label={t.eligibility.labels.score}
              />
            </CardHeader>
            <CardContent className="space-y-8">
              <DetailSection
                title={detailT.sections.doubleCheck}
                icon={<AlertCircleIcon className="size-4 text-amber-600" />}
                body={
                  trial.missingInformation.length > 0 ? (
                    <PillList
                      items={trial.missingInformation}
                      label={t.eligibility.labels.nextSteps}
                      badgeVariant="outline"
                      badgeClassName="bg-amber-50 text-amber-800 dark:bg-amber-950"
                    />
                  ) : (
                    <p className="text-muted-foreground text-sm">
                      {t.eligibility.labels.nothingOutstanding}
                    </p>
                  )
                }
              />

              <DetailSection
                title={detailT.sections.whyFit}
                icon={<SparklesIcon className="size-4 text-slate-600" />}
                body={
                  <>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {trial.rationale ?? detailT.fallbacks.rationale}
                    </p>
                    {trial.matchedCriteria.length > 0 && (
                      <PillList
                        items={trial.matchedCriteria}
                        label={t.eligibility.labels.matchedCriteria}
                        badgeVariant="outline"
                      />
                    )}
                  </>
                }
              />

              <DetailSection
                title={detailT.sections.participation}
                icon={<MapPinIcon className="size-4 text-sky-600" />}
                body={
                  <div className="grid gap-4 sm:grid-cols-2">
                    <DetailRow
                      label={detailT.labels.location}
                      value={trial.location ?? notProvided}
                    />
                    <DetailRow
                      label={detailT.labels.sponsor}
                      value={trial.sponsor ?? notProvided}
                    />
                    <DetailRow
                      label={detailT.labels.status}
                      value={statusLabel}
                    />
                    <DetailRow
                      label={detailT.labels.phase}
                      value={phaseLabel}
                    />
                    <DetailRow
                      label={detailT.labels.origin}
                      value={originLabel}
                    />
                    <DetailRow
                      label={detailT.labels.matchedOn}
                      value={matchedDistance ?? notProvided}
                    />
                  </div>
                }
              />

              <DetailSection
                title={detailT.sections.nextSteps}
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
                        {detailT.viewOnCtGov}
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
                              className="size-4 animate-spin motion-reduce:animate-none"
                              aria-hidden
                            />
                          ) : (
                            <SparklesIcon className="size-4" aria-hidden />
                          )}
                          {isAssessing
                            ? detailT.buttons.assessing
                            : detailT.buttons.rerun}
                        </Button>
                      </assessFetcher.Form>
                    )}
                  </div>
                }
                footer={
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {detailT.notes.safety}
                  </p>
                }
              />
            </CardContent>
          </Card>

          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <SparklesIcon className="size-4" />
                {detailT.summary.title}
              </CardTitle>
              <CardDescription>{detailT.summary.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <DetailRow
                label={detailT.labels.nctId}
                value={
                  <a
                    href={ctgovUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-link underline-offset-4 hover:underline"
                  >
                    {trial.nctId}
                    <ExternalLinkIcon className="size-3" aria-hidden />
                  </a>
                }
              />
              <DetailRow
                label={detailT.labels.therapyFocus}
                value={
                  groupLabel ??
                  detailT.labels.therapyFocusUnknown ??
                  notProvided
                }
              />
              <DetailRow label={detailT.labels.status} value={statusLabel} />
              <DetailRow
                label={t.eligibility.labels.score}
                value={formatTranslation(detailT.labels.scoreValueTemplate, {
                  score: Math.round(trial.rankingScore),
                })}
              />
              <DetailRow
                label={detailT.labels.location}
                value={trial.location ?? notProvided}
              />
              {trial.missingInformation.length > 0 ? (
                <PillList
                  items={trial.missingInformation.slice(0, 5)}
                  label={t.eligibility.labels.nextSteps}
                  badgeVariant="outline"
                  badgeClassName="bg-amber-50 text-amber-800 dark:bg-amber-950"
                />
              ) : (
                <p className="rounded-md border border-amber-200/80 bg-amber-50/50 p-3 text-muted-foreground text-xs leading-relaxed dark:border-amber-900/70 dark:bg-amber-950/20">
                  {t.eligibility.labels.nothingOutstanding}
                </p>
              )}
              <Separator />
              <p className="text-muted-foreground text-xs leading-relaxed">
                {detailT.notes.focus}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
      <PurchaseCreditsDialog
        open={showPurchaseDialog}
        onOpenChange={setShowPurchaseDialog}
      />
    </>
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
      <p className="font-medium text-muted-foreground text-sm">{label}</p>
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

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
