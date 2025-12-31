import { CoinsIcon, GiftIcon } from "lucide-react";
import { useTranslations } from "~/lib/i18n/context";
import { formatCountTranslation } from "~/lib/i18n/format";
import { cn } from "~/lib/utils";

export function CreditBalanceBadge({
  balance,
  freeTrialCredits,
  className,
}: {
  balance: number;
  freeTrialCredits: number;
  className?: string;
}) {
  const t = useTranslations();
  const billingT = t.dashboard.billing.balance;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 font-medium text-amber-800 text-xs dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1">
        <CoinsIcon className="h-3.5 w-3.5" aria-hidden />
        {formatCountTranslation(billingT.compactLabel, balance)}
      </span>
      {freeTrialCredits > 0 && (
        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300">
          <GiftIcon className="h-3.5 w-3.5" aria-hidden />
          {formatCountTranslation(billingT.freeTrialBadge, freeTrialCredits)}
        </span>
      )}
    </div>
  );
}
