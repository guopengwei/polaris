import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import deepSearchWorker from "@workers/deep-search";
import { createLlmJobQueueMessage, createDeepSearchQueueMessage } from "@workers/shared/queues";
import { sweepStuckLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { createDeepSearchOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { llmJobs, deepSearchReports, user } from "~/lib/database/schema";
import { eq } from "drizzle-orm";
import { createTestContext } from "../../tests/utils/test-env";
let context: Awaited<ReturnType<typeof createTestContext>>;
beforeAll(async () => { context = await createTestContext({seed:false}); (globalThis as any).__CLOUDFLARE_ENV__ = context.env; });
afterAll(() => { delete (globalThis as any).__CLOUDFLARE_ENV__; context.dispose(); });
it("reproduces a fresh sweeper message permanently pinning incomplete Deep Search as completed intent", async () => {
  const id = randomUUID(), patientId = randomUUID(), old = new Date(Date.now() - 20 * 60_000);
  await context.db.insert(user).values({id:patientId, email:`${patientId}@example.test`, name:"Review", role:"patient", emailVerified:true, createdAt:old, updatedAt:old});
  const payload = createDeepSearchQueueMessage({reportId:id, patientId, userQuery:"evidence", contextSummary:"Test patient context", language:"en"});
  await context.db.insert(deepSearchReports).values({id,patientId,userQuery:"evidence",status:"processing",metadata:JSON.stringify({attempts:1}),createdAt:old,updatedAt:old,startedAt:old});
  await context.db.insert(llmJobs).values({id,patientId,worker:"deep-search",jobType:"deep-search",status:"queued",attempt:1,payload:JSON.stringify(payload),dispatchGeneration:2,availableAt:old,queuedAt:old,createdAt:old,updatedAt:old});
  const ack=vi.fn(),retry=vi.fn();
  const body = createLlmJobQueueMessage({jobId:id,worker:"deep-search",jobType:"deep-search",phase:"default",attempt:1,dispatchGeneration:2});
  await deepSearchWorker.queue({queue:"review",messages:[{id:randomUUID(),body,attempts:1,timestamp:new Date(),ack,retry}]} as any,context.env,{waitUntil(){},passThroughOnException(){}} as any);
  const job = await context.db.query.llmJobs.findFirst({where:eq(llmJobs.id,id)});
  const report = await context.db.query.deepSearchReports.findFirst({where:eq(deepSearchReports.id,id)});
  expect(job).toMatchObject({status:"processing",terminalOutcome:'{"status":"completed"}'});
  expect(report).toMatchObject({status:"processing",fullReport:null});
  await expect(sweepStuckLlmJobs(context.db,{send:vi.fn()} as any,{worker:"deep-search",ownerTerminalizer:createDeepSearchOwnerTerminalizer(context.db),nowMs:Date.now()+20*60_000})).rejects.toThrow("llm_job_owner_not_completed");
});

import { consumeCurrentTrialCandidateAssessment } from "@workers/trial-matcher/current-assessment-consumer";
import { markPdfFailed } from "@workers/pdf/data-loaders";
import { createReportPdfQueueMessage } from "@workers/shared/queues";
const assessmentMock = vi.hoisted(() => ({ generate: vi.fn() }));
vi.mock("~/lib/services/trial-candidate-assessment-request.server", () => ({generateCurrentTrialCandidateAssessmentForPatient: assessmentMock.generate}));
it("reproduces a stale current-assessment exception terminalizing a newer worker's claim", async () => {
  const id=randomUUID(),patientId=randomUUID(),now=new Date();
  await context.db.insert(user).values({id:patientId,email:`${patientId}@example.test`,name:"Review",role:"patient",emailVerified:true,createdAt:now,updatedAt:now});
  await context.db.insert(llmJobs).values({id,patientId,worker:"trial-matcher",jobType:"trial-candidate-assessment",payload:JSON.stringify({expectedSnapshotId:"snapshot",admissionId:"admission",admissionEvidenceDigest:"digest",runtime:{}}),status:"queued",availableAt:now,queuedAt:now,createdAt:now,updatedAt:now});
  assessmentMock.generate.mockImplementationOnce(async () => {
    // Model expiration/sweep/claim while the first invocation is waiting for its provider.
    await context.db.update(llmJobs).set({attempt:2,traceId:"new-owner",status:"processing"}).where(eq(llmJobs.id,id));
    throw new Error("snapshot-changed");
  });
  const ack=vi.fn(),retry=vi.fn();
  await consumeCurrentTrialCandidateAssessment({db:context.db,env:context.env,message:{id:randomUUID(),body:{},attempts:1,timestamp:now,ack,retry} as any,canonicalMessage:createLlmJobQueueMessage({jobId:id,worker:"trial-matcher",jobType:"trial-candidate-assessment",phase:"default",attempt:0,dispatchGeneration:1}),metrics:{record:vi.fn()},requestId:"review"});
  expect(await context.db.query.llmJobs.findFirst({where:eq(llmJobs.id,id)})).toMatchObject({attempt:2,status:"failed",lastError:"trial_assessment_contract_failed"});
});
it("reproduces a delayed failed PDF delivery discarding another delivery's successful key", async () => {
  const id=randomUUID(),patientId=randomUUID(),now=new Date();
  await context.db.insert(user).values({id:patientId,email:`${patientId}@example.test`,name:"Review",role:"patient",emailVerified:true,createdAt:now,updatedAt:now});
  await context.db.insert(deepSearchReports).values({id,patientId,userQuery:"evidence",status:"completed",fullReport:"finished",pdfKey:"reports/success.pdf",createdAt:now,updatedAt:now});
  await markPdfFailed(context.env,createReportPdfQueueMessage({reportId:id,patientId,reportType:"deep-search",language:"en"}));
  expect(await context.db.query.deepSearchReports.findFirst({where:eq(deepSearchReports.id,id)})).toMatchObject({pdfKey:"failed"});
});

import trialWorker from "@workers/trial-matcher";
import { createSingleTrialAssessmentQueueMessage } from "@workers/shared/queues";
import { createTrialMatcherOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
it("reproduces single-trial assessment terminal failure pinned by an owner table that never exists", async () => {
  const id=randomUUID(),patientId=randomUUID(),now=new Date();
  await context.db.insert(user).values({id:patientId,email:`${patientId}@example.test`,name:"Review",role:"patient",emailVerified:true,createdAt:now,updatedAt:now});
  const payload=createSingleTrialAssessmentQueueMessage({jobId:id,patientId,trialId:randomUUID(),nctId:"NCT12345678",requestedBy:patientId,contextHash:"missing-context",language:"en"});
  await context.db.insert(llmJobs).values({id,patientId,worker:"trial-matcher",jobType:"single-trial-assessment",payload:JSON.stringify(payload),status:"queued",availableAt:now,queuedAt:now,createdAt:now,updatedAt:now});
  const body=createLlmJobQueueMessage({jobId:id,worker:"trial-matcher",jobType:"single-trial-assessment",phase:"assess",attempt:0,dispatchGeneration:1});
  const ack=vi.fn(),retry=vi.fn();
  await trialWorker.queue({queue:"review",messages:[{id:randomUUID(),body,attempts:1,timestamp:now,ack,retry}]} as any,{...context.env,LLM_JOB_RUNTIME_V2_TRIAL_MATCHER:"true"} as any,{waitUntil(){},passThroughOnException(){}} as any);
  const job=await context.db.query.llmJobs.findFirst({where:eq(llmJobs.id,id)});
  expect(job?.status).toBe("processing");
  expect(JSON.parse(job!.terminalOutcome!)).toMatchObject({status:"failed"});
  expect(retry).toHaveBeenCalled();
  await expect(sweepStuckLlmJobs(context.db,{send:vi.fn()} as any,{worker:"trial-matcher",ownerTerminalizer:createTrialMatcherOwnerTerminalizer(context.db),nowMs:Date.now()+20*60_000})).rejects.toThrow("llm_job_owner_not_found");
});

import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { aiTasks, patientContextSnapshots, patientSnapshotHeads } from "~/lib/database/schema";
import { schedulePatientEducationJob } from "~/lib/services/pro-reports.server";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";
it("reproduces regeneration reset ignored by terminal-intent fence while dispatch silently skips", async () => {
  const id=randomUUID(),patientId=randomUUID(),now=new Date();
  await context.db.insert(user).values({id:patientId,email:`${patientId}@example.test`,name:"Review",role:"patient",emailVerified:true,createdAt:now,updatedAt:now});
  await context.db.insert(aiTasks).values({id,patientId,taskType:"admin_clinical_summary",status:"completed",queuedAt:now,createdAt:now,updatedAt:now});
  await context.db.insert(llmJobs).values({id,patientId,worker:"ai",jobType:"admin_clinical_summary",status:"completed",terminalOutcome:'{"status":"completed"}',availableAt:now,queuedAt:now,createdAt:now,updatedAt:now});
  // The two writes made by admin regeneration and support loader recovery.
  await context.db.update(aiTasks).set({status:"queued"}).where(eq(aiTasks.id,id));
  await context.db.update(llmJobs).set({status:"queued",traceId:null,claimedAt:null,leaseExpiresAt:null,completedAt:null,queueEnqueuedAt:null,dispatchPendingAt:now}).where(eq(llmJobs.id,id));
  const send=vi.fn();
  expect((await dispatchLlmJob(context.db,{send} as any,{jobId:id,worker:"ai"})).disposition).toBe("not_dispatchable");
  expect(send).not.toHaveBeenCalled();
  expect(await context.db.query.aiTasks.findFirst({where:eq(aiTasks.id,id)})).toMatchObject({status:"queued"});
  expect(await context.db.query.llmJobs.findFirst({where:eq(llmJobs.id,id)})).toMatchObject({status:"completed"});
});
it("reproduces patient education pinned to obsolete snapshot B when current head points back to A", async () => {
  const patientId=randomUUID(),a=randomUUID(),b=randomUUID(),old=new Date(Date.now()-60_000),now=new Date();
  await context.db.insert(user).values({id:patientId,email:`${patientId}@example.test`,name:"Review",role:"admin",isProfessional:true,emailVerified:true,createdAt:old,updatedAt:old});
  for (const [id,at] of [[a,old],[b,now]] as const) await context.db.insert(patientContextSnapshots).values({id,patientId,snapshotLevel:"full",inputHash:id,documentCount:0,summary:`snapshot ${id}`,generatedAt:at,lastAccessedAt:at,createdAt:at});
  await context.db.insert(patientSnapshotHeads).values({patientId,snapshotId:a,revision:3});
  expect((await getLatestPatientSnapshot(context.db,patientId))?.id).toBe(a);
  const jobId=await schedulePatientEducationJob(context.env,{patientId,userId:patientId,userRole:"admin",language:"en"});
  const job=await context.db.query.llmJobs.findFirst({where:eq(llmJobs.id,jobId)});
  expect(JSON.parse(job!.payload!)).toMatchObject({snapshotId:b,snapshotHash:b});
});

import { guidelineJobs } from "~/lib/database/schema";
import { markGuidelineJobFailure } from "@workers/guideline/persistence";
import { terminalizeLlmJob } from "@workers/shared/llm-jobs/runtime";
import { createGuidelineOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
it("reproduces legacy owner corruption before stale canonical failure is rejected", async () => {
  const id=randomUUID(),patientId=randomUUID(),now=new Date();
  await context.db.insert(user).values({id:patientId,email:`${patientId}@example.test`,name:"Review",role:"patient",emailVerified:true,createdAt:now,updatedAt:now});
  await context.db.insert(guidelineJobs).values({id,patientId,type:"recommendation",status:"processing",attempts:2,queuedAt:now,createdAt:now,updatedAt:now});
  await context.db.insert(llmJobs).values({id,patientId,worker:"guideline",jobType:"recommendation",status:"processing",attempt:2,traceId:"new-owner",availableAt:now,queuedAt:now,createdAt:now,updatedAt:now});
  const oldJob={...(await context.db.query.guidelineJobs.findFirst({where:eq(guidelineJobs.id,id)}))!,attempts:1};
  // Same ordering as guideline/index.ts:375-414.
  await markGuidelineJobFailure({env:context.env} as any,oldJob,new Error("old attempt failed"),{retry:false},"recommendation");
  expect(await terminalizeLlmJob(context.db,{jobId:id,attempt:1,traceId:"old-owner",owner:createGuidelineOwnerTerminalizer(context.db),outcome:{status:"failed",code:"old attempt failed"}})).toBe(false);
  expect(await context.db.query.llmJobs.findFirst({where:eq(llmJobs.id,id)})).toMatchObject({status:"processing",attempt:2});
  expect(await context.db.query.guidelineJobs.findFirst({where:eq(guidelineJobs.id,id)})).toMatchObject({status:"failed"});
});
