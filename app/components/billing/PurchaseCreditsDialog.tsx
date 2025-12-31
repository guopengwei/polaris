import { CheckIcon, LoaderIcon, SparklesIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useFetcher, useRouteLoaderData } from "react-router";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { CREDIT_PACKAGE_OPTIONS } from "~/lib/constants/credit-packages";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { formatCountTranslation, formatTranslation } from "~/lib/i18n/format";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { cn } from "~/lib/utils";

type RootEnvData = { ENV?: { CREDIT_PRICE_CENTS?: number } };

const MIN_CREDITS = CREDITS_PER_ANALYSIS; // Minimum purchase (1 analysis worth)

function formatPrice(cents: number, localeTag: string): string {
  return (cents / 100).toLocaleString(localeTag, {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

interface PurchaseCreditsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PurchaseCreditsDialog({
  open,
  onOpenChange,
}: PurchaseCreditsDialogProps) {
  const {
    dashboard: {
      billing: { purchaseDialog: t },
    },
  } = useTranslations();
  const { language } = useI18n();
  const localeTag = getIntlLocaleTag(language);
  const rootData = useRouteLoaderData("root") as RootEnvData | undefined;
  const basePriceCents = rootData?.ENV?.CREDIT_PRICE_CENTS ?? 100; // $1 per credit
  const pricePerCreditDisplay = useMemo(
    () => formatPrice(basePriceCents, localeTag),
    [basePriceCents, localeTag],
  );
  const pricePerAnalysisDisplay = useMemo(
    () => formatPrice(basePriceCents * CREDITS_PER_ANALYSIS, localeTag),
    [basePriceCents, localeTag],
  );

  const [selectedPreset, setSelectedPreset] = useState<number | null>(
    CREDIT_PACKAGE_OPTIONS[1]?.credits ?? 45,
  );
  const [customCredits, setCustomCredits] = useState<string>("");
  const [useCustom, setUseCustom] = useState(false);

  const fetcher = useFetcher();
  const isSubmitting = fetcher.state !== "idle";

  const parsedCustomCredits = Number.parseInt(customCredits, 10);
  const customCreditsValue = Number.isNaN(parsedCustomCredits)
    ? 0
    : parsedCustomCredits;

  // Calculate the effective credits to purchase
  const effectiveCredits = useCustom
    ? customCreditsValue
    : (selectedPreset ?? MIN_CREDITS);

  const totalPriceCents = effectiveCredits * basePriceCents;
  const analysisCount = Math.floor(effectiveCredits / CREDITS_PER_ANALYSIS);
  const analysisLabel = formatCountTranslation(t.analysisCount, analysisCount);

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      setSelectedPreset(CREDIT_PACKAGE_OPTIONS[1]?.credits ?? 45);
      setCustomCredits("");
      setUseCustom(false);
    }
  }, [open]);

  const handlePresetSelect = (credits: number) => {
    setSelectedPreset(credits);
    setUseCustom(false);
    setCustomCredits("");
  };

  const handleCustomFocus = () => {
    setUseCustom(true);
    setSelectedPreset(null);
  };

  const handleCustomChange = (value: string) => {
    // Only allow numbers
    const numericValue = value.replace(/\D/g, "");
    setCustomCredits(numericValue);
    if (numericValue) {
      setUseCustom(true);
      setSelectedPreset(null);
    }
  };

  const handlePurchase = () => {
    if (effectiveCredits < MIN_CREDITS) return;

    fetcher.submit(JSON.stringify({ credits: effectiveCredits }), {
      method: "POST",
      action: "/api/stripe/checkout",
      encType: "application/json",
    });
  };

  // Handle successful checkout - redirect to Stripe
  if (fetcher.data?.url) {
    window.location.href = fetcher.data.url;
  }

  const isValidPurchase = effectiveCredits >= MIN_CREDITS;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SparklesIcon className="h-5 w-5 text-amber-500" />
            {t.title}
          </DialogTitle>
          <DialogDescription>
            {formatTranslation(t.descriptionTemplate, {
              creditsPerAnalysis: CREDITS_PER_ANALYSIS,
              pricePerCredit: pricePerCreditDisplay,
              pricePerAnalysis: pricePerAnalysisDisplay,
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Preset options */}
          <div className="space-y-2">
            <Label className="font-medium text-sm">{t.quickSelectLabel}</Label>
            <div className="grid grid-cols-3 gap-2">
              {CREDIT_PACKAGE_OPTIONS.map((pkg) => {
                const pkgAnalysisCount = Math.floor(
                  pkg.credits / CREDITS_PER_ANALYSIS,
                );

                return (
                  <button
                    key={pkg.credits}
                    type="button"
                    onClick={() => handlePresetSelect(pkg.credits)}
                    className={cn(
                      "relative rounded-lg border-2 p-3 text-center transition-all",
                      selectedPreset === pkg.credits && !useCustom
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50",
                    )}
                  >
                    {pkg.popular && (
                      <span className="-top-2 -translate-x-1/2 absolute left-1/2 rounded-full bg-primary px-2 py-0.5 font-medium text-primary-foreground text-xs">
                        {t.popularBadge}
                      </span>
                    )}
                    <p className="font-semibold">{pkg.credits}</p>
                    <p className="text-muted-foreground text-xs">
                      {formatCountTranslation(
                        t.analysisCount,
                        pkgAnalysisCount,
                      )}
                    </p>
                    {selectedPreset === pkg.credits && !useCustom && (
                      <CheckIcon className="absolute top-2 right-2 h-4 w-4 text-primary" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom input */}
          <div className="space-y-2">
            <Label htmlFor="custom-credits" className="font-medium text-sm">
              {t.customAmountLabel}
            </Label>
            <Input
              id="custom-credits"
              type="text"
              inputMode="numeric"
              placeholder={formatTranslation(t.customAmountPlaceholder, {
                minCredits: MIN_CREDITS,
              })}
              value={customCredits}
              onChange={(e) => handleCustomChange(e.target.value)}
              onFocus={handleCustomFocus}
              className={cn(useCustom && "ring-2 ring-primary")}
            />
            {useCustom &&
              customCredits &&
              customCreditsValue > 0 &&
              customCreditsValue < MIN_CREDITS && (
                <p className="text-destructive text-xs">
                  {formatTranslation(t.customAmountError, {
                    minCredits: MIN_CREDITS,
                  })}
                </p>
              )}
          </div>

          {/* Summary */}
          {isValidPurchase && (
            <div className="rounded-lg bg-muted p-3">
              <div className="flex justify-between text-sm">
                <span>
                  {formatTranslation(t.summaryLabel, {
                    count: effectiveCredits,
                  })}
                </span>
                <span className="font-medium">
                  ${formatPrice(totalPriceCents, localeTag)}
                </span>
              </div>
              <p className="mt-1 text-muted-foreground text-xs">
                {formatTranslation(t.summaryAnalysisTemplate, {
                  analysisLabel,
                })}
              </p>
            </div>
          )}
        </div>

        {fetcher.data?.error && (
          <p className="text-destructive text-sm">{fetcher.data.error}</p>
        )}

        <div className="flex flex-col gap-2">
          <Button
            onClick={handlePurchase}
            disabled={!isValidPurchase || isSubmitting}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <LoaderIcon className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
                {t.submit.processing}
              </>
            ) : (
              formatTranslation(t.submit.defaultTemplate, {
                credits: effectiveCredits,
                price: formatPrice(totalPriceCents, localeTag),
              })
            )}
          </Button>
          <p className="text-center text-muted-foreground text-xs">
            {t.stripeNote}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
