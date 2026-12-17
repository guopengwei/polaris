import {
  CheckIcon,
  ClipboardCopyIcon,
  FileTextIcon,
  Loader2Icon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { redactAiModelNames } from "~/lib/ai/display";
import { useTranslations } from "~/lib/i18n/context";
import { useWorkflowControlsCopy } from "~/lib/i18n/workflow-controls-copy";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { HIS_EXPORT_REVIEW_WARNING } from "~/lib/pro-reports/his-export";
import type { ProfessionalReportArtifact } from "~/lib/services/pro-report-provenance.server";
import type { HisExportResult } from "~/lib/services/pro-reports.server";
import { cn } from "~/lib/utils";
import { useProfessionalGeneration } from "./use-professional-generation";

type LatestGuidelineSummary = {
  id: string;
  completedAt: string | Date | null;
};

type ProReportJob = {
  id: string;
  status: string;
  lastError: string | null;
  artifact?: ProfessionalReportArtifact | null;
};

type HisExportCardProps = {
  latestGuideline: LatestGuidelineSummary | null;
  job: ProReportJob | null;
  result: HisExportResult | null;
};

function toTextList(values: string[]) {
  return values.filter(Boolean).join(", ");
}

export function formatHisExportClipboardValue(value: string) {
  return `${HIS_EXPORT_REVIEW_WARNING} ${value}`;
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
  const { fetcher, failure, submit } =
    useProfessionalGeneration("scheduleHisExport");
  const workflowCopy = useWorkflowControlsCopy();
  const translations = useTranslations();
  const t = translations.dashboard.explore;
  const fieldLabels = t.hisExportFields;
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const sourceDate = result
    ? job?.artifact?.guidelineCompletedAt
    : latestGuideline?.completedAt;
  const isDisabled = !latestGuideline;
  const isSubmitting =
    fetcher.state !== "idle" || isActiveOrPendingLlmJobStatus(job?.status);
  const isFailed = job?.status === "failed";
  const priorOutput = Boolean(
    result && (failure || isFailed || isSubmitting || job?.artifact?.stale),
  );
  const fields = result ? formatResultFields(result, fieldLabels) : [];

  const handleCopy = async (value: string, field: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedField(field);
    toast.success(t.copiedToClipboard);
    window.setTimeout(() => {
      setCopiedField((current) => (current === field ? null : current));
    }, 1500);
  };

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
        {sourceDate ? (
          <p className="text-muted-foreground text-xs">
            {t.hisExportGuidelineDate.replace(
              "{date}",
              new Intl.DateTimeFormat(undefined, {
                dateStyle: "medium",
              }).format(new Date(sourceDate)),
            )}
          </p>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        {priorOutput && (
          <p
            role="status"
            className="text-amber-700 text-sm dark:text-amber-300"
          >
            {workflowCopy.earlier}
          </p>
        )}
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
                      onClick={() =>
                        handleCopy(
                          formatHisExportClipboardValue(field.value),
                          field.key,
                        )
                      }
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
        ) : null}
        {job?.artifact?.stale ? (
          <p
            role="status"
            className="text-amber-700 text-sm dark:text-amber-300"
          >
            {t.runAll.earlierSnapshot}
          </p>
        ) : null}
        {job?.artifact?.completedAt ? (
          <p className="text-muted-foreground text-xs">
            {translations.common.analysisReportWorkspace.generated}:{" "}
            {new Date(job.artifact.completedAt).toLocaleDateString()}
          </p>
        ) : null}
        <fetcher.Form method="post" className="space-y-3" onSubmit={submit}>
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
            ) : result ? (
              translations.supportWorkspace.summary.clinicalSummary.regenerate
            ) : (
              t.hisExport
            )}
          </Button>
          {failure && (
            <p role="alert" className="text-destructive text-sm">
              {failure}
            </p>
          )}
          {isFailed && job?.lastError ? (
            <p role="alert" className="text-destructive text-sm">
              {redactAiModelNames(job.lastError)}
            </p>
          ) : null}
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}
