import type { ReportViewMode } from "~/components/patient/report-view-mode-toggle";

export function resolveSecondOpinionDisplayLayout(
  embeddedInWorkspace: boolean,
  reportViewMode: ReportViewMode,
) {
  return {
    showReportHeader: !embeddedInWorkspace,
    showViewModeToggle: !embeddedInWorkspace,
    showPatientOverview: !embeddedInWorkspace,
    showClinicalDetails: embeddedInWorkspace || reportViewMode === "clinical",
    showMedicalNotice: !embeddedInWorkspace,
  };
}
