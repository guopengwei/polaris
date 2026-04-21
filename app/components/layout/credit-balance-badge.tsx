import { CoinsIcon, GiftIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n, useTranslations } from "~/lib/i18n/context";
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
  const { language } = useI18n();
  const billingT = t.dashboard.billing.balance;
  const [isBalanceAnimating, setIsBalanceAnimating] = useState(false);
  const [isFreeTrialAnimating, setIsFreeTrialAnimating] = useState(false);
  const previousBalanceRef = useRef(balance);
  const previousFreeTrialRef = useRef(freeTrialCredits);
  const balanceCopy = formatCountTranslation(
    billingT.compactLabel,
    balance,
    language,
  );
  const freeTrialCopy = formatCountTranslation(
    billingT.freeTrialBadge,
    freeTrialCredits,
    language,
  );

  useEffect(() => {
    if (previousBalanceRef.current === balance) {
      return;
    }

    previousBalanceRef.current = balance;
    setIsBalanceAnimating(true);
    const timeoutId = window.setTimeout(() => {
      setIsBalanceAnimating(false);
    }, 360);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [balance]);

  useEffect(() => {
    if (previousFreeTrialRef.current === freeTrialCredits) {
      return;
    }

    previousFreeTrialRef.current = freeTrialCredits;
    setIsFreeTrialAnimating(true);
    const timeoutId = window.setTimeout(() => {
      setIsFreeTrialAnimating(false);
    }, 360);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [freeTrialCredits]);

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 font-medium text-amber-800 text-xs dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200",
        className,
      )}
    >
      <span
        className={cn(
          "inline-flex items-center gap-1 transition duration-300 ease-out",
          "motion-reduce:transition-none",
          isBalanceAnimating && "scale-105 text-amber-900 dark:text-amber-50",
        )}
      >
        <CoinsIcon className="h-3.5 w-3.5" aria-hidden />
        {balanceCopy}
      </span>
      {freeTrialCredits > 0 && (
        <span
          className={cn(
            "inline-flex items-center gap-1 text-amber-600 transition duration-300 ease-out dark:text-amber-300",
            "motion-reduce:transition-none",
            isFreeTrialAnimating &&
              "scale-105 text-amber-700 dark:text-amber-100",
          )}
        >
          <GiftIcon className="h-3.5 w-3.5" aria-hidden />
          {freeTrialCopy}
        </span>
      )}
    </div>
  );
}
