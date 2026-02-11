import {
  CheckCircle2Icon,
  FileTextIcon,
  RefreshCwIcon,
  SparklesIcon,
} from "lucide-react";

import { PaymentRequiredPrompt } from "~/components/billing";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";

type MtbSourceDocument = {
  title: string | null;
  documentType: string | null;
};

export function MtbGenerationCard({
  title,
  description,
  pathologyTitle,
  pathologySource,
  missingPathologyLabel,
  genomicsTitle,
  genomicsSource,
  missingGenomicsLabel,
  requirementsHint,
  openDocumentsHref,
  openDocumentsLabel,
  recheckSourcesLabel,
  requirementsMet,
  isRevalidating,
  generateLabel,
  onStart,
  isStarting,
  startDisabled,
  creditCostLabel,
  paymentData,
  serviceName,
  creditsRequired,
  onRecheckSources,
}: {
  title: string;
  description: string;
  pathologyTitle: string;
  pathologySource: MtbSourceDocument | null;
  missingPathologyLabel: string;
  genomicsTitle: string;
  genomicsSource: MtbSourceDocument | null;
  missingGenomicsLabel: string;
  requirementsHint: string;
  openDocumentsHref: string;
  openDocumentsLabel: string;
  recheckSourcesLabel: string;
  requirementsMet: boolean;
  isRevalidating: boolean;
  generateLabel: string;
  onStart: () => void;
  isStarting: boolean;
  startDisabled: boolean;
  creditCostLabel: string;
  paymentData: { creditBalance: number; freeTrialRemaining: number } | null;
  serviceName: string;
  creditsRequired: number;
  onRecheckSources: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <SourceStatus
            title={pathologyTitle}
            source={pathologySource}
            missingLabel={missingPathologyLabel}
          />
          <SourceStatus
            title={genomicsTitle}
            source={genomicsSource}
            missingLabel={missingGenomicsLabel}
          />
        </div>

        {!requirementsMet ? (
          <div className="rounded-md bg-muted/50 p-3 text-muted-foreground text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1">
                {requirementsHint}{" "}
                <a
                  href={openDocumentsHref}
                  className="underline underline-offset-4"
                >
                  {openDocumentsLabel}
                </a>
                .
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="shrink-0"
                disabled={isRevalidating}
                onClick={onRecheckSources}
              >
                <RefreshCwIcon
                  className={`mr-2 size-3.5 ${isRevalidating ? "animate-spin motion-reduce:animate-none" : ""}`}
                  aria-hidden
                />
                {recheckSourcesLabel}
              </Button>
            </div>
          </div>
        ) : null}

        <Button
          type="button"
          disabled={startDisabled}
          className="w-full"
          onClick={onStart}
        >
          <SparklesIcon
            className={`mr-2 size-4 ${isStarting ? "animate-spin motion-reduce:animate-none" : ""}`}
            aria-hidden
          />
          {generateLabel}
        </Button>

        <p className="text-center text-muted-foreground text-xs">
          {creditCostLabel}
        </p>

        {paymentData ? (
          <PaymentRequiredPrompt
            reason={
              paymentData.freeTrialRemaining > 0
                ? "insufficient_credits"
                : "free_trial_expired"
            }
            freeTrialRemaining={paymentData.freeTrialRemaining}
            creditBalance={paymentData.creditBalance}
            serviceName={serviceName}
            creditsRequired={creditsRequired}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}

function SourceStatus({
  title,
  source,
  missingLabel,
}: {
  title: string;
  source: MtbSourceDocument | null;
  missingLabel: string;
}) {
  const isReady = !!source;

  return (
    <div
      className={`flex items-center justify-between rounded-lg border p-3 transition-colors ${
        isReady
          ? "border-green-200 bg-green-50/50 dark:border-green-900/50 dark:bg-green-900/20"
          : "border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/50"
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex size-8 items-center justify-center rounded-full border ${
            isReady
              ? "border-green-200 bg-green-100 text-green-600 dark:border-green-900 dark:bg-green-900/50 dark:text-green-400"
              : "border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500"
          }`}
        >
          {isReady ? (
            <CheckCircle2Icon className="size-4" />
          ) : (
            <FileTextIcon className="size-4" />
          )}
        </div>
        <div className="space-y-0.5">
          <div className="font-medium text-foreground text-sm">{title}</div>
          <div className="max-w-[180px] truncate text-muted-foreground text-xs">
            {source ? (source.title ?? source.documentType) : missingLabel}
          </div>
        </div>
      </div>
    </div>
  );
}
