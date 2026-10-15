import { loadPdfFontBytes } from "@workers/pdf/utils/load-fonts";
import {
  pdfContentText,
  renderPdfWithPdfKit,
} from "@workers/pdf/utils/pdfkit-renderer";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { getLanguageMetadata } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";
import type { TrialCandidateAssessment } from "~/lib/trial-candidate-assessment/contracts";
import { buildAssessmentExport } from "~/lib/trial-candidate-assessment/export";
import type { ReviewDispositionEvent } from "~/lib/trial-candidate-assessment/persistence.server";

/** Uses the same role-governed projection as CSV/JSON, never an abbreviated PDF branch. */
export async function buildTrialCandidateAssessmentPdf(
  assessment: TrialCandidateAssessment,
  dispositions: ReviewDispositionEvent[],
  language: LanguageCode = "en",
): Promise<Uint8Array> {
  // The governed discussion packet is an English artifact until clinical translation
  // is released. Label this once for the whole artifact, including PDF metadata.
  const dictionary = getMergedDictionary("en");
  const copy = dictionary.dashboard.trials.assessmentPdf;
  const markdown = buildAssessmentExport(assessment, {
    patientId: assessment.patientId,
    format: "markdown",
    dispositions,
  }).content;
  const notices = [
    dictionary.common.analysisReportWorkspace.clinicianReviewWarning,
  ];
  if (language !== "en")
    notices.push(
      `Requested language: ${getLanguageMetadata(language).nativeName}. Effective artifact language: English. Clinical translation review has not been released. Exact source-language protocol text is preserved.`,
    );
  const input = {
    title: copy.title,
    subtitle: copy.screeningNotice,
    markdown,
    metadata: [
      { label: copy.snapshotDate, value: assessment.patientSnapshot.createdAt },
    ],
    notices,
    language: "en",
    direction: "ltr" as const,
    medicalDisclaimer: dictionary.common.reports.medicalDisclaimer,
  };
  const fonts = await loadPdfFontBytes(getRuntimeEnv(), pdfContentText(input));
  return renderPdfWithPdfKit({ ...input, fonts });
}
