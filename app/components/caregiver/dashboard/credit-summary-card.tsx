import { CoinsIcon, GiftIcon } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { useTranslations } from "~/lib/i18n/context";
import { formatCountTranslation } from "~/lib/i18n/format";

export type CaregiverCreditSummary =
  | {
      status: "ready";
      balance: number;
      freeTrialRemaining: number;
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
  const { dashboard } = useTranslations();
  const cardT = dashboard.caregiver.creditsCard;
  const balanceT = dashboard.billing.balance;
  const balanceCopy =
    summary.status === "ready"
      ? formatCountTranslation(balanceT.compactLabel, summary.balance)
      : null;
  const freeTrialCopy =
    summary.status === "ready" && summary.freeTrialRemaining > 0
      ? formatCountTranslation(
          balanceT.freeTrialBadge,
          summary.freeTrialRemaining,
        )
      : null;

  return (
    <Card className="border-amber-200/70 bg-amber-50/50 py-5 dark:border-amber-900/70 dark:bg-amber-950/20">
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-200">
              <CoinsIcon className="size-5" aria-hidden />
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-foreground text-sm">
                {cardT.title}
              </p>
              <p className="text-muted-foreground text-sm">
                {cardT.description}
              </p>
            </div>
          </div>

          {summary.status === "ready" ? (
            <div className="flex flex-wrap items-end gap-3 pl-[3.25rem]">
              <div>
                <p className="font-semibold text-3xl text-foreground">
                  {summary.balance}
                </p>
                <p className="text-muted-foreground text-sm">{balanceCopy}</p>
              </div>
              {freeTrialCopy ? (
                <Badge
                  variant="secondary"
                  className="mb-1 inline-flex min-h-8 items-center gap-1.5 rounded-full bg-amber-100 px-3 text-amber-700 dark:bg-amber-900/70 dark:text-amber-100"
                >
                  <GiftIcon className="size-3.5" aria-hidden />
                  {freeTrialCopy}
                </Badge>
              ) : null}
            </div>
          ) : (
            <p className="pl-[3.25rem] text-muted-foreground text-sm">
              {cardT.unavailable}
            </p>
          )}
        </div>

        <Button asChild className="min-h-11 shrink-0">
          <Link to={to} prefetch="intent">
            {cardT.cta}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
