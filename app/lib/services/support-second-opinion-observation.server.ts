import { sha256Hex } from "~/lib/crypto/hash";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  fetchSecondOpinionJobs,
  fetchSecondOpinionReports,
  fetchSelectedGuidelineId,
} from "~/lib/queries/second-opinion.server";

export async function getSupportSecondOpinionView(
  patientId: string,
  language: LanguageCode,
  canManage: boolean,
) {
  const filters = { language, includeCandidAssessment: true };
  const [reports, jobs, selectedGuidelineId] = await Promise.all([
    fetchSecondOpinionReports(patientId, filters),
    fetchSecondOpinionJobs(patientId, filters),
    fetchSelectedGuidelineId(patientId),
  ]);
  const signature = await sha256Hex(
    JSON.stringify([
      patientId,
      language,
      canManage,
      selectedGuidelineId,
      reports,
      jobs,
    ]),
  );
  return { reports, jobs, selectedGuidelineId, signature };
}
