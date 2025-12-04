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
  const availableCredits = data.balance;
  const freeTrialRunsRemaining = getRunsFromCredits(data.freeTrialRemaining);

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <CoinsIcon className="h-4 w-4 text-amber-500" />
        <span className="font-medium text-sm">{availableCredits} credits</span>
        {data.freeTrialRemaining > 0 && (
          <Badge variant="secondary" className="text-xs">
            <GiftIcon className="mr-1 h-3 w-3" />
            {freeTrialRunsRemaining} free run
            {freeTrialRunsRemaining === 1 ? "" : "s"}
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
          Credit Balance
        </CardTitle>
        <CardDescription>
          Use credits to run AI-powered analyses
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-baseline gap-2">
          <span className="font-bold text-4xl">{availableCredits}</span>
          <span className="text-muted-foreground">credits available</span>
        </div>

        <p className="text-muted-foreground text-sm">
          {availableCredits} credits ready to use
          {data.reservedBalance > 0 && ", plus "}
          {data.reservedBalance > 0 && (
            <span className="font-medium text-foreground">
              {` ${data.reservedBalance} reserved`}
            </span>
          )}
          {data.reservedBalance > 0 && " for jobs in progress"}
        </p>

        {data.freeTrialRemaining > 0 && (
          <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 dark:bg-emerald-950">
            <GiftIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="font-medium text-emerald-700 dark:text-emerald-300">
                {freeTrialRunsRemaining} free trial run
                {freeTrialRunsRemaining === 1 ? "" : "s"} remaining
              </p>
              <p className="text-emerald-600 text-xs dark:text-emerald-400">
                {data.freeTrialRemaining} free trial credit
                {data.freeTrialRemaining === 1 ? "" : "s"} available
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 border-t pt-4">
          <div>
            <p className="text-muted-foreground text-sm">Lifetime purchased</p>
            <p className="font-semibold text-lg">{data.lifetimePurchased}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-sm">Lifetime used</p>
            <p className="font-semibold text-lg">{data.lifetimeUsed}</p>
          </div>
        </div>

        {showPurchaseButton && (
          <Button onClick={onPurchase} className="w-full">
            <SparklesIcon className="mr-2 h-4 w-4" />
            Purchase Credits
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
