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
import {
  CREDITS_PER_ANALYSIS,
  getRunsFromCredits,
} from "~/lib/constants/credits";
import { PurchaseCreditsDialog } from "./PurchaseCreditsDialog";

interface PaymentRequiredPromptProps {
  reason: "insufficient_credits" | "free_trial_expired";
  freeTrialRemaining?: number;
  creditBalance?: number;
  serviceName?: string;
}

export function PaymentRequiredPrompt({
  reason,
  freeTrialRemaining = 0,
  creditBalance = 0,
  serviceName = "this service",
}: PaymentRequiredPromptProps) {
  const [purchaseDialogOpen, setPurchaseDialogOpen] = useState(false);

  const title =
    reason === "free_trial_expired" ? "Free Trial Expired" : "Credits Required";

  const description =
    reason === "free_trial_expired"
      ? `You've used all your free trial credits. Purchase credits to continue using ${serviceName}.`
      : `You don't have enough credits to run ${serviceName}. Each analysis costs ${CREDITS_PER_ANALYSIS} credits.`;

  const freeTrialRunsRemaining = getRunsFromCredits(freeTrialRemaining);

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
                <span>
                  {creditBalance} credit{creditBalance !== 1 ? "s" : ""}{" "}
                  available
                </span>
              </div>
            )}
            {freeTrialRemaining > 0 && (
              <div className="flex items-center gap-1 text-sm">
                <GiftIcon className="h-4 w-4" />
                <span>
                  {freeTrialRunsRemaining} free run
                  {freeTrialRunsRemaining !== 1 ? "s" : ""} left (
                  {freeTrialRemaining} free trial credit
                  {freeTrialRemaining !== 1 ? "s" : ""})
                </span>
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
              Purchase Credits
            </Button>
            <Button
              size="sm"
              variant="outline"
              asChild
              className="border-amber-300 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-900"
            >
              <Link to="/dashboard/billing">View Billing</Link>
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
  return (
    <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950">
      <div className="flex items-center gap-2">
        <CoinsIcon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
        <span className="font-medium text-amber-800 text-sm dark:text-amber-200">
          Credits required to run analysis
        </span>
      </div>
      <Button
        size="sm"
        variant="outline"
        onClick={onPurchase}
        className="border-amber-300 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-900"
      >
        Purchase
      </Button>
    </div>
  );
}
