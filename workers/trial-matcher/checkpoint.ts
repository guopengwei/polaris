import type {
  ClinicalTrial,
  TrialAssessment,
  TrialAssessmentRequest,
  TrialSearchTerms,
} from "./engine";

const KV_PREFIX = "trial-checkpoint:";
const KV_TTL_SECONDS = 3600; // 1 hour

export type TrialMatchCheckpoint = {
  searchTerms: TrialSearchTerms;
  trials: ClinicalTrial[];
  pendingAssessments: { index: number; trialKey: string }[];
  assessmentBatches: TrialAssessmentRequest[][];
  assessedResults: Record<string, TrialAssessment>;
  currentBatchIndex: number;
  contextSummary: string;
  contextHash: string;
  language: string;
  guidelineSeed?: string | null;
  patientId: string;
  searchOverrides?: Record<string, unknown>;
  strictLocation?: boolean;
  assessmentLimit?: number;
  preAssessmentReasons: Record<number, string[]>;
};

function kvKey(jobId: string): string {
  return `${KV_PREFIX}${jobId}`;
}

export async function saveCheckpoint(
  kv: KVNamespace,
  jobId: string,
  data: TrialMatchCheckpoint,
): Promise<void> {
  await kv.put(kvKey(jobId), JSON.stringify(data), {
    expirationTtl: KV_TTL_SECONDS,
  });
}

export async function loadCheckpoint(
  kv: KVNamespace,
  jobId: string,
): Promise<TrialMatchCheckpoint | null> {
  const raw = await kv.get(kvKey(jobId));
  if (!raw) return null;
  return JSON.parse(raw) as TrialMatchCheckpoint;
}

export async function deleteCheckpoint(
  kv: KVNamespace,
  jobId: string,
): Promise<void> {
  await kv.delete(kvKey(jobId));
}
