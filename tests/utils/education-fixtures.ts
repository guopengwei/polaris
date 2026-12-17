import { sha256Hex } from "~/lib/crypto/hash";
import {
  EDUCATION_CONTRACT_VERSION,
  educationJobVersions,
  educationRequestKey,
  professionalAttemptKey,
} from "~/lib/pro-reports/artifacts";

export async function educationFixture(
  bucket: R2Bucket,
  patientId: string,
  reportId: string,
  options: {
    language?: string;
    markdown?: string;
    snapshotId?: string;
    snapshotHash?: string;
  } = {},
) {
  const source = {
    patientId,
    language: options.language ?? "en",
    snapshotId: options.snapshotId ?? "pdf-snapshot",
    snapshotHash: options.snapshotHash ?? "pdf-snapshot-hash",
  };
  const requestKey = await educationRequestKey(source);
  const markdown =
    options.markdown ??
    "# Understanding Your Diagnosis\n\nThis is a synthetic summary.";
  const digest = await sha256Hex(markdown);
  const resultRef = professionalAttemptKey(
    { patientId, reportId, type: "patient-education", attempt: 1 },
    digest,
  );
  await bucket.put(resultRef, markdown, {
    customMetadata: {
      ...source,
      digest,
      status: "review_required",
      completion: "STOP",
      contractVersion: String(EDUCATION_CONTRACT_VERSION),
    },
  });
  return {
    resultRef,
    requestKey,
    ...educationJobVersions,
    attempt: 1,
    payload: JSON.stringify({
      ...source,
      contractVersion: EDUCATION_CONTRACT_VERSION,
      requestKey,
    }),
  };
}
