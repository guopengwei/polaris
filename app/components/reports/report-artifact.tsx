import { PageHeader } from "~/components/layout/page-header";
import { ReportMedicalNotice } from "~/components/reports/ReportMedicalNotice";
import { Button } from "~/components/ui/button";
import { Markdown } from "~/components/ui/markdown";
import { buildReportPdfDownloadPath } from "~/lib/constants/report-pdf";
import { useTranslations } from "~/lib/i18n/context";
import type { loadReportArtifact } from "~/lib/services/report-artifact.server";

export function ReportArtifact({
  data,
  headingLevel = "h1",
}: {
  data: Awaited<ReturnType<typeof loadReportArtifact>>;
  headingLevel?: "h1" | "h2";
}) {
  const t = useTranslations();
  const { record, report, blocked } = data;
  const labels = t.common.analysisReportWorkspace;
  const actions = t.common.reportPdfActions;
  return (
    <section className="space-y-5" data-report-id={record.reportId}>
      <PageHeader
        as={headingLevel}
        title={report?.title ?? t.supportWorkspace.layout.categories.clinical}
      />
      <ReportMedicalNotice compact />
      <p className="break-all text-muted-foreground text-sm">
        {t.common.reports.fields.reference}: {record.reportId}
      </p>
      {report ? (
        <>
          <p className="text-sm">
            {t.common.reports.fields.language}: {report.language}
          </p>
          {record.state === "ready" ? (
            <Button asChild variant="outline">
              <a
                href={buildReportPdfDownloadPath(
                  record.reportType,
                  record.reportId,
                )}
              >
                {actions.downloadPdf}
              </a>
            </Button>
          ) : (
            <p role="status">
              {record.state === "failed"
                ? actions.pdfUnavailable
                : actions.generatingPdf}
            </p>
          )}
          <div
            dir={report.language === "ar" ? "rtl" : "ltr"}
            lang={report.language}
          >
            <Markdown
              components={{
                h1: ({ children }) => <h3>{children}</h3>,
                h2: ({ children }) => <h3>{children}</h3>,
              }}
            >
              {report.markdown}
            </Markdown>
          </div>
        </>
      ) : (
        <p role="status">
          {blocked === "report_upgrade_required"
            ? labels.upgradeDescription
            : labels.unsupportedDescription}
        </p>
      )}
    </section>
  );
}
