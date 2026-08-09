import { FileTextIcon, RefreshCwIcon, SparklesIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { PaymentRequiredPrompt } from "~/components/billing";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";

export type MtbSourceCandidate = {
  documentId: string;
  insightId: string;
  sourceJobId: string;
  documentVersion: number;
  documentChecksum: string;
  title: string | null;
  documentType: string | null;
  uploadedAt: string | null;
  updatedAt: string | null;
};

export type MtbSourceSelection = {
  pathology: MtbSourceCandidate;
  genomics: MtbSourceCandidate;
};

function candidateKey(candidate: MtbSourceCandidate): string {
  return `${candidate.documentId}:${candidate.insightId}`;
}

export function MtbGenerationCard({
  title,
  description,
  pathologyTitle,
  pathologyCandidates,
  missingPathologyLabel,
  genomicsTitle,
  genomicsCandidates,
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
  pathologyCandidates: MtbSourceCandidate[];
  missingPathologyLabel: string;
  genomicsTitle: string;
  genomicsCandidates: MtbSourceCandidate[];
  missingGenomicsLabel: string;
  requirementsHint: string;
  openDocumentsHref: string;
  openDocumentsLabel: string;
  recheckSourcesLabel: string;
  requirementsMet: boolean;
  isRevalidating: boolean;
  generateLabel: string;
  onStart: (selection: MtbSourceSelection) => void;
  isStarting: boolean;
  startDisabled: boolean;
  creditCostLabel: string;
  paymentData: { creditBalance: number; freeTrialRemaining: number } | null;
  serviceName: string;
  creditsRequired: number;
  onRecheckSources: () => void;
}) {
  const [pathologyKey, setPathologyKey] = useState("");
  const [genomicsKey, setGenomicsKey] = useState("");
  const selectedPathology = useMemo(
    () =>
      pathologyCandidates.find(
        (candidate) => candidateKey(candidate) === pathologyKey,
      ) ?? null,
    [pathologyCandidates, pathologyKey],
  );
  const selectedGenomics = useMemo(
    () =>
      genomicsCandidates.find(
        (candidate) => candidateKey(candidate) === genomicsKey,
      ) ?? null,
    [genomicsCandidates, genomicsKey],
  );
  const hasDistinctSelection = Boolean(
    selectedPathology &&
      selectedGenomics &&
      selectedPathology.documentId !== selectedGenomics.documentId &&
      selectedPathology.insightId !== selectedGenomics.insightId,
  );

  const submitSelection = () => {
    if (!selectedPathology || !selectedGenomics || !hasDistinctSelection) {
      return;
    }
    onStart({
      pathology: selectedPathology,
      genomics: selectedGenomics,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <SourceSelector
            id="mtb-pathology-source"
            title={pathologyTitle}
            candidates={pathologyCandidates}
            value={pathologyKey}
            onChange={setPathologyKey}
            missingLabel={missingPathologyLabel}
          />
          <SourceSelector
            id="mtb-genomics-source"
            title={genomicsTitle}
            candidates={genomicsCandidates}
            value={genomicsKey}
            onChange={setGenomicsKey}
            missingLabel={missingGenomicsLabel}
          />
        </div>

        {!requirementsMet || !hasDistinctSelection ? (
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
                  className={`mr-2 size-3.5 ${
                    isRevalidating
                      ? "animate-spin motion-reduce:animate-none"
                      : ""
                  }`}
                  aria-hidden
                />
                {recheckSourcesLabel}
              </Button>
            </div>
          </div>
        ) : null}

        <Button
          type="button"
          disabled={startDisabled || !hasDistinctSelection}
          className="w-full"
          onClick={submitSelection}
        >
          <SparklesIcon
            className={`mr-2 size-4 ${
              isStarting ? "animate-spin motion-reduce:animate-none" : ""
            }`}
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

function SourceSelector({
  id,
  title,
  candidates,
  value,
  onChange,
  missingLabel,
}: {
  id: string;
  title: string;
  candidates: MtbSourceCandidate[];
  value: string;
  onChange: (value: string) => void;
  missingLabel: string;
}) {
  return (
    <div className="space-y-1.5 rounded-lg border p-3">
      <label
        htmlFor={id}
        className="flex items-center gap-2 font-medium text-sm"
      >
        <FileTextIcon className="size-4 text-muted-foreground" aria-hidden />
        {title}
      </label>
      <select
        id={id}
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        value={value}
        disabled={candidates.length === 0}
        onChange={(event) => onChange(event.currentTarget.value)}
      >
        <option value="">{missingLabel}</option>
        {candidates.map((candidate) => (
          <option key={candidateKey(candidate)} value={candidateKey(candidate)}>
            {candidate.title ?? candidate.documentType ?? candidate.documentId}{" "}
            · v{candidate.documentVersion}
          </option>
        ))}
      </select>
    </div>
  );
}
