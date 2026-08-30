import { AiDataQualityCard } from "~/components/patient/ai-data-quality-card";
import { MolecularTumorBoardPatientOverview } from "~/components/patient/molecular-tumor-board/MolecularTumorBoardPatientOverview";
import type { ReportViewMode } from "~/components/patient/report-view-mode-toggle";
import { PrintMedicalDisclaimer } from "~/components/reports/PrintMedicalDisclaimer";
import { CardContent } from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import type { MarkdownComponents } from "~/components/ui/markdown-types";
import {
  findMolecularTumorBoardTabMarkdown,
  type MolecularTumorBoardReportTabWithShortLabel,
} from "~/lib/services/molecular-tumor-board-report-sections";

import { MtbClinicalReportPanel } from "./MtbClinicalReportPanel";
import { MtbReportStatusPlaceholder } from "./MtbReportStatusPlaceholder";

type MtbTaskStatus = "queued" | "processing" | "failed" | "completed";

export function MtbReportContent({
  reportMarkdown,
  reportStatus,
  reportCompletedAt,
  reportUpdatedAt,
  tumorBoardDocumentCount,
  hasNewerSourceDocuments,
  reportTabs,
  activeReportTab,
  onSelectReportTab,
  viewMode,
  onChangeViewMode,
  reportMarkdownClassName,
  reportMarkdownComponents,
  sectionNavigationLabel,
  openReferencesLabel,
  openSourceLabel,
  emptyReferencesLabel,
  backToOverviewLabel,
  processingHint,
  queuedHint,
  failedHint,
  emptyReportHint,
  retryLabel,
  isRetrying,
  onRetry,
}: {
  reportMarkdown: string | null;
  reportStatus: MtbTaskStatus;
  reportCompletedAt: string | null;
  reportUpdatedAt: string;
  tumorBoardDocumentCount: number | null;
  hasNewerSourceDocuments: boolean;
  reportTabs: MolecularTumorBoardReportTabWithShortLabel[];
  activeReportTab: string;
  onSelectReportTab: (tab: string) => void;
  viewMode: ReportViewMode;
  onChangeViewMode: (mode: ReportViewMode) => void;
  reportMarkdownClassName: string;
  reportMarkdownComponents: MarkdownComponents;
  sectionNavigationLabel: string;
  openReferencesLabel: string;
  openSourceLabel: string;
  emptyReferencesLabel: string;
  backToOverviewLabel: string;
  processingHint: string;
  queuedHint: string;
  failedHint: string;
  emptyReportHint: string;
  retryLabel: string;
  isRetrying: boolean;
  onRetry?: () => void;
}) {
  const summaryMarkdown = findMolecularTumorBoardTabMarkdown(reportTabs, [
    "patient-bottom-line",
    "executive",
    "summary",
  ]);
  const caseFactsMarkdown = findMolecularTumorBoardTabMarkdown(reportTabs, [
    "case-facts",
  ]);
  const keyTakeawaysMarkdown = findMolecularTumorBoardTabMarkdown(reportTabs, [
    "takeaways",
  ]);
  const variantsMarkdown = findMolecularTumorBoardTabMarkdown(reportTabs, [
    "variant-interpretation",
    "variants",
  ]);
  const nextStepsMarkdown = findMolecularTumorBoardTabMarkdown(reportTabs, [
    "next-steps",
  ]);
  const uncertaintyMarkdown = findMolecularTumorBoardTabMarkdown(reportTabs, [
    "uncertainty",
  ]);

  const variantsTabValue = reportTabs.some(
    (tab) => tab.value === "variant-interpretation",
  )
    ? "variant-interpretation"
    : reportTabs.some((tab) => tab.value === "variants")
      ? "variants"
      : null;
  const hasReferencesTab = reportTabs.some((tab) => tab.value === "references");

  return (
    <CardContent className="flex flex-col p-0">
      {reportMarkdown ? (
        <>
          <div className="hidden print:block">
            <div className="p-6 md:p-8 print:p-8 print:pt-0">
              <Markdown
                className={reportMarkdownClassName}
                components={reportMarkdownComponents}
              >
                {reportMarkdown}
              </Markdown>
              <PrintMedicalDisclaimer className="print:mt-12" />
            </div>
          </div>
          {viewMode === "simple" ? (
            <div className="min-h-0 flex-1 print:hidden">
              <div className="space-y-6 p-6 md:p-8">
                <AiDataQualityCard
                  updatedAt={reportCompletedAt ?? reportUpdatedAt}
                  documentCount={tumorBoardDocumentCount}
                  hasNewerData={hasNewerSourceDocuments}
                />
                <MolecularTumorBoardPatientOverview
                  summaryMarkdown={summaryMarkdown}
                  caseFactsMarkdown={caseFactsMarkdown}
                  keyTakeawaysMarkdown={keyTakeawaysMarkdown}
                  variantsMarkdown={variantsMarkdown}
                  nextStepsMarkdown={nextStepsMarkdown}
                  uncertaintyMarkdown={uncertaintyMarkdown}
                  onShowClinicalDetails={() => onChangeViewMode("clinical")}
                  onViewVariants={
                    variantsTabValue
                      ? () => {
                          onSelectReportTab(variantsTabValue);
                          onChangeViewMode("clinical");
                        }
                      : undefined
                  }
                  onViewReferences={
                    hasReferencesTab
                      ? () => {
                          onSelectReportTab("references");
                          onChangeViewMode("clinical");
                        }
                      : undefined
                  }
                />
              </div>
            </div>
          ) : reportTabs.length > 0 ? (
            <MtbClinicalReportPanel
              tabs={reportTabs}
              activeTab={activeReportTab}
              onSelectTab={onSelectReportTab}
              reportMarkdownClassName={reportMarkdownClassName}
              reportMarkdownComponents={reportMarkdownComponents}
              sectionNavigationLabel={sectionNavigationLabel}
              openReferencesLabel={openReferencesLabel}
              openSourceLabel={openSourceLabel}
              emptyReferencesLabel={emptyReferencesLabel}
              backToOverviewLabel={backToOverviewLabel}
            />
          ) : (
            <div className="min-h-0 flex-1 print:hidden">
              <div className="space-y-4 p-6 md:p-8">
                <Markdown
                  className={reportMarkdownClassName}
                  components={reportMarkdownComponents}
                >
                  {reportMarkdown}
                </Markdown>
              </div>
            </div>
          )}
        </>
      ) : (
        <MtbReportStatusPlaceholder
          status={reportStatus}
          processingHint={processingHint}
          queuedHint={queuedHint}
          failedHint={failedHint}
          emptyReportHint={emptyReportHint}
          retryLabel={retryLabel}
          isRetrying={isRetrying}
          onRetry={onRetry}
        />
      )}
    </CardContent>
  );
}
