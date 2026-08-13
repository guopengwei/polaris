import { describe, expect, it } from "vitest";

import {
  deepSearchReports,
  guidelineAnalysisRuns,
  llmJobs,
  molecularTumorBoardReports,
  secondOpinionReports,
  trialSearchPdfs,
} from "~/lib/database/schema";
import type { GuidelineAnalysisView } from "~/lib/queries/guidelines.server";
import type { SecondOpinionReportView } from "~/lib/queries/second-opinion.server";
import type { DeepSearchReportView } from "~/lib/services/deep-search-worker.server";
import type { MolecularTumorBoardTaskSummary } from "~/lib/services/molecular-tumor-board.server";
import type { TrialMatchingJobSummary } from "~/lib/services/trial-matching.worker.server";

type AssertHasPdfKey<T extends { pdfKey: string | null }> = T;
type AssertHasTrialSearchPdfKey<
  T extends { trialSearchPdfKey: string | null },
> = T;

type _GuidelineAnalysisViewHasPdfKey = AssertHasPdfKey<GuidelineAnalysisView>;
type _SecondOpinionReportViewHasPdfKey =
  AssertHasPdfKey<SecondOpinionReportView>;
type _MolecularTumorBoardTaskSummaryHasPdfKey =
  AssertHasPdfKey<MolecularTumorBoardTaskSummary>;
type _TrialMatchingJobSummaryHasTrialSearchPdfKey =
  AssertHasTrialSearchPdfKey<TrialMatchingJobSummary>;

type _DeepSearchReportViewReportHasPdfKey = AssertHasPdfKey<
  DeepSearchReportView["report"]
>;

describe("report PDF database view contracts", () => {
  it("includes PDF key fields in report view types", () => {
    expect(true).toBe(true);
  });

  it("adds PDF columns to report tables", () => {
    expect(llmJobs.pdfKey).toBeDefined();
    expect(guidelineAnalysisRuns.pdfKey).toBeDefined();
    expect(secondOpinionReports.pdfKey).toBeDefined();
    expect(deepSearchReports.pdfKey).toBeDefined();
    expect(molecularTumorBoardReports.pdfKey).toBeDefined();
  });

  it("defines a trial-search PDF aggregate table", () => {
    expect(trialSearchPdfs.id).toBeDefined();
    expect(trialSearchPdfs.patientId).toBeDefined();
    expect(trialSearchPdfs.contextHash).toBeDefined();
    expect(trialSearchPdfs.promptVersion).toBeDefined();
    expect(trialSearchPdfs.schemaVersion).toBeDefined();
    expect(trialSearchPdfs.pdfKey).toBeDefined();
    expect(trialSearchPdfs.matchCount).toBeDefined();
  });
});
