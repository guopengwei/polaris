import {
  isLlmJobRuntimeV2GuidelineEnabled,
  isLlmJobRuntimeV2SecondOpinionEnabled,
} from "@workers/shared/llm-jobs/flags";
import { and, asc, eq, inArray, lte, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { guidelineJobs, jobPaymentRecords } from "~/lib/database/schema";
import { safeParseJson } from "~/lib/json";
import {
  enqueueGuidelineAnalysisJobWithReservedPayment,
  enqueueGuidelineRecommendationJobWithReservedPayment,
} from "./guideline-worker.server";
import { loadSnapshotByHashFromDb } from "./patient-snapshot-storage.server";
import { enqueueSecondOpinionJobWithReservedPayment } from "./second-opinion-worker.server";

/** Rebuild the canonical owner only from the same durable legacy admission. */
export async function recoverDirectPaidAdmissions(
  env: Env & { API_AUTH_TOKEN?: string },
  now = new Date(),
) {
  const enabled = [
    ...(env.SECOND_OPINION_SERVICE && isLlmJobRuntimeV2SecondOpinionEnabled(env)
      ? ["second-opinion" as const]
      : []),
    ...(env.GUIDELINE_SERVICE && isLlmJobRuntimeV2GuidelineEnabled(env)
      ? ["analysis" as const, "recommendation" as const]
      : []),
  ];
  if (!env.API_AUTH_TOKEN || !enabled.length) return;
  const rows = await db
    .select({
      owner: guidelineJobs,
      paymentId: jobPaymentRecords.id,
      observedAt: jobPaymentRecords.updatedAt,
    })
    .from(guidelineJobs)
    .innerJoin(
      jobPaymentRecords,
      and(
        eq(jobPaymentRecords.jobId, guidelineJobs.id),
        sql`${jobPaymentRecords.serviceType}=CASE ${guidelineJobs.type}
        WHEN 'second-opinion' THEN 'second_opinion'
        WHEN 'analysis' THEN 'guideline_analysis'
        WHEN 'recommendation' THEN 'guideline_recommendation' END`,
      ),
    )
    .where(
      and(
        inArray(guidelineJobs.type, enabled),
        eq(guidelineJobs.status, "queued"),
        inArray(jobPaymentRecords.paymentStatus, ["reserved", "free_trial"]),
        lte(jobPaymentRecords.updatedAt, new Date(now.getTime() - 5 * 60_000)),
        sql`json_extract(CASE WHEN json_valid(${jobPaymentRecords.metadata}) THEN ${jobPaymentRecords.metadata} END, '$.pendingAdmission')='direct'
        AND json_extract(CASE WHEN json_valid(${jobPaymentRecords.metadata}) THEN ${jobPaymentRecords.metadata} END, '$.directAdmission.patientId')=${guidelineJobs.patientId}
        AND json_extract(CASE WHEN json_valid(${jobPaymentRecords.metadata}) THEN ${jobPaymentRecords.metadata} END, '$.directAdmission.contextHash')=${guidelineJobs.contextHash}
        AND NOT EXISTS (SELECT 1 FROM llm_jobs j WHERE j.id=${guidelineJobs.id})`,
      ),
    )
    .orderBy(asc(jobPaymentRecords.updatedAt))
    .limit(12);
  let failure = false;
  for (const { owner, paymentId, observedAt } of rows) {
    try {
      const [claimed] = await db
        .update(jobPaymentRecords)
        .set({ updatedAt: now })
        .where(
          and(
            eq(jobPaymentRecords.id, paymentId),
            eq(jobPaymentRecords.updatedAt, observedAt),
            inArray(jobPaymentRecords.paymentStatus, [
              "reserved",
              "free_trial",
            ]),
            sql`NOT EXISTS (SELECT 1 FROM llm_jobs j WHERE j.id=${owner.id})`,
          ),
        )
        .returning({ id: jobPaymentRecords.id });
      if (!claimed) continue;
      const payload =
        safeParseJson<Record<string, unknown>>(owner.payload) ?? {};
      const force = payload.force === true;
      if (!owner.contextHash)
        throw new Error("direct_admission_missing_lineage");
      const common = {
        jobId: owner.id,
        patientId: owner.patientId,
        force,
        language: owner.language,
      };
      if (owner.type === "second-opinion" && owner.guidelineId) {
        await enqueueSecondOpinionJobWithReservedPayment(env, {
          ...common,
          guidelineId: owner.guidelineId,
          contextHash: owner.contextHash,
          questions: Array.isArray(payload.questions)
            ? payload.questions.filter(
                (question): question is string => typeof question === "string",
              )
            : [],
        });
      } else {
        const snapshot = await loadSnapshotByHashFromDb(
          db,
          owner.patientId,
          owner.contextHash,
        );
        if (!snapshot) throw new Error("direct_admission_missing_lineage");
        if (owner.type === "analysis" && owner.guidelineId) {
          await enqueueGuidelineAnalysisJobWithReservedPayment(env, {
            ...common,
            guidelineId: owner.guidelineId,
            audience: owner.audience,
            snapshotId: snapshot.id,
            snapshotHash: owner.contextHash,
          });
        } else if (owner.type === "recommendation") {
          await enqueueGuidelineRecommendationJobWithReservedPayment(env, {
            ...common,
            limit:
              typeof payload.limit === "number" ? payload.limit : undefined,
            snapshotId: snapshot.id,
            snapshotHash: owner.contextHash,
          });
        } else {
          throw new Error("direct_admission_owner_mismatch");
        }
      }
    } catch {
      failure = true;
    }
  }
  if (failure) throw new Error("direct_admission_recovery_pending");
}
