import { BookOpenTextIcon, Loader2Icon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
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
import { useWorkflowControlsCopy } from "~/lib/i18n/workflow-controls-copy";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { printReviewedReport } from "~/lib/pro-reports/isolated-print";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import type { ProfessionalReportArtifact } from "~/lib/services/pro-report-provenance.server";
import { useProfessionalGeneration } from "./use-professional-generation";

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
  const { fetcher, failure, submit } = useProfessionalGeneration(
    "schedulePatientEducation",
  );
  const workflowCopy = useWorkflowControlsCopy();
  const translations = useTranslations();
  const t = translations.dashboard.explore;
  const reportPdfActions = translations.common.reportPdfActions;
  const [composition, setComposition] = useState<{
    id: string;
    artifactId: string;
    endpoint: string;
    revision: string;
  } | null>(null);
  const [printFailed, setPrintFailed] = useState(false);
  const visibleReport = useRef<HTMLDivElement>(null);

  const isSubmitting =
    fetcher.state !== "idle" || isActiveOrPendingLlmJobStatus(job?.status);
  const isCompleted = Boolean(result);
  const artifact = job?.artifact;
  const artifactId = artifact?.id;
  const revision = artifact?.sourceRevision;
  const artifactStatus = artifact ? "completed" : null;
  const isFailed = job?.status === "failed";
  const priorOutput = Boolean(
    result && (failure || isFailed || isSubmitting || artifact?.stale),
  );
  const pdfKey = artifact?.pdfKey ?? null;
  const downloadHref =
    artifactId && revision
      ? `${buildReportPdfDownloadPath("patient-education", artifactId)}?revision=${encodeURIComponent(revision)}`
      : null;
  const emailEndpoint =
    artifactId && revision
      ? buildReportPdfEmailPath("patient-education", artifactId)
      : null;
  const validComposition =
    composition &&
    result &&
    composition.artifactId === artifactId &&
    composition.revision === revision
      ? composition
      : null;
  const pdfState = resolveReportPdfState({
    reportStatus: artifactStatus ?? null,
    pdfKey,
  });
  const isPdfReady = pdfState === "ready" && Boolean(emailEndpoint);
  const isPdfFailed = pdfState === "failed";
  const isPdfGenerating = pdfState === "generating";

  useReportPdfPolling({
    reportType: "patient-education",
    reportId: artifactId ?? null,
    reportStatus: artifactStatus ?? null,
    pdfKey,
    isEnabled: Boolean(artifactId && result),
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
    if (!visibleReport.current || !result) return;
    setPrintFailed(
      !printReviewedReport(visibleReport.current, t.patientEducation),
    );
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
        {priorOutput && (
          <p
            role="status"
            className="text-amber-700 text-sm dark:text-amber-300"
          >
            {workflowCopy.earlier}
          </p>
        )}
        {composition && !validComposition && (
          <p
            role="alert"
            className="text-amber-700 text-sm dark:text-amber-300"
          >
            {workflowCopy.replaced}
          </p>
        )}
        {printFailed && (
          <p role="alert" className="text-destructive text-sm">
            {translations.common.messages.pleaseTryAgain}
          </p>
        )}
        {!result && job?.status === "completed" ? (
          <p role="status" className="text-destructive text-sm">
            {reportPdfActions.emailDialog.errors.reportNotFound}
          </p>
        ) : null}
        {isCompleted ? (
          <>
            <div
              ref={visibleReport}
              className="rounded-lg border border-border/60 bg-background p-4"
            >
              <Markdown className="[&>*]:overflow-wrap-anywhere text-sm leading-relaxed">
                {result ?? ""}
              </Markdown>
            </div>

            <div className="flex justify-end">
              <ReportActionMenu
                downloadHref={downloadHref}
                onEmail={() => {
                  if (artifactId && emailEndpoint && revision) {
                    setComposition({
                      id: crypto.randomUUID(),
                      artifactId,
                      endpoint: emailEndpoint,
                      revision,
                    });
                  }
                }}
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

            {validComposition && (
              <ReportEmailDialog
                key={validComposition.id}
                open
                onOpenChange={(open) => {
                  if (!open) {
                    setComposition((current) =>
                      current?.id === validComposition.id ? null : current,
                    );
                  }
                }}
                endpoint={validComposition.endpoint}
                sourceRevision={validComposition.revision}
                revisionChangedMessage={workflowCopy.replaced}
                labels={emailDialogLabels}
              />
            )}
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
