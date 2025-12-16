import { CoinsIcon, GiftIcon, SparklesIcon } from "lucide-react";

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { getRunsFromCredits } from "~/lib/constants/credits";
import { useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";

export interface CreditBalanceData {
  balance: number;
  reservedBalance: number;
  freeTrialRemaining: number;
  lifetimePurchased: number;
  lifetimeUsed: number;
}

interface CreditBalanceProps {
  data: CreditBalanceData;
  onPurchase?: () => void;
  showPurchaseButton?: boolean;
  compact?: boolean;
}

export function CreditBalance({
  data,
  onPurchase,
  showPurchaseButton = true,
  compact = false,
}: CreditBalanceProps) {
  const {
    dashboard: {
      billing: { balance: t },
    },
  } = useTranslations();
  const availableCredits = data.balance;
  const freeTrialRunsRemaining = getRunsFromCredits(data.freeTrialRemaining);
  const creditSuffix = availableCredits === 1 ? "" : "s";
  const compactCreditCopy = formatTranslation(t.compactLabel, {
    count: availableCredits,
  }).replace("{s}", creditSuffix);
  const freeTrialSuffix = freeTrialRunsRemaining === 1 ? "" : "s";
  const freeTrialCreditSuffix = data.freeTrialRemaining === 1 ? "" : "s";
  const freeTrialBadgeCopy = formatTranslation(t.freeTrialBadge, {
    runs: freeTrialRunsRemaining,
  }).replace("{s}", freeTrialSuffix);
  const availableCopy = formatTranslation(t.readyToUseTemplate, {
    count: availableCredits,
  });
  const reservedCopy =
    data.reservedBalance > 0
      ? formatTranslation(t.reservedSuffixTemplate, {
          count: data.reservedBalance,
        })
      : "";
  const freeTrialRunsCopy = formatTranslation(t.freeTrialRunsTemplate, {
    runs: freeTrialRunsRemaining,
  }).replace("{s}", freeTrialSuffix);
  const freeTrialCreditsCopy = formatTranslation(t.freeTrialCreditsTemplate, {
    credits: data.freeTrialRemaining,
  }).replace("{s}", freeTrialCreditSuffix);

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <CoinsIcon className="h-4 w-4 text-amber-500" />
        <span className="font-medium text-sm">{compactCreditCopy}</span>
        {data.freeTrialRemaining > 0 && (
          <Badge variant="secondary" className="text-xs">
            <GiftIcon className="mr-1 h-3 w-3" />
            {freeTrialBadgeCopy}
          </Badge>
        )}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CoinsIcon className="h-5 w-5 text-amber-500" />
          {t.title}
        </CardTitle>
        <CardDescription>{t.subtitle}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-baseline gap-2">
          <span className="font-bold text-4xl">{availableCredits}</span>
          <span className="text-muted-foreground">{t.availableLabel}</span>
        </div>

        <p className="text-muted-foreground text-sm">
          {availableCopy}
          {data.reservedBalance > 0 && (
            <span className="font-medium text-foreground">{reservedCopy}</span>
          )}
        </p>

        {data.freeTrialRemaining > 0 && (
          <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 dark:bg-emerald-950">
            <GiftIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="font-medium text-emerald-700 dark:text-emerald-300">
                {freeTrialRunsCopy}
              </p>
              <p className="text-emerald-600 text-xs dark:text-emerald-400">
                {freeTrialCreditsCopy}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 border-t pt-4">
          <div>
            <p className="text-muted-foreground text-sm">
              {t.lifetimePurchased}
            </p>
            <p className="font-semibold text-lg">{data.lifetimePurchased}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-sm">{t.lifetimeUsed}</p>
            <p className="font-semibold text-lg">{data.lifetimeUsed}</p>
          </div>
        </div>

        {showPurchaseButton && (
          <Button onClick={onPurchase} className="w-full">
            <SparklesIcon className="mr-2 h-4 w-4" />
            {t.purchaseCta}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function CreditBalanceSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="h-6 w-32 animate-pulse rounded bg-muted" />
        <div className="h-4 w-48 animate-pulse rounded bg-muted" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="h-10 w-24 animate-pulse rounded bg-muted" />
        <div className="h-20 animate-pulse rounded bg-muted" />
        <div className="grid grid-cols-2 gap-4 border-t pt-4">
          <div className="space-y-2">
            <div className="h-4 w-24 animate-pulse rounded bg-muted" />
            <div className="h-6 w-12 animate-pulse rounded bg-muted" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-24 animate-pulse rounded bg-muted" />
            <div className="h-6 w-12 animate-pulse rounded bg-muted" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
