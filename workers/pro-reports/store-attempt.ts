import type { getWorkerDb } from "@workers/shared/database";
import { sha256Hex } from "~/lib/crypto/hash";
import { professionalAttemptKey } from "~/lib/pro-reports/artifacts";
import {
  confirmReportArtifact,
  registerReportArtifact,
} from "~/lib/services/report-pdf-ownership.server";

export async function storeProfessionalAttempt(
  db: ReturnType<typeof getWorkerDb>,
  bucket: R2Bucket,
  input: {
    patientId: string;
    reportId: string;
    attempt: number;
    type: "his-export" | "patient-education";
    content: string;
    customMetadata?: Record<string, string>;
  },
) {
  const digest = await sha256Hex(input.content);
  const key = professionalAttemptKey(input, digest);
  // Register before the PUT, even if this attempt never wins publication.
  await registerReportArtifact(db, input, key, true);
  try {
    const object = await bucket.put(key, input.content, {
      onlyIf: { etagDoesNotMatch: "*" },
      customMetadata: { ...input.customMetadata, digest },
    });
    if (!object) throw new Error("PRO_REPORT_ATTEMPT_COLLISION");
  } finally {
    await confirmReportArtifact(db, input.patientId, key);
  }
  return key;
}
