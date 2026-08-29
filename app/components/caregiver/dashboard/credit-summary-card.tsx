import { CoinsIcon, GiftIcon } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";
import { getRunsFromCredits } from "~/lib/constants/credits";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { formatCountTranslation } from "~/lib/i18n/format";

export type CaregiverCreditSummary =
  | {
      status: "ready";
      balance: number;
      freeTrialRemaining: number;
      freeTrialLimit: number;
      lifetimeUsed: number;
    }
  | {
      status: "unavailable";
    };

export function CreditSummaryCard({
  summary,
  to,
}: {
  summary: CaregiverCreditSummary;
  to: string;
}) {
  const { language } = useI18n();
  const { dashboard } = useTranslations();
  const cardT = dashboard.caregiver.creditsCard;

  if (summary.status !== "ready") {
    return (
      <Card
        mobilePresentation="card"
        className="border-amber-200/70 bg-amber-50/50 py-5 dark:border-amber-900/70 dark:bg-amber-950/20"
      >
        <CardContent className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-200">
              <CoinsIcon className="size-5" aria-hidden />
            </div>
            <p className="font-semibold text-foreground text-sm">
              {cardT.title}
            </p>
          </div>
          <p className="text-muted-foreground text-sm">{cardT.unavailable}</p>
        </CardContent>
      </Card>
    );
  }

  const analysesRemaining = getRunsFromCredits(summary.balance);
  const freeTrialPercent =
    summary.freeTrialLimit > 0
      ? Math.round((summary.freeTrialRemaining / summary.freeTrialLimit) * 100)
      : 0;

  const analysesCopy = formatCountTranslation(
    cardT.analysesRemaining,
    analysesRemaining,
    language,
  );
  const freeTrialProgressCopy = cardT.freeTrialProgress
    .replace("{remaining}", String(summary.freeTrialRemaining))
    .replace("{total}", String(summary.freeTrialLimit));

  return (
    <Card
      mobilePresentation="card"
      className="border-amber-200/70 bg-amber-50/50 py-5 dark:border-amber-900/70 dark:bg-amber-950/20"
    >
      <CardContent className="space-y-4">
        {/* Header row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-200">
              <CoinsIcon className="size-5" aria-hidden />
            </div>
            <p className="font-semibold text-foreground text-sm">
              {cardT.title}
            </p>
          </div>
          <Button asChild className="min-h-11 shrink-0">
            <Link to={to} prefetch="intent">
              {cardT.cta}
            </Link>
          </Button>
        </div>

        {/* Content: two-column on desktop, stacked on mobile */}
        <div className="flex flex-col gap-5 ps-[3.25rem] sm:flex-row sm:items-start sm:gap-8">
          {/* Left: hero metric + progress */}
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="font-semibold text-3xl text-foreground">
                {analysesRemaining}
              </p>
              <p className="text-muted-foreground text-sm">{analysesCopy}</p>
            </div>

            {summary.freeTrialLimit > 0 && (
              <div className="space-y-1.5">
                <Progress
                  value={freeTrialPercent}
                  className="h-2 bg-amber-200/50 dark:bg-amber-900/40"
                  indicatorColor="bg-amber-500 dark:bg-amber-400"
                />
                <div className="flex items-center gap-1.5">
                  <GiftIcon
                    className="size-3.5 text-amber-600 dark:text-amber-400"
                    aria-hidden
                  />
                  <p className="text-muted-foreground text-xs">
                    {freeTrialProgressCopy}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right: secondary stats */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-1 sm:gap-y-2">
            <div className="flex items-baseline justify-between gap-3 sm:min-w-[10rem]">
              <span className="text-muted-foreground">{cardT.balance}</span>
              <span className="font-medium text-foreground tabular-nums">
                {summary.balance}
              </span>
            </div>
            {summary.freeTrialRemaining > 0 && (
              <div className="flex items-baseline justify-between gap-3 sm:min-w-[10rem]">
                <span className="text-muted-foreground">{cardT.freeTrial}</span>
                <Badge
                  variant="secondary"
                  className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-amber-700 text-xs dark:bg-amber-900/70 dark:text-amber-100"
                >
                  <GiftIcon className="size-3" aria-hidden />
                  {summary.freeTrialRemaining}
                </Badge>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-3 sm:min-w-[10rem]">
              <span className="text-muted-foreground">{cardT.used}</span>
              <span className="font-medium text-foreground tabular-nums">
                {summary.lifetimeUsed}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
