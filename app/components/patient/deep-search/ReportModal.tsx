import { CopyIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PrintMedicalDisclaimer } from "~/components/reports/PrintMedicalDisclaimer";
import { PrintReportHeader } from "~/components/reports/PrintReportHeader";
import { ReportMedicalNotice } from "~/components/reports/ReportMedicalNotice";
import { ReportActionMenu } from "~/components/reports/report-action-menu";
import { ReportEmailDialog } from "~/components/reports/report-email-dialog";
import { Button } from "~/components/ui/button";
import { Markdown } from "~/components/ui/markdown";
import type { MarkdownComponents } from "~/components/ui/markdown-types";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "~/components/ui/responsive-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useAuthUser } from "~/hooks/use-auth-user";
import {
  buildReportPdfDownloadPath,
  buildReportPdfEmailPath,
} from "~/lib/constants/report-pdf";
import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";
import { useTranslations } from "~/lib/i18n/context";
import { normalizeDeepSearchReportMarkdown } from "~/lib/markdown/deep-search-report";
import { resolveReportPdfState } from "~/lib/report-pdf/state";
import type {
  DeepSearchCitationDetails,
  DeepSearchReportView,
} from "~/lib/services/deep-search-worker.server";
import { cn, formatDate } from "~/lib/utils";
import { trackUxEvent } from "~/lib/ux-analytics/client";
import {
  DeepSearchReportViewer,
  linkDeepSearchInlineCitations,
} from "./ReportViewer";

type DeepSearchReportModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: DeepSearchReportView["report"] | null;
  citations: DeepSearchCitationDetails[];
  patientName?: string | null;
};

const printMarkdownClassName =
  "report-rich-text text-sm [&_*]:overflow-wrap-anywhere [&_a]:break-all";

const printMarkdownComponents = {
  table: ({ className, ...props }) => (
    <Table className={cn("my-4 border border-border", className)} {...props} />
  ),
  thead: TableHeader,
  tbody: TableBody,
  tr: TableRow,
  th: ({ className, ...props }) => (
    <TableHead
      className={cn(
        "!whitespace-normal break-words px-4 py-2 align-top",
        className,
      )}
      {...props}
    />
  ),
  td: ({ className, ...props }) => (
    <TableCell
      className={cn(
        "!whitespace-normal break-words px-4 py-2 align-top",
        className,
      )}
      {...props}
    />
  ),
} satisfies MarkdownComponents;

