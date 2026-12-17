import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import { getSnapshotConditionLabel } from "~/lib/documents/metadata-contracts";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  fetchSecondOpinionJobs,
  fetchSecondOpinionReports,
} from "~/lib/queries/second-opinion.server";
import { getLatestPatientSnapshot } from "./patient-snapshot-read.server";

export async function getSupportSecondOpinionView(
  patientId: string,
  language: LanguageCode,
  canManage: boolean,
) {
  const filters = { language, includeCandidAssessment: true };
  const [reports, jobs, snapshot] = await Promise.all([
    fetchSecondOpinionReports(patientId, filters),
    fetchSecondOpinionJobs(patientId, filters),
    getLatestPatientSnapshot(db, patientId),
  ]);
  const conditionLabel = getSnapshotConditionLabel(snapshot?.metadata);
  const latestSnapshotHash = snapshot?.inputHash ?? null;
  const signature = await sha256Hex(
    JSON.stringify([
      patientId,
      language,
      canManage,
      conditionLabel,
      latestSnapshotHash,
      reports,
      jobs,
    ]),
  );
  return { reports, jobs, conditionLabel, latestSnapshotHash, signature };
}
