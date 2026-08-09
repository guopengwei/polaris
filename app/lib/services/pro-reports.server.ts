import { getR2Binding } from "@workers/shared/bindings";
import { and, desc, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { guidelineJobs, llmJobs } from "~/lib/database/schema";
import { PaymentRequiredError } from "./payment-gate.server";

type EnvWithProReportsQueue = Env & {
  PRO_REPORTS_QUEUE?: Queue;
};

type ProReportJobType = "his_export" | "patient_education";
type GuidelineAudience = "patient" | "caregiver";

export type ProReportStatus = Pick<
  typeof llmJobs.$inferSelect,
  | "id"
  | "jobType"
  | "status"
  | "resultRef"
  | "pdfKey"
  | "lastError"
  | "queuedAt"
  | "claimedAt"
  | "completedAt"
  | "createdAt"
  | "updatedAt"
>;

export type HisExportResult = {
  structured: {
    diagnosis: string;
    staging: string;
    biomarkers: Array<{
      name: string;
      value: string;
      unit: string;
    }>;
    medications: string[];
    treatmentPlan: string;
  };
  narrative: string;
};

type HisExportInput = {
  patientId: string;
  userId: string;
  userRole: string;
  language: string;
  guidelineJobId: string;
  audience?: GuidelineAudience;
};

type PatientEducationInput = {
  patientId: string;
  userId: string;
  userRole: string;
  language: string;
};

export async function getLatestCompletedGuideline(
  patientId: string,
  audience: GuidelineAudience = "patient",
) {
  const [guidelineJob] = await db
    .select({
      id: guidelineJobs.id,
      guidelineId: guidelineJobs.guidelineId,
      language: guidelineJobs.language,
      completedAt: guidelineJobs.completedAt,
      createdAt: guidelineJobs.createdAt,
      updatedAt: guidelineJobs.updatedAt,
    })
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.type, "analysis"),
        eq(guidelineJobs.audience, audience),
        eq(guidelineJobs.status, "completed"),
      ),
    )
    .orderBy(
      desc(guidelineJobs.completedAt),
      desc(guidelineJobs.updatedAt),
      desc(guidelineJobs.createdAt),
    )
    .limit(1);

  return guidelineJob ?? null;
}

export async function getHisExportStatus(patientId: string) {
  return getLatestProReportStatus(patientId, "his_export");
}

export async function getPatientEducationStatus(patientId: string) {
  return getLatestProReportStatus(patientId, "patient_education");
}

export async function getHisExportResult(
  resultRef: string | null | undefined,
  env?: Env,
): Promise<HisExportResult | null> {
  if (!resultRef) {
    return null;
  }

  const object = await getR2Binding(env).get(resultRef);
  if (!object) {
    return null;
  }

  const raw = await object.text();
  if (!raw.trim()) {
    return null;
  }

  try {
    return JSON.parse(raw) as HisExportResult;
  } catch {
    return null;
  }
}

export async function getPatientEducationResult(
  _resultRef: string | null | undefined,
  _env?: Env,
): Promise<string | null> {
  // Legacy generated artifacts were not approved against their exact output by
  // a licensed clinician. Withhold them until the governed release workflow
  // stores and verifies an immutable reviewed-artifact hash.
  return null;
}

export async function scheduleHisExportJob(
  _env: EnvWithProReportsQueue,
  _input: HisExportInput,
): Promise<string> {
  // A generative diagnosis/staging/medication plan must not be presented as
  // EMR-ready clinical documentation without source-level verification and a
  // licensed-clinician release workflow. Keep the endpoint closed until that
  // governed workflow exists; importantly, this happens before credits are
  // reserved or a job is created.
  throw new Error("HIS_EXPORT_REQUIRES_CLINICIAN_RELEASE_GATE");
}

export async function schedulePatientEducationJob(
  _env: EnvWithProReportsQueue,
  _input: PatientEducationInput,
): Promise<string> {
  // Professional initiation is not review of the subsequently generated
  // clinical prose. Keep generation closed before billing, persistence, or
  // queueing until an exact-output clinician release gate exists.
  throw new Error("PATIENT_EDUCATION_REQUIRES_CLINICIAN_RELEASE_GATE");
}

async function getLatestProReportStatus(
  patientId: string,
  jobType: ProReportJobType,
): Promise<ProReportStatus | null> {
  const [job] = await db
    .select({
      id: llmJobs.id,
      jobType: llmJobs.jobType,
      status: llmJobs.status,
      resultRef: llmJobs.resultRef,
      pdfKey: llmJobs.pdfKey,
      lastError: llmJobs.lastError,
      queuedAt: llmJobs.queuedAt,
      claimedAt: llmJobs.claimedAt,
      completedAt: llmJobs.completedAt,
      createdAt: llmJobs.createdAt,
      updatedAt: llmJobs.updatedAt,
    })
    .from(llmJobs)
    .where(
      and(
        eq(llmJobs.patientId, patientId),
        eq(llmJobs.worker, "pro-reports"),
        eq(llmJobs.jobType, jobType),
      ),
    )
    .orderBy(desc(llmJobs.updatedAt), desc(llmJobs.createdAt))
    .limit(1);

  return job ?? null;
}


export { PaymentRequiredError };