export function DeepSearchReportModal({
  open,
  onOpenChange,
  report,
  citations,
  patientName,
}: DeepSearchReportModalProps) {
  const dictionary = useTranslations();
  const { user } = useAuthUser();
  const t = dictionary.dashboard.deepSearch;
  const reportCopy = dictionary.common.reports;
  const reportPdfActions = dictionary.common.reportPdfActions;
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const pdfState = resolveReportPdfState({
    reportStatus: report?.status ?? null,
    pdfKey: report?.pdfKey ?? null,
  });
  const isPdfReady = pdfState === "ready";
  const isPdfFailed = pdfState === "failed";
  const isPdfGenerating = pdfState === "generating";
  const reportDownloadHref = report
    ? buildReportPdfDownloadPath("deep-search", report.id)
    : null;
  const reportEmailEndpoint = report
    ? buildReportPdfEmailPath("deep-search", report.id)
    : null;

  useReportPdfPolling({
    reportType: "deep-search",
    reportId: report?.id ?? null,
    reportStatus: report?.status ?? null,
    pdfKey: report?.pdfKey ?? null,
    isEnabled: open,
  });

  const reportDate = report?.completedAt ?? report?.createdAt;
  const reportDateLabel = reportDate
    ? formatDate(reportDate, "yyyy-MM-dd")
    : "";

  function parseCitationIndex(citationKey: string) {
    const match = citationKey.match(/\d+/);
    return match ? Number.parseInt(match[0], 10) : null;
  }

  function buildCitationsMarkdown() {
    if (citations.length === 0) return "";

    const sortedCitations = [...citations].sort((left, right) => {
      const leftIndex = parseCitationIndex(left.citationKey);
      const rightIndex = parseCitationIndex(right.citationKey);
      if (leftIndex !== null && rightIndex !== null) {
        return leftIndex - rightIndex;
      }
      if (leftIndex !== null) {
        return -1;
      }
      if (rightIndex !== null) {
        return 1;
      }
      return left.citationKey.localeCompare(right.citationKey);
    });

    const lines: string[] = [];
    for (const [index, citation] of sortedCitations.entries()) {
      lines.push(`${index + 1}. ${citation.title}`);
      if (citation.authors.length > 0) {
        lines.push(`   - Authors: ${citation.authors.join(", ")}`);
      }
      if (citation.publicationDate) {
        lines.push(`   - Published: ${citation.publicationDate}`);
      }
      if (citation.accessedAt) {
        lines.push(
          `   - Accessed: ${formatDate(citation.accessedAt, "yyyy-MM-dd")}`,
        );
      }
      if (citation.url) {
        lines.push(`   - URL: ${citation.url}`);
      }
      lines.push("");
    }

    return lines.join("\n").trim();
  }

  const citationsMarkdown = buildCitationsMarkdown();
  const normalizedReportMarkdown = report?.fullReport
    ? linkDeepSearchInlineCitations(
        normalizeDeepSearchReportMarkdown(report.fullReport),
        citations,
      )
    : "";

  const handleCopyReport = async () => {
    if (!report?.fullReport) return;

    const generatedAt = reportDateLabel || formatDate(new Date(), "yyyy-MM-dd");
    const clinicalQuestion = report.userQuery?.trim();
    const contentLines = [
      `# ${t.reportModal.reportTitle}`,
      "",
      reportCopy.tagline,
      "",
      `- ${reportCopy.fields.patient}: ${patientName || reportCopy.anonymousPatient}`,
      `- ${reportCopy.fields.generated}: ${generatedAt}`,
      `- ${reportCopy.fields.citations}: ${citations.length}`,
      "",
    ];

    if (clinicalQuestion) {
      contentLines.push(
        `## ${t.reportModal.clinicalQuestionTitle}`,
        clinicalQuestion,
        "",
      );
    }

    contentLines.push(
      `## ${t.reportViewer.mainReport.title}`,
      normalizedReportMarkdown,
    );

    if (citationsMarkdown) {
      contentLines.push(
        "",
        `## ${t.reportViewer.references.title}`,
        citationsMarkdown,
      );
    }

    contentLines.push(
      "",
      "---",
      "",
      reportCopy.markdown.disclaimer,
      "",
      reportCopy.url,
    );

    const content = contentLines.join("\n").trim();

    try {
      await navigator.clipboard.writeText(content);
      toast.success(t.reportViewer.toasts.copied);
    } catch {
      toast.error(t.reportViewer.toasts.copyFailed);
    }
  };

  const handlePrintReport = () => {
    void trackUxEvent("deep_search_print_clicked");
    if (typeof window === "undefined") return;

    // Ensure print styles apply even in browsers without `:has()` support.
    document.body.classList.add("is-print-report");

    const cleanup = () => {
      document.body.classList.remove("is-print-report");
    };

    window.addEventListener("afterprint", cleanup, { once: true });
    window.addEventListener("focus", cleanup, { once: true });
    window.setTimeout(() => window.print(), 0);
  };

  return (
    <>
      <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
        <ResponsiveDialogContent className="print-report-root flex max-h-[90svh] w-[95vw] max-w-[1800px] flex-col p-0 sm:max-w-[1800px] print:max-h-none print:w-full print:max-w-none print:overflow-visible print:rounded-none print:border-none print:bg-transparent print:p-0 print:shadow-none">
          <div className="hidden print:block print:p-8 print:pb-0">
            <PrintReportHeader
              title={t.reportModal.reportTitle}
              subtitle={t.reportModal.reportSubtitle}
              tagline={reportCopy.tagline}
              rows={[
                {
                  label: reportCopy.fields.patient,
                  value: patientName ?? reportCopy.anonymousPatient,
                },
                {
                  label: reportCopy.fields.generated,
                  value: reportDateLabel,
                },
                {
                  label: reportCopy.fields.citations,
                  value: String(citations.length),
                },
              ]}
            />
            {report?.userQuery ? (
              <div className="mt-4 space-y-1 rounded-lg border p-4">
                <p className="font-semibold text-foreground text-sm">
                  {t.reportModal.clinicalQuestionTitle}
                </p>
                <p className="text-muted-foreground text-sm">
                  {report.userQuery}
                </p>
              </div>
            ) : null}
          </div>

          <ResponsiveDialogHeader className="shrink-0 border-b px-6 py-4 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-medium text-muted-foreground text-xs">
                  {t.reportModal.userQuestionLabel}
                </p>
                <ResponsiveDialogTitle className="text-left text-xl leading-snug">
                  {report?.userQuery ?? t.reportViewer.emptyTitle}
                </ResponsiveDialogTitle>
              </div>
              {report?.fullReport && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyReport}
                  >
                    <CopyIcon className="mr-2 size-3.5" aria-hidden />
                    {t.reportViewer.actions.copy}
                  </Button>
                  <ReportActionMenu
                    downloadHref={reportDownloadHref}
                    onEmail={() => setIsEmailDialogOpen(true)}
                    onPrint={handlePrintReport}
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
              )}
            </div>
          </ResponsiveDialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4 print:overflow-visible print:px-8 print:pt-6 print:pb-8">
            <div className="print:hidden">
              <DeepSearchReportViewer report={report} citations={citations} />
              <ReportMedicalNotice className="mt-4" />
            </div>

            <div className="hidden space-y-10 print:block">
              <section className="space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {t.reportViewer.mainReport.title}
                </h2>
                {report?.fullReport ? (
                  <Markdown
                    className={printMarkdownClassName}
                    components={printMarkdownComponents}
                    forceMarkdown
                  >
                    {normalizedReportMarkdown}
                  </Markdown>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    {t.reportViewer.mainReport.pending}
                  </p>
                )}
              </section>

              <section className="print-break-before-page space-y-3">
                <h2 className="font-semibold text-foreground text-lg">
                  {t.reportViewer.references.title}
                </h2>
                <p className="text-muted-foreground text-sm">
                  {t.reportViewer.references.description}
                </p>
                {citationsMarkdown ? (
                  <Markdown
                    className={printMarkdownClassName}
                    components={printMarkdownComponents}
                    forceMarkdown
                  >
                    {citationsMarkdown}
                  </Markdown>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    {t.citations.empty}
                  </p>
                )}
              </section>

              <PrintMedicalDisclaimer className="print:mt-12" />
            </div>
          </div>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <ReportEmailDialog
        open={isEmailDialogOpen}
        onOpenChange={setIsEmailDialogOpen}
        endpoint={reportEmailEndpoint}
        defaultEmail={user.email}
        labels={{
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
            queueUnavailable:
              reportPdfActions.emailDialog.errors.queueUnavailable,
            generic: reportPdfActions.emailDialog.errors.generic,
          },
        }}
      />
    </>
  );
}
