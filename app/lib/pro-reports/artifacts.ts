import { sha256Hex } from "~/lib/crypto/hash";
import { safeParseObject } from "~/lib/json";
import { buildPdfPresentationKey } from "~/lib/report-pdf/presentation";

export function professionalAttemptKey(
  input: {
    patientId: string;
    reportId: string;
    attempt: number;
    type: "his-export" | "patient-education";
  },
  digest: string,
) {
  const extension = input.type === "his-export" ? "json" : "md";
  return `reports/${input.patientId}/professional-source/${input.type}/${input.reportId}/attempt-${input.attempt}-${digest}.${extension}`;
}

// One version covers generation, the canonical request, the source and PDF.
// v3 adds immutable, content-addressed source ownership and PDF provenance.
export const EDUCATION_CONTRACT_VERSION = 3;
export const educationJobVersions = {
  promptVersion: EDUCATION_CONTRACT_VERSION,
  schemaVersion: EDUCATION_CONTRACT_VERSION,
} as const;

type EducationIdentity = {
  patientId: string;
  language: string;
  snapshotId: string;
  snapshotHash: string;
};

export function educationRequestKey(source: EducationIdentity) {
  return sha256Hex(
    JSON.stringify({
      type: "patient_education",
      patientId: source.patientId,
      snapshotId: source.snapshotId,
      snapshotHash: source.snapshotHash,
      language: source.language,
      ...educationJobVersions,
    }),
  );
}

type EducationJob = {
  id: string;
  patientId: string;
  attempt: number;
  promptVersion: number;
  schemaVersion: number;
  requestKey: string | null;
  payload: string | null;
  resultRef: string | null;
};

export async function currentEducationIdentity(job: EducationJob) {
  const payload = safeParseObject(job.payload);
  if (
    job.promptVersion !== EDUCATION_CONTRACT_VERSION ||
    job.schemaVersion !== EDUCATION_CONTRACT_VERSION ||
    !payload ||
    payload.patientId !== job.patientId ||
    payload.contractVersion !== EDUCATION_CONTRACT_VERSION ||
    !job.requestKey ||
    payload.requestKey !== job.requestKey ||
    typeof payload.snapshotId !== "string" ||
    !payload.snapshotId ||
    typeof payload.snapshotHash !== "string" ||
    !payload.snapshotHash ||
    typeof payload.language !== "string" ||
    !payload.language
  )
    return null;
  const source = {
    patientId: job.patientId,
    language: payload.language,
    snapshotId: payload.snapshotId,
    snapshotHash: payload.snapshotHash,
  };
  return (await educationRequestKey(source)) === job.requestKey ? source : null;
}

export async function readEducationSource(bucket: R2Bucket, job: EducationJob) {
  if (!job.resultRef || job.attempt < 1) return null;
  const source = await currentEducationIdentity(job);
  if (!source) return null;
  const digest = /-([a-f0-9]{64})\.md$/u.exec(job.resultRef)?.[1];
  if (
    !digest ||
    job.resultRef !==
      professionalAttemptKey(
        {
          patientId: job.patientId,
          reportId: job.id,
          attempt: job.attempt,
          type: "patient-education",
        },
        digest,
      )
  )
    return null;
  const object = await bucket.get(job.resultRef);
  const metadata = object?.customMetadata;
  if (
    !object ||
    metadata?.contractVersion !== String(EDUCATION_CONTRACT_VERSION) ||
    metadata.digest !== digest ||
    metadata.completion !== "STOP" ||
    (metadata.status !== "review_required" &&
      metadata.status !== "insufficient_evidence") ||
    metadata.snapshotId !== source.snapshotId ||
    metadata.snapshotHash !== source.snapshotHash ||
    metadata.language !== source.language
  )
    return null;
  const markdown = await object.text();
  return markdown.trim() && (await sha256Hex(markdown)) === digest
    ? markdown
    : null;
}

export function currentEducationPdf(
  metadata: Record<string, string> | undefined,
  resultRef: string | null,
) {
  return (
    !!resultRef &&
    metadata?.educationSourceRef === resultRef &&
    metadata.educationContractVersion === String(EDUCATION_CONTRACT_VERSION)
  );
}

export async function educationPdfKey(
  bucket: R2Bucket,
  job: Pick<EducationJob, "id" | "patientId" | "resultRef"> & {
    pdfKey: string | null;
  },
) {
  if (!job.pdfKey || job.pdfKey === "failed") return job.pdfKey;
  const expected = buildPdfPresentationKey({
    patientId: job.patientId,
    reportId: job.id,
    reportType: "patient-education",
  });
  if (job.pdfKey !== expected) return "failed";
  const pdf = await bucket.head(expected);
  return pdf?.size && currentEducationPdf(pdf.customMetadata, job.resultRef)
    ? expected
    : "failed";
}
