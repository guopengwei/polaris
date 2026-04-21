import {
  AlertCircleIcon,
  CoinsIcon,
  GiftIcon,
  SparklesIcon,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { formatCountTranslation, formatTranslation } from "~/lib/i18n/format";
import { PurchaseCreditsDialog } from "./PurchaseCreditsDialog";

interface PaymentRequiredPromptProps {
  reason: "insufficient_credits" | "free_trial_expired";
  freeTrialRemaining?: number;
  creditBalance?: number;
  serviceName?: string;
  creditsRequired?: number;
}

export function PaymentRequiredPrompt({
  reason,
  freeTrialRemaining = 0,
  creditBalance = 0,
  serviceName: serviceNameProp,
  creditsRequired = CREDITS_PER_ANALYSIS,
}: PaymentRequiredPromptProps) {
  const {
    dashboard: {
      billing: { paymentRequired: t },
    },
  } = useTranslations();
  const { language } = useI18n();
  const serviceName = serviceNameProp ?? t.serviceNameFallback;
  const [purchaseDialogOpen, setPurchaseDialogOpen] = useState(false);

  const title =
    reason === "free_trial_expired" ? t.titles.expired : t.titles.insufficient;

  const description =
    reason === "free_trial_expired"
      ? formatTranslation(t.descriptions.expired, { serviceName })
      : formatTranslation(t.descriptions.insufficient, {
          serviceName,
          credits: creditsRequired,
        });

  const freeTrialRunsRemaining = Math.max(
    0,
    Math.floor(freeTrialRemaining / creditsRequired),
  );
  const balanceCopy = formatCountTranslation(
    t.balanceLabel,
    creditBalance,
    language,
  );
  const freeTrialCopy = formatTranslation(t.freeTrialLabel, {
    runsLabel: formatCountTranslation(
      t.freeTrialRunsLabel,
      freeTrialRunsRemaining,
      language,
    ),
    creditsLabel: formatCountTranslation(
      t.freeTrialCreditsLabel,
      freeTrialRemaining,
      language,
    ),
  });

  return (
    <>
      <Alert
        variant="destructive"
        className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950"
      >
        <AlertCircleIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <AlertTitle className="text-amber-800 dark:text-amber-200">
          {title}
        </AlertTitle>
        <AlertDescription className="text-amber-700 dark:text-amber-300">
          <p className="mb-3">{description}</p>

          <div className="flex flex-wrap items-center gap-3">
            {creditBalance > 0 && (
              <div className="flex items-center gap-1 text-sm">
                <CoinsIcon className="h-4 w-4" />
                <span>{balanceCopy}</span>
              </div>
            )}
            {freeTrialRemaining > 0 && (
              <div className="flex items-center gap-1 text-sm">
                <GiftIcon className="h-4 w-4" />
                <span>{freeTrialCopy}</span>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => setPurchaseDialogOpen(true)}
              className="bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600"
            >
              <SparklesIcon className="mr-2 h-4 w-4" />
              {t.actions.purchase}
            </Button>
            <Button
              size="sm"
              variant="outline"
              asChild
              className="border-amber-300 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-900"
            >
              <Link to="/dashboard/billing">{t.actions.viewBilling}</Link>
            </Button>
          </div>
        </AlertDescription>
      </Alert>

      <PurchaseCreditsDialog
        open={purchaseDialogOpen}
        onOpenChange={setPurchaseDialogOpen}
      />
    </>
  );
}

/**
 * Inline banner version of the payment prompt for use within cards/sections
 */
export function PaymentRequiredBanner({
  onPurchase,
}: {
  onPurchase?: () => void;
}) {
  const {
    dashboard: {
      billing: { paymentRequired: t },
    },
  } = useTranslations();

  return (
    <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950">
      <div className="flex items-center gap-2">
        <CoinsIcon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
        <span className="font-medium text-amber-800 text-sm dark:text-amber-200">
          {t.banner.title}
        </span>
      </div>
      <Button
        size="sm"
        variant="outline"
        onClick={onPurchase}
        className="border-amber-300 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-900"
      >
        {t.banner.purchase}
      </Button>
    </div>
  );
}
