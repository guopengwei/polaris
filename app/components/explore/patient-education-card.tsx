import { BookOpenTextIcon, Loader2Icon } from "lucide-react";
import { useMemo, useState } from "react";
import { useFetcher } from "react-router";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { redactAiModelNames } from "~/lib/ai/display";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTranslations } from "~/lib/i18n/context";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import type { ProfessionalReportArtifact } from "~/lib/services/pro-report-provenance.server";

type ProReportJob = {
  id: string;
  status: string;
  lastError: string | null;
  artifact?: ProfessionalReportArtifact | null;
  pdfKey?: string | null;
};

type PatientEducationCardProps = {
  job: ProReportJob | null;
  result: string | null;
};

export function PatientEducationCard({
  job,
  result,
}: PatientEducationCardProps) {
  const fetcher = useFetcher();
  const translations = useTranslations();
  const t = translations.dashboard.explore;
  const reportPdfActions = translations.common.reportPdfActions;
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);

  const isSubmitting =
    fetcher.state !== "idle" || isActiveOrPendingLlmJobStatus(job?.status);
  const isCompleted = Boolean(result);
  const artifactId = job?.artifact?.id ?? job?.id;
  const artifactStatus = job?.artifact ? "completed" : job?.status;
  const isFailed = job?.status === "failed";
  const pdfKey = job?.artifact?.pdfKey ?? job?.pdfKey ?? null;
  const downloadHref = job
    ? buildReportPdfDownloadPath("patient-education", artifactId ?? job.id)
    : null;
  const emailEndpoint = job
    ? buildReportPdfEmailPath("patient-education", artifactId ?? job.id)
    : null;
  const pdfState = resolveReportPdfState({
    reportStatus: artifactStatus ?? null,
    pdfKey,
  });
  const isPdfReady = pdfState === "ready";
  const isPdfFailed = pdfState === "failed";
  const isPdfGenerating = pdfState === "generating";

  useReportPdfPolling({
    reportType: "patient-education",
    reportId: artifactId ?? null,
    reportStatus: artifactStatus ?? null,
    pdfKey,
    isEnabled: Boolean(job && result),
  });

  const emailDialogLabels = useMemo(
    () => ({
      title: reportPdfActions.emailDialog.title,
      description: reportPdfActions.emailDialog.description,
      emailLabel: reportPdfActions.emailDialog.emailLabel,
      emailPlaceholder: reportPdfActions.emailDialog.emailPlaceholder,
      cancel: reportPdfActions.emailDialog.cancel,
      send: reportPdfActions.emailDialog.send,
      sending: reportPdfActions.emailDialog.sending,
      success: reportPdfActions.emailDialog.success,
      errors: {
        invalidEmail: reportPdfActions.emailDialog.errors.invalidEmail,
        rateLimited: reportPdfActions.emailDialog.errors.rateLimited,
        reportNotFound: reportPdfActions.emailDialog.errors.reportNotFound,
        pdfGenerating: reportPdfActions.emailDialog.errors.pdfGenerating,
        pdfUnavailable: reportPdfActions.emailDialog.errors.pdfUnavailable,
        queueUnavailable: reportPdfActions.emailDialog.errors.queueUnavailable,
        generic: reportPdfActions.emailDialog.errors.generic,
      },
    }),
    [reportPdfActions.emailDialog],
  );

  const handlePrintReportFallback = () => {
    if (typeof window === "undefined") return;
    window.setTimeout(() => window.print(), 0);
  };

  return (
    <Card className="border-border/60">
      <CardHeader className="space-y-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <BookOpenTextIcon className="size-5 text-primary" aria-hidden />
          {t.patientEducation}
        </CardTitle>
        <p className="text-muted-foreground text-sm">
          {t.patientEducationDescription}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {!result && job?.status === "completed" ? (
          <p role="status" className="text-destructive text-sm">
            {reportPdfActions.emailDialog.errors.reportNotFound}
          </p>
        ) : null}
        {isCompleted ? (
          <>
            <div className="rounded-lg border border-border/60 bg-background p-4">
              <Markdown className="[&>*]:overflow-wrap-anywhere text-sm leading-relaxed">
                {result ?? ""}
              </Markdown>
            </div>

            <div className="flex justify-end">
              <ReportActionMenu
                downloadHref={downloadHref}
                onEmail={() => setIsEmailDialogOpen(true)}
                onPrint={handlePrintReportFallback}
                isPdfReady={isPdfReady}
                isPdfGenerating={isPdfGenerating}
                isPdfFailed={isPdfFailed}
                labels={{
                  downloadPdf: reportPdfActions.downloadPdf,
                  emailReport: reportPdfActions.emailReport,
                  printFallback: reportPdfActions.printFallback,
                  generatingPdf: reportPdfActions.generatingPdf,
                  pdfUnavailable: reportPdfActions.pdfUnavailable,
                  menuAriaLabel: reportPdfActions.menuAriaLabel,
                }}
              />
            </div>

            <ReportEmailDialog
              open={isEmailDialogOpen}
              onOpenChange={setIsEmailDialogOpen}
              endpoint={emailEndpoint}
              labels={emailDialogLabels}
            />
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
        <fetcher.Form method="post" className="space-y-3">
          <input type="hidden" name="intent" value="schedulePatientEducation" />
          <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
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
              t.patientEducation
            )}
          </Button>
          {isFailed && job?.lastError ? (
            <p className="text-destructive text-sm">
              {redactAiModelNames(job.lastError)}
            </p>
          ) : null}
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}
