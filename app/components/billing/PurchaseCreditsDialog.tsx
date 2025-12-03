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
import { CREDIT_PACKAGE_OPTIONS } from "~/lib/constants/credit-packages";
import { cn } from "~/lib/utils";

type RootEnvData = { ENV?: { CREDIT_PRICE_CENTS?: number } };

type CreditPackageOption = (typeof CREDIT_PACKAGE_OPTIONS)[number] & {
  priceCents: number;
};

const DEFAULT_PACKAGE_INDEX = 1;

function getDefaultPackage(
  packages: CreditPackageOption[],
): CreditPackageOption {
  // CREDIT_PACKAGE_OPTIONS is a constant array with 3 elements, so packages is never empty
  return (packages[DEFAULT_PACKAGE_INDEX] ??
    packages[0]) as CreditPackageOption;
}

function formatPrice(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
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
  const rootData = useRouteLoaderData("root") as RootEnvData | undefined;
  const basePriceCents = rootData?.ENV?.CREDIT_PRICE_CENTS ?? 900;

  const packages = useMemo<CreditPackageOption[]>(
    () =>
      CREDIT_PACKAGE_OPTIONS.map((pkg) => ({
        ...pkg,
        priceCents: pkg.priceCents ?? pkg.credits * basePriceCents,
      })),
    [basePriceCents],
  );

  const [selectedPackage, setSelectedPackage] = useState<CreditPackageOption>(
    () => getDefaultPackage(packages),
  );
  const fetcher = useFetcher();
  const isSubmitting = fetcher.state !== "idle";

  useEffect(() => {
    setSelectedPackage((current) => {
      const found = packages.find((pkg) => pkg.credits === current.credits);
      return found ?? getDefaultPackage(packages);
    });
  }, [packages]);

  const handlePurchase = () => {
    if (!selectedPackage) return;

    fetcher.submit(JSON.stringify({ credits: selectedPackage.credits }), {
      method: "POST",
      action: "/api/stripe/checkout",
      encType: "application/json",
    });
  };

  // Handle successful checkout - redirect to Stripe
  if (fetcher.data?.url) {
    window.location.href = fetcher.data.url;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SparklesIcon className="h-5 w-5 text-amber-500" />
            Purchase Credits
          </DialogTitle>
          <DialogDescription>
            Credits are used to run AI-powered analyses. 1 credit = 1 analysis
            run.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-4">
          {packages.map((pkg) => (
            <button
              key={pkg.credits}
              type="button"
              onClick={() => setSelectedPackage(pkg)}
              className={cn(
                "relative w-full rounded-lg border-2 p-4 text-left transition-all",
                selectedPackage?.credits === pkg.credits
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50",
              )}
            >
              {pkg.popular && (
                <span className="-top-2.5 absolute right-3 rounded-full bg-primary px-2 py-0.5 font-medium text-primary-foreground text-xs">
                  Most Popular
                </span>
              )}
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">
                    {pkg.credits} Credit{pkg.credits > 1 ? "s" : ""}
                  </p>
                  {pkg.savings && (
                    <p className="text-emerald-600 text-sm dark:text-emerald-400">
                      {pkg.savings}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xl">
                    ${formatPrice(pkg.priceCents)}
                  </span>
                  {selectedPackage?.credits === pkg.credits && (
                    <CheckIcon className="h-5 w-5 text-primary" />
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>

        {fetcher.data?.error && (
          <p className="text-destructive text-sm">{fetcher.data.error}</p>
        )}

        <div className="flex flex-col gap-2">
          <Button
            onClick={handlePurchase}
            disabled={!selectedPackage || isSubmitting}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                Purchase {selectedPackage.credits} Credit
                {selectedPackage.credits > 1 ? "s" : ""} for $
                {formatPrice(selectedPackage.priceCents)}
              </>
            )}
          </Button>
          <p className="text-center text-muted-foreground text-xs">
            Secure payment powered by Stripe
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
