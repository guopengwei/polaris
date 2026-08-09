import {
  CheckIcon,
  ClipboardCopyIcon,
  FileTextIcon,
  Loader2Icon,
} from "lucide-react";
import { useState } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";

import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { useTranslations } from "~/lib/i18n/context";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import type { HisExportResult } from "~/lib/services/pro-reports.server";
import { cn } from "~/lib/utils";

type LatestGuidelineSummary = {
  id: string;
  completedAt: string | Date | null;
};

type ProReportJob = {
  id: string;
  status: string;
  lastError: string | null;
};

type HisExportCardProps = {
  latestGuideline: LatestGuidelineSummary | null;
  job: ProReportJob | null;
  result: HisExportResult | null;
};

function toTextList(values: string[]) {
  return values.filter(Boolean).join(", ");
}

function formatResultFields(
  result: HisExportResult,
  labels: {
    diagnosis: string;
    staging: string;
    treatmentPlan: string;
    medications: string;
    biomarkers: string;
  },
) {
  return [
    {
      key: "diagnosis",
      label: labels.diagnosis,
      value: result.structured.diagnosis,
    },
    {
      key: "staging",
      label: labels.staging,
      value: result.structured.staging,
    },
    {
      key: "treatmentPlan",
      label: labels.treatmentPlan,
      value: result.structured.treatmentPlan,
    },
    {
      key: "medications",
      label: labels.medications,
      value: toTextList(result.structured.medications),
    },
    {
      key: "biomarkers",
      label: labels.biomarkers,
      value: result.structured.biomarkers
        .map((biomarker) =>
          [biomarker.name, biomarker.value, biomarker.unit]
            .filter(Boolean)
            .join(" "),
        )
        .join(", "),
    },
  ].filter((entry) => entry.value.trim().length > 0);
}

export function HisExportCard({
  latestGuideline,
  job,
  result,
}: HisExportCardProps) {
  const fetcher = useFetcher();
  const translations = useTranslations();
  const t = translations.dashboard.explore;
  const fieldLabels = t.hisExportFields;
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const isDisabled = !latestGuideline;
  const isSubmitting =
    fetcher.state !== "idle" || isActiveOrPendingLlmJobStatus(job?.status);
  const isFailed = job?.status === "failed";
  const fields = result ? formatResultFields(result, fieldLabels) : [];

  // Direct-to-EMR generative output is intentionally fail-closed until a
  // source-verification and licensed-clinician release workflow exists. Do not
  // expose previously generated drafts or copy actions while the gate is shut.
  const clinicalReleaseGateClosed = true;

  const handleCopy = async (value: string, field: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedField(field);
    toast.success(t.copiedToClipboard);
    window.setTimeout(() => {
      setCopiedField((current) => (current === field ? null : current));
    }, 1500);
  };

  if (clinicalReleaseGateClosed) {
    return (
      <Card className="border-amber-500/40 bg-amber-500/5">
        <CardHeader className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileTextIcon className="size-5 text-amber-700" aria-hidden />
            {t.hisExport}
          </CardTitle>
          <output className="block text-sm leading-relaxed">
            {t.hisExportUnavailable}
          </output>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className={cn("border-border/60", isDisabled ? "opacity-80" : null)}>
      <CardHeader className="space-y-2">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileTextIcon className="size-5 text-primary" aria-hidden />
              {t.hisExport}
            </CardTitle>
            <p className="text-muted-foreground text-sm">
              {t.hisExportDescription}
            </p>
          </div>
        </div>
        {isDisabled ? (
          <p className="text-muted-foreground text-sm">
            {t.hisExportRequiresGuideline}
          </p>
        ) : null}
        {latestGuideline?.completedAt ? (
          <p className="text-muted-foreground text-xs">
            {t.hisExportGuidelineDate.replace(
              "{date}",
              new Intl.DateTimeFormat(undefined, {
                dateStyle: "medium",
              }).format(new Date(latestGuideline.completedAt)),
            )}
          </p>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        {result ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {fields.map((field) => (
                <div
                  key={field.key}
                  className="rounded-lg border border-border/60 bg-muted/20 p-3"
                >
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <p className="font-medium text-sm">{field.label}</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9 shrink-0"
                      aria-label={t.copyToClipboard}
                      onClick={() => handleCopy(field.value, field.key)}
                    >
                      {copiedField === field.key ? (
                        <CheckIcon className="size-4" aria-hidden />
                      ) : (
                        <ClipboardCopyIcon className="size-4" aria-hidden />
                      )}
                    </Button>
                  </div>
                  <p className="text-sm leading-relaxed">{field.value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-border/60 bg-background p-4">
              <div className="mb-2 flex items-start justify-between gap-3">
                <p className="font-medium text-sm">{fieldLabels.narrative}</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9 shrink-0"
                  aria-label={t.copyToClipboard}
                  onClick={() => handleCopy(result.narrative, "narrative")}
                >
                  {copiedField === "narrative" ? (
                    <CheckIcon className="size-4" aria-hidden />
                  ) : (
                    <ClipboardCopyIcon className="size-4" aria-hidden />
                  )}
                </Button>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {result.narrative}
              </p>
            </div>
          </>
        ) : (
          <fetcher.Form method="post" className="space-y-3">
            <input type="hidden" name="intent" value="scheduleHisExport" />
            <input
              type="hidden"
              name="guidelineJobId"
              value={latestGuideline?.id ?? ""}
            />
            <Button
              type="submit"
              className="h-11 w-full"
              disabled={isDisabled || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2Icon
                    className="size-4 animate-spin motion-reduce:animate-none"
                    aria-hidden
                  />
                  {translations.common.status.processing}
                </>
              ) : (
                t.hisExport
              )}
            </Button>
            {isFailed && job?.lastError ? (
              <p className="text-destructive text-sm">{job.lastError}</p>
            ) : null}
          </fetcher.Form>
        )}
      </CardContent>
    </Card>
  );
}
