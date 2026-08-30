import { parseWithZod } from "@conform-to/zod/v3";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { isLlmJobRuntimeV2AiEnabled } from "@workers/shared/llm-jobs/flags";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import { createAiQueueMessage, enqueueAiMessage } from "@workers/shared/queues";
import { and, eq, sql } from "drizzle-orm";
import {
  CalendarIcon,
  GlobeIcon,
  MailIcon,
  RefreshCwIcon,
  StethoscopeIcon,
  Trash2Icon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { type ComponentType, useEffect, useRef } from "react";
import { data, href, Link, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { AddSupportDialog } from "~/components/admin/patients/add-support-dialog";
import { EditPatientDialog } from "~/components/admin/patients/edit-patient-dialog";
import { EditSupportDialog } from "~/components/admin/patients/edit-support-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Badge } from "~/components/ui/badge";
import { Button, buttonVariants } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { Skeleton } from "~/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useIsMobile } from "~/hooks/use-mobile";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { db } from "~/lib/database/db.server";
import { retryDbOperation } from "~/lib/database/retry.server";
import {
  aiTasks,
  llmJobs,
  patientContextSnapshots,
} from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import {
  type AdminPatientDetail,
  type AdminSupportConnection,
  addSupportConnection,
  deleteAdminPatient,
  getAdminPatient,
  getAdminPatientErrorStatus,
  isAdminPatientErrorCode,
  removeSupportConnection,
  updateAdminPatient,
  updateSupportConnection,
} from "~/lib/services/admin-patients.server";
import {
  CLINICAL_SUMMARY_TASK_TYPE as ADMIN_CLINICAL_SUMMARY_TASK_TYPE,
  CLINICAL_SUMMARY_PROMPT_VERSION,
  extractClinicalSummaryFromSnapshotMetadata as extractClinicalSummary,
  removeClinicalSummaryFromMetadata,
} from "~/lib/services/clinical-summary.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { createAdminPatientSchemas } from "~/lib/validations/admin-patients";
import { ensureFreshSession, requireUser } from "~/middlewares/auth-guard";
import type { AdminPatientActionResponse } from "~/types/admin-patients";
import type { Route } from "./+types/patients.\$patientId";

const CLINICAL_SUMMARY_POLL_INTERVAL_MS = 2_000;

type ClinicalSummaryStatus = "queued" | "processing" | "completed" | "failed";

type ClinicalSummaryRegenerateResponse =
  | { status: "success"; taskId: string }
  | { status: "error"; message: string };

export const meta: Route.MetaFunction = ({ data, matches }) => {
  const patient = data?.patient;
  const dictionary = getMetaDictionary(matches);
  const patientsLabel = dictionary.admin.nav.patients;
  if (!patient) {
    return [{ title: patientsLabel }];
  }
  return [{ title: `${patient.name} · ${patientsLabel}` }];
};

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    data?: { patient?: AdminPatientDetail },
  ) => [
    { label: t("admin.nav.patients"), to: href("/admin/patients") },
    {
      label: data?.patient?.name ?? t("admin.patients.table.columns.patient"),
    },
  ],
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") {
    throw data({ error: "forbidden" }, { status: 403 });
  }

  const patientId = params.patientId;
  if (!patientId) {
    throw data({ error: "missing-patient-id" }, { status: 400 });
  }

  const patient = await getAdminPatient(patientId);
  if (!patient) {
    throw data({ error: "patient-not-found" }, { status: 404 });
  }

  const env = getRuntimeEnv();
  const queue = env.AI_QUEUE;
  const runtimeV2Enabled = isLlmJobRuntimeV2AiEnabled(
    env as { LLM_JOB_RUNTIME_V2_AI?: string },
  );
  const { language } = await resolveRequestLanguage(request);

  const snapshot = await ensureLatestSnapshot(db, patientId);
  const clinicalSummary =
    snapshot?.inputHash && snapshot?.metadata
      ? extractClinicalSummary({
          snapshotMetadata: snapshot.metadata,
          snapshotHash: snapshot.inputHash,
          promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
        })
      : null;

  let clinicalSummaryTask: {
    taskId: string;
    status: ClinicalSummaryStatus;
    dispatchPending?: boolean;
  } | null = null;

  if (snapshot?.id && snapshot.summary && !clinicalSummary && queue) {
    const idempotencyKey = [
      ADMIN_CLINICAL_SUMMARY_TASK_TYPE,
      patientId,
      snapshot.inputHash,
      `v${CLINICAL_SUMMARY_PROMPT_VERSION}`,
    ].join(":");

    // Use retry logic for transient D1 errors
    const [existing] = await retryDbOperation(
      () =>
        db
          .select({
            id: aiTasks.id,
            status: aiTasks.status,
          })
          .from(aiTasks)
          .where(
            and(
              eq(aiTasks.patientId, patientId),
              eq(aiTasks.taskType, ADMIN_CLINICAL_SUMMARY_TASK_TYPE),
              eq(aiTasks.idempotencyKey, idempotencyKey),
            ),
          )
          .limit(1),
      { maxAttempts: 3, delayMs: 100 },
    );

    const canonicalPayload = {
      documentIds: [] as string[],
      payload: {
        snapshotId: snapshot.id,
        snapshotHash: snapshot.inputHash,
        promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
      },
      language,
    };

    const enqueueTask = async (taskId: string, traceId: string) => {
      if (runtimeV2Enabled) {
        const result = await dispatchLlmJob(db, queue, {
          jobId: taskId,
          worker: "ai",
        });
        return result.disposition === "pending_recovery";
      }

      const message = createAiQueueMessage({
        taskId,
        patientId,
        taskType: ADMIN_CLINICAL_SUMMARY_TASK_TYPE,
        priority: "interactive",
        traceId,
        documentIds: [],
        language,
        payload: canonicalPayload.payload,
      });
      await enqueueAiMessage(queue, message);
      return false;
    };

    if (existing) {
      if (isActiveOrPendingLlmJobStatus(existing.status)) {
        const [canonicalDispatch] = runtimeV2Enabled
          ? await db
              .select({ queueEnqueuedAt: llmJobs.queueEnqueuedAt })
              .from(llmJobs)
              .where(and(eq(llmJobs.id, existing.id), eq(llmJobs.worker, "ai")))
              .limit(1)
          : [];
        clinicalSummaryTask = {
          taskId: existing.id,
          status: existing.status as ClinicalSummaryStatus,
          dispatchPending: Boolean(
            runtimeV2Enabled &&
              canonicalDispatch &&
              !canonicalDispatch.queueEnqueuedAt,
          ),
        };
      } else {
        const now = new Date();
        const traceId = crypto.randomUUID();
        await db
          .update(aiTasks)
          .set({
            status: "queued",
            lastError: null,
            attempts: 0,
            traceId,
            queuedAt: now,
            startedAt: null,
            completedAt: null,
            updatedAt: now,
          })
          .where(eq(aiTasks.id, existing.id));

        if (runtimeV2Enabled) {
          const [existingCanonicalJob] = await db
            .select({ id: llmJobs.id })
            .from(llmJobs)
            .where(and(eq(llmJobs.id, existing.id), eq(llmJobs.worker, "ai")))
            .limit(1);

          if (existingCanonicalJob) {
            await db
              .update(llmJobs)
              .set({
                status: "queued",
                payload: JSON.stringify(canonicalPayload),
                traceId: null,
                claimedAt: null,
                leaseExpiresAt: null,
                completedAt: null,
                lastError: null,
                dispatchGeneration: sql`${llmJobs.dispatchGeneration} + 1`,
                dispatchAttempts: 0,
                dispatchPendingAt: now,
                queueEnqueuedAt: null,
                lastDispatchError: null,
                availableAt: now,
                queuedAt: now,
                updatedAt: now,
              })
              .where(and(eq(llmJobs.id, existing.id), eq(llmJobs.worker, "ai")))
              .run();
          } else {
            await createLlmJob(db, {
              id: existing.id,
              worker: "ai",
              jobType: ADMIN_CLINICAL_SUMMARY_TASK_TYPE,
              patientId,
              requestedBy: patientId,
              phase: "default",
              priority: "interactive",
              idempotencyKey,
              payload: canonicalPayload,
              availableAt: now,
              queuedAt: now,
              legacyTable: "ai_tasks",
              legacyJobId: existing.id,
            });
          }
        }

        try {
          const dispatchPending = await enqueueTask(existing.id, traceId);
          clinicalSummaryTask = {
            taskId: existing.id,
            status: "queued",
            dispatchPending,
          };
        } catch (error) {
          const failure =
            error instanceof Error ? error : new Error(String(error));
          await db
            .update(aiTasks)
            .set({
              status: "failed",
              lastError: failure.message,
              updatedAt: new Date(),
            })
            .where(eq(aiTasks.id, existing.id));
          clinicalSummaryTask = { taskId: existing.id, status: "failed" };
        }
      }
    } else {
      const now = new Date();
      const taskId = crypto.randomUUID();
      const traceId = crypto.randomUUID();
      await db
        .insert(aiTasks)
        .values({
          id: taskId,
          patientId,
          taskType: ADMIN_CLINICAL_SUMMARY_TASK_TYPE,
          status: "queued",
          priority: "interactive",
          attempts: 0,
          lastError: null,
          idempotencyKey,
          payload: JSON.stringify({
            snapshotId: snapshot.id,
            snapshotHash: snapshot.inputHash,
            promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
          }),
          traceId,
          queuedAt: now,
          startedAt: null,
          completedAt: null,
          updatedAt: now,
        })
        .onConflictDoNothing();

      // Use retry logic for transient D1 errors
      const [created] = await retryDbOperation(
        () =>
          db
            .select({ id: aiTasks.id, status: aiTasks.status })
            .from(aiTasks)
            .where(
              and(
                eq(aiTasks.patientId, patientId),
                eq(aiTasks.taskType, ADMIN_CLINICAL_SUMMARY_TASK_TYPE),
                eq(aiTasks.idempotencyKey, idempotencyKey),
              ),
            )
            .limit(1),
        { maxAttempts: 3, delayMs: 100 },
      );

      if (created) {
        clinicalSummaryTask = {
          taskId: created.id,
          status: created.status as ClinicalSummaryStatus,
        };
        if (created.id === taskId) {
          if (runtimeV2Enabled) {
            await createLlmJob(db, {
              id: taskId,
              worker: "ai",
              jobType: ADMIN_CLINICAL_SUMMARY_TASK_TYPE,
              patientId,
              requestedBy: patientId,
              phase: "default",
              priority: "interactive",
              idempotencyKey,
              payload: canonicalPayload,
              availableAt: now,
              queuedAt: now,
              legacyTable: "ai_tasks",
              legacyJobId: taskId,
            });
          }

          try {
            const dispatchPending = await enqueueTask(taskId, traceId);
            clinicalSummaryTask = {
              taskId,
              status: "queued",
              dispatchPending,
            };
          } catch (error) {
            const failure =
              error instanceof Error ? error : new Error(String(error));
            await db
              .update(aiTasks)
              .set({
                status: "failed",
                lastError: failure.message,
                updatedAt: new Date(),
              })
              .where(eq(aiTasks.id, taskId));
            clinicalSummaryTask = { taskId, status: "failed" };
          }
        }
      }
    }
  }

  return data({
    patient,
    clinicalSummary: clinicalSummary?.text ?? null,
    clinicalSummaryTask,
  });
}

export async function action({ request, context }: Route.ActionArgs) {
  const { user } = await ensureFreshSession(request);
  if (user.role !== "admin") {
    throw data({ error: "forbidden" }, { status: 403 });
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const commonMessages = uiCopy.common.messages;
  const clinicalSummaryT = uiCopy.supportWorkspace.summary.clinicalSummary;
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "admin:patient:clinical-summary:regenerate") {
    const patientIdValue = formData.get("patientId");
    if (
      typeof patientIdValue !== "string" ||
      patientIdValue.trim().length === 0
    ) {
      return data<ClinicalSummaryRegenerateResponse>(
        { status: "error", message: commonMessages.patientIdRequired },
        { status: 400 },
      );
    }
    const patientId = patientIdValue;

    const env = getRuntimeEnv();
    const queue = env.AI_QUEUE;
    const runtimeV2Enabled = isLlmJobRuntimeV2AiEnabled(
      env as { LLM_JOB_RUNTIME_V2_AI?: string },
    );
    if (!queue) {
      return data<ClinicalSummaryRegenerateResponse>(
        { status: "error", message: commonMessages.internalServerError },
        { status: 500 },
      );
    }

    const snapshot = await ensureLatestSnapshot(db, patientId);
    if (!snapshot?.id || !snapshot.inputHash || !snapshot.summary) {
      return data<ClinicalSummaryRegenerateResponse>(
        { status: "error", message: clinicalSummaryT.noSnapshot },
        { status: 400 },
      );
    }

    const priorMetadata = snapshot.metadata ?? null;
    const nextMetadata = removeClinicalSummaryFromMetadata(priorMetadata);
    const shouldRestore = nextMetadata !== priorMetadata;

    const restoreMetadata = async () => {
      if (!shouldRestore) return;
      await db
        .update(patientContextSnapshots)
        .set({ metadata: priorMetadata })
        .where(eq(patientContextSnapshots.id, snapshot.id));
    };

    if (shouldRestore) {
      await db
        .update(patientContextSnapshots)
        .set({ metadata: nextMetadata })
        .where(eq(patientContextSnapshots.id, snapshot.id));
    }

    try {
      const idempotencyKey = [
        ADMIN_CLINICAL_SUMMARY_TASK_TYPE,
        patientId,
        snapshot.inputHash,
        `v${CLINICAL_SUMMARY_PROMPT_VERSION}`,
      ].join(":");

      const [existing] = await db
        .select({
          id: aiTasks.id,
          status: aiTasks.status,
        })
        .from(aiTasks)
        .where(
          and(
            eq(aiTasks.patientId, patientId),
            eq(aiTasks.taskType, ADMIN_CLINICAL_SUMMARY_TASK_TYPE),
            eq(aiTasks.idempotencyKey, idempotencyKey),
          ),
        )
        .limit(1);

      const canonicalPayload = {
        documentIds: [] as string[],
        payload: {
          snapshotId: snapshot.id,
          snapshotHash: snapshot.inputHash,
          promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
        },
        language,
      };

      const enqueueTask = async (taskId: string, traceId: string) => {
        if (runtimeV2Enabled) {
          await dispatchLlmJob(db, queue, { jobId: taskId, worker: "ai" });
          return;
        }
        const message = createAiQueueMessage({
          taskId,
          patientId,
          taskType: ADMIN_CLINICAL_SUMMARY_TASK_TYPE,
          priority: "interactive",
          traceId,
          documentIds: [],
          language,
          payload: {
            snapshotId: snapshot.id,
            snapshotHash: snapshot.inputHash,
            promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
          },
        });
        await enqueueAiMessage(queue, message);
      };

      if (existing) {
        if (isActiveOrPendingLlmJobStatus(existing.status)) {
          return data<ClinicalSummaryRegenerateResponse>({
            status: "success",
            taskId: existing.id,
          });
        }

        const now = new Date();
        const traceId = crypto.randomUUID();
        await db
          .update(aiTasks)
          .set({
            status: "queued",
            lastError: null,
            attempts: 0,
            traceId,
            queuedAt: now,
            startedAt: null,
            completedAt: null,
            updatedAt: now,
          })
          .where(eq(aiTasks.id, existing.id));

        if (runtimeV2Enabled) {
          const [canonical] = await db
            .select({ id: llmJobs.id })
            .from(llmJobs)
            .where(and(eq(llmJobs.id, existing.id), eq(llmJobs.worker, "ai")))
            .limit(1);
          if (canonical) {
            await db
              .update(llmJobs)
              .set({
                status: "queued",
                payload: JSON.stringify(canonicalPayload),
                traceId: null,
                claimedAt: null,
                leaseExpiresAt: null,
                completedAt: null,
                lastError: null,
                dispatchGeneration: sql`${llmJobs.dispatchGeneration} + 1`,
                dispatchAttempts: 0,
                dispatchPendingAt: now,
                queueEnqueuedAt: null,
                lastDispatchError: null,
                availableAt: now,
                queuedAt: now,
                updatedAt: now,
              })
              .where(eq(llmJobs.id, existing.id));
          } else {
            await createLlmJob(db, {
              id: existing.id,
              worker: "ai",
              jobType: ADMIN_CLINICAL_SUMMARY_TASK_TYPE,
              patientId,
              requestedBy: patientId,
              idempotencyKey,
              payload: canonicalPayload,
              availableAt: now,
              queuedAt: now,
              legacyTable: "ai_tasks",
              legacyJobId: existing.id,
            });
          }
        }

        try {
          await enqueueTask(existing.id, traceId);
          return data<ClinicalSummaryRegenerateResponse>({
            status: "success",
            taskId: existing.id,
          });
        } catch (error) {
          const failure =
            error instanceof Error ? error : new Error(String(error));
          await db
            .update(aiTasks)
            .set({
              status: "failed",
              lastError: failure.message,
              updatedAt: new Date(),
            })
            .where(eq(aiTasks.id, existing.id));

          await restoreMetadata();
          return data<ClinicalSummaryRegenerateResponse>(
            {
              status: "error",
              message: clinicalSummaryT.queueFailed,
            },
            { status: 500 },
          );
        }
      }

      const now = new Date();
      const taskId = crypto.randomUUID();
      const traceId = crypto.randomUUID();
      await db
        .insert(aiTasks)
        .values({
          id: taskId,
          patientId,
          taskType: ADMIN_CLINICAL_SUMMARY_TASK_TYPE,
          status: "queued",
          priority: "interactive",
          attempts: 0,
          lastError: null,
          idempotencyKey,
          payload: JSON.stringify({
            snapshotId: snapshot.id,
            snapshotHash: snapshot.inputHash,
            promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
          }),
          traceId,
          queuedAt: now,
          startedAt: null,
          completedAt: null,
          updatedAt: now,
        })
        .onConflictDoNothing();

      // Use retry logic for transient D1 errors
      const [created] = await retryDbOperation(
        () =>
          db
            .select({ id: aiTasks.id, status: aiTasks.status })
            .from(aiTasks)
            .where(
              and(
                eq(aiTasks.patientId, patientId),
                eq(aiTasks.taskType, ADMIN_CLINICAL_SUMMARY_TASK_TYPE),
                eq(aiTasks.idempotencyKey, idempotencyKey),
              ),
            )
            .limit(1),
        { maxAttempts: 3, delayMs: 100 },
      );

      if (!created) {
        await restoreMetadata();
        return data<ClinicalSummaryRegenerateResponse>(
          {
            status: "error",
            message: clinicalSummaryT.queueFailed,
          },
          { status: 500 },
        );
      }

      if (created.id === taskId) {
        try {
          if (runtimeV2Enabled) {
            await createLlmJob(db, {
              id: taskId,
              worker: "ai",
              jobType: ADMIN_CLINICAL_SUMMARY_TASK_TYPE,
              patientId,
              requestedBy: patientId,
              idempotencyKey,
              payload: canonicalPayload,
              availableAt: now,
              queuedAt: now,
              legacyTable: "ai_tasks",
              legacyJobId: taskId,
            });
          }
          await enqueueTask(taskId, traceId);
        } catch (error) {
          const failure =
            error instanceof Error ? error : new Error(String(error));
          await db
            .update(aiTasks)
            .set({
              status: "failed",
              lastError: failure.message,
              updatedAt: new Date(),
            })
            .where(eq(aiTasks.id, taskId));

          await restoreMetadata();
          return data<ClinicalSummaryRegenerateResponse>(
            {
              status: "error",
              message: clinicalSummaryT.queueFailed,
            },
            { status: 500 },
          );
        }
      }

      return data<ClinicalSummaryRegenerateResponse>({
        status: "success",
        taskId: created.id,
      });
    } catch (error) {
      await restoreMetadata();
      console.error("Admin clinical summary regenerate error", error);
      return data<ClinicalSummaryRegenerateResponse>(
        { status: "error", message: clinicalSummaryT.regenerateFailed },
        { status: 500 },
      );
    }
  }

  const adminPatientMutationSchema =
    createAdminPatientSchemas(uiCopy).adminPatientMutationSchema;

  const submission = parseWithZod(formData, {
    schema: adminPatientMutationSchema,
  });

  if (submission.status !== "success") {
    return data<AdminPatientActionResponse>(
      {
        status: "error",
        submission: submission.reply(),
      },
      { status: 400 },
    );
  }

  const payload = submission.value;

  try {
    switch (payload.intent) {
      case "admin:patient:update": {
        await updateAdminPatient(payload);
        return data<AdminPatientActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      case "admin:patient.support:add": {
        await addSupportConnection({ ...payload, actorId: user.id });
        return data<AdminPatientActionResponse>({
          status: "success",
          submission: submission.reply({ resetForm: true }),
        });
      }
      case "admin:patient.support:update": {
        await updateSupportConnection(payload);
        return data<AdminPatientActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      case "admin:patient.support:remove": {
        await removeSupportConnection(payload);
        return data<AdminPatientActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      case "admin:patient:delete": {
        await deleteAdminPatient(payload.patientId, context.cloudflare.env);
        return data<AdminPatientActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      default:
        return data<AdminPatientActionResponse>(
          {
            status: "error",
            submission: submission.reply(),
          },
          { status: 400 },
        );
    }
  } catch (error) {
    if (error instanceof Error && isAdminPatientErrorCode(error.message)) {
      const code = error.message;
      return data<AdminPatientActionResponse>(
        {
          status: "error",
          message: uiCopy.admin.patients.apiErrors[code],
          submission: submission.reply(),
        },
        { status: getAdminPatientErrorStatus(code) },
      );
    }

    console.error("Admin patient detail action error", error);
    return data<AdminPatientActionResponse>(
      {
        status: "error",
        submission: submission.reply(),
      },
      { status: 500 },
    );
  }
}

export default function AdminPatientDetailRoute({
  loaderData,
}: Route.ComponentProps) {
  const t = useTranslations();
  const patientsT = t.admin.patients;
  const clinicalSummaryT = t.supportWorkspace.summary.clinicalSummary;
  const { patient, clinicalSummary, clinicalSummaryTask } = loaderData;
  const isMobile = useIsMobile();
  const revalidator = useRevalidator();
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const deleteFetcher = useFetcher<AdminPatientActionResponse>({
    key: `patient-delete-${patient.id}`,
  });
  const clinicalSummaryFetcher = useFetcher<ClinicalSummaryRegenerateResponse>({
    key: `clinical-summary-regenerate-${patient.id}`,
  });

  const joinedRelative =
    formatRelativeTime(patient.createdAt) || patientsT.table.notAvailable;
  const updatedRelative =
    formatRelativeTime(patient.updatedAt) || patientsT.table.notAvailable;

  const lastDeleteDataRef = useRef(deleteFetcher.data);
  const lastSummaryDataRef = useRef(clinicalSummaryFetcher.data);

  useEffect(() => {
    if (deleteFetcher.state !== "idle" || !deleteFetcher.data) {
      return;
    }
    if (deleteFetcher.data === lastDeleteDataRef.current) {
      return;
    }
    lastDeleteDataRef.current = deleteFetcher.data;

    if (deleteFetcher.data.status === "success") {
      toast.success(deleteFetcher.data.message ?? patientsT.toasts.deleted);
      window.location.assign("/admin/patients");
    } else if (deleteFetcher.data.status === "error") {
      toast.error(deleteFetcher.data.message ?? patientsT.toasts.deleteFailed);
    }
  }, [
    deleteFetcher.state,
    deleteFetcher.data,
    patientsT.toasts.deleted,
    patientsT.toasts.deleteFailed,
  ]);

  useEffect(() => {
    if (
      clinicalSummaryFetcher.state !== "idle" ||
      !clinicalSummaryFetcher.data
    ) {
      return;
    }
    if (clinicalSummaryFetcher.data === lastSummaryDataRef.current) {
      return;
    }
    lastSummaryDataRef.current = clinicalSummaryFetcher.data;

    if (clinicalSummaryFetcher.data.status === "success") {
      toast.success(clinicalSummaryT.regeneratingToast);
      revalidator.revalidate();
    } else {
      toast.error(clinicalSummaryFetcher.data.message);
    }
  }, [
    clinicalSummaryFetcher.state,
    clinicalSummaryFetcher.data,
    revalidator,
    clinicalSummaryT.regeneratingToast,
  ]);

  useEffect(() => {
    if (clinicalSummary || !clinicalSummaryTask) {
      return;
    }
    if (
      clinicalSummaryTask.status !== "queued" &&
      clinicalSummaryTask.status !== "processing"
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      revalidator.revalidate();
    }, CLINICAL_SUMMARY_POLL_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [clinicalSummary, clinicalSummaryTask, revalidator]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <Card className="border-border/60 shadow-sm lg:w-1/3">
          <CardHeader>
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                <UserIcon className="h-10 w-10 text-primary" />
              </div>
              <div>
                <CardTitle className="text-2xl">{patient.name}</CardTitle>
                <CardDescription className="flex items-center justify-center gap-1">
                  <MailIcon className="h-3 w-3" />
                  {patient.email}
                </CardDescription>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Badge variant="outline" className="h-6 px-2 text-[11px]">
                  {formatTranslation(patientsT.detail.joinedTemplate, {
                    relative: joinedRelative,
                  })}
                </Badge>
                <EditPatientDialog
                  patient={patient}
                  onSuccess={() => revalidator.revalidate()}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 border-t pt-4">
            <ProfileField
              label={patientsT.create.preferredName}
              value={patient.profile.preferredName}
              icon={UserIcon}
            />
            <ProfileField
              label={patientsT.create.preferredLanguage}
              value={patient.profile.preferredLanguage}
              icon={GlobeIcon}
            />
            <ProfileField
              label={patientsT.create.dateOfBirth}
              value={patient.profile.dateOfBirth}
              icon={CalendarIcon}
              formatter={(value) =>
                value ? new Date(value).toLocaleDateString() : null
              }
            />
            <div className="pt-4">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 w-full px-4 text-destructive hover:text-destructive md:min-h-9 md:px-3"
                  >
                    <Trash2Icon className="mr-2 h-4 w-4" />
                    {patientsT.detail.deleteRecord}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {patientsT.table.deleteDialog.title}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {patientsT.table.deleteDialog.description}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>
                      {patientsT.table.deleteDialog.cancel}
                    </AlertDialogCancel>
                    <AlertDialogAction
                      className={buttonVariants({ variant: "destructive" })}
                      onClick={() => {
                        const formData = new FormData();
                        formData.append("intent", "admin:patient:delete");
                        formData.append("patientId", patient.id);
                        deleteFetcher.submit(formData, { method: "post" });
                      }}
                    >
                      {patientsT.table.deleteDialog.confirm}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
          <CardFooter className="justify-center border-t pt-4">
            <div className="text-muted-foreground text-xs italic">
              {formatTranslation(patientsT.detail.lastUpdatedTemplate, {
                relative: updatedRelative,
              })}
            </div>
          </CardFooter>
        </Card>

        <div className="flex-1 space-y-6">
          <Card className="border-border/60 shadow-sm">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="flex items-center gap-2">
                <StethoscopeIcon className="h-5 w-5 text-muted-foreground" />
                {clinicalSummaryT.title}
              </CardTitle>
              <clinicalSummaryFetcher.Form method="post">
                <input
                  type="hidden"
                  name="intent"
                  value="admin:patient:clinical-summary:regenerate"
                />
                <input type="hidden" name="patientId" value={patient.id} />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  className="min-h-11 px-4 md:min-h-9 md:px-3"
                  disabled={
                    clinicalSummaryFetcher.state !== "idle" ||
                    isActiveOrPendingLlmJobStatus(clinicalSummaryTask?.status)
                  }
                >
                  <RefreshCwIcon className="mr-2 h-4 w-4" />
                  {clinicalSummaryT.regenerate}
                </Button>
              </clinicalSummaryFetcher.Form>
            </CardHeader>
            <CardContent>
              {clinicalSummary ? (
                <Markdown className="prose prose-sm dark:prose-invert max-w-none">
                  {clinicalSummary}
                </Markdown>
              ) : clinicalSummaryTask?.status === "failed" ? (
                <p className="text-muted-foreground text-sm">
                  {clinicalSummaryT.failed}
                </p>
              ) : clinicalSummaryTask ? (
                <div className="space-y-3">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <p className="text-muted-foreground text-xs">
                    {clinicalSummaryTask.dispatchPending
                      ? clinicalSummaryT.delayed
                      : clinicalSummaryT.generating}
                  </p>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">
                  {clinicalSummaryT.noSnapshot}
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-sm">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2">
                  <UsersIcon className="h-5 w-5 text-muted-foreground" />
                  {patientsT.table.columns.supportTeam}
                </CardTitle>
                <CardDescription>
                  {patientsT.detail.supportTeamDescription}
                </CardDescription>
              </div>
              <AddSupportDialog
                patientId={patient.id}
                onSuccess={() => revalidator.revalidate()}
                triggerClassName="w-full sm:w-auto"
              />
            </CardHeader>
            <CardContent>
              <div className="mb-4 flex flex-wrap gap-2">
                <Badge variant="secondary" className="h-6 px-2 text-[11px]">
                  {formatTranslation(
                    patientsT.table.supportTeam.activeTemplate,
                    {
                      count: patient.supportTeam.active,
                    },
                  )}
                </Badge>
                <Badge variant="outline" className="h-6 px-2 text-[11px]">
                  {formatTranslation(
                    patientsT.table.supportTeam.pendingTemplate,
                    {
                      count: patient.supportTeam.pending,
                    },
                  )}
                </Badge>
              </div>
              {patient.supportTeamConnections.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <UsersIcon className="h-10 w-10 text-muted-foreground/20" />
                  <p className="mt-2 text-muted-foreground text-sm">
                    {patientsT.detail.supportTeamEmpty}
                  </p>
                </div>
              ) : isMobile ? (
                <SupportConnectionsTable
                  patientId={patient.id}
                  connections={patient.supportTeamConnections}
                  onChange={() => revalidator.revalidate()}
                  isMobile
                />
              ) : (
                <div className="overflow-hidden rounded-xl border border-border/60">
                  <div className="overflow-x-auto">
                    <SupportConnectionsTable
                      patientId={patient.id}
                      connections={patient.supportTeamConnections}
                      onChange={() => revalidator.revalidate()}
                      isMobile={false}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ProfileField({
  label,
  value,
  icon: Icon,
  formatter,
}: {
  label: string;
  value: string | null;
  icon?: ComponentType<{ className?: string }>;
  formatter?: (value: string | null) => string | null;
}) {
  const notAvailableLabel = useTranslations().admin.patients.table.notAvailable;
  const display = formatter ? formatter(value) : value;

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        <p className="font-bold text-[10px] uppercase tracking-wider">
          {label}
        </p>
      </div>
      <p className="pl-5.5 font-medium text-sm">
        {display && display.length > 0 ? display : notAvailableLabel}
      </p>
    </div>
  );
}

function SupportConnectionsTable({
  patientId,
  connections,
  onChange,
  isMobile,
}: {
  patientId: string;
  connections: AdminSupportConnection[];
  onChange: () => void;
  isMobile: boolean;
}) {
  const translations = useTranslations();
  const t = translations.admin.patients;
  const commonT = translations.common;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const removeFetcher = useFetcher<AdminPatientActionResponse>();
  const lastDataRef = useRef(removeFetcher.data);

  useEffect(() => {
    if (removeFetcher.state !== "idle" || !removeFetcher.data) {
      return;
    }
    if (removeFetcher.data === lastDataRef.current) {
      return;
    }
    lastDataRef.current = removeFetcher.data;

    if (removeFetcher.data.status === "success") {
      toast.success(removeFetcher.data.message ?? t.support.toasts.removed);
      onChange();
    } else if (removeFetcher.data.status === "error") {
      toast.error(removeFetcher.data.message ?? t.support.toasts.removeFailed);
    }
  }, [
    removeFetcher.state,
    removeFetcher.data,
    onChange,
    t.support.toasts.removed,
    t.support.toasts.removeFailed,
  ]);

  if (isMobile) {
    return (
      <div className="space-y-3">
        {connections.map((connection) => {
          const supportMemberName =
            connection.caregiverName ?? t.support.table.fallbackSupportMember;
          const invitedAtLabel =
            formatRelativeTime(connection.invitedAt) || t.table.notAvailable;
          const relationshipLabel =
            connection.relationship ?? t.table.notAvailable;
          const accessLabel =
            connection.accessLevel === "edit"
              ? t.support.add.accessLevels.edit
              : t.support.add.accessLevels.view;
          const statusLabel =
            connection.status === "accepted"
              ? t.support.add.statuses.accepted
              : connection.status === "pending"
                ? t.support.add.statuses.pending
                : t.support.add.statuses.revoked;
          const statusVariant =
            connection.status === "accepted"
              ? "secondary"
              : connection.status === "pending"
                ? "outline"
                : "destructive";

          return (
            <Card
              key={connection.id}
              className="border-border/60 bg-muted/20 shadow-sm"
            >
              <CardContent className="space-y-3 p-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-sm">
                    {supportMemberName}
                  </p>
                  <p className="truncate text-muted-foreground text-xs">
                    {connection.caregiverEmail}
                  </p>
                </div>

                <dl className="grid gap-1.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">
                      {t.support.table.headers.relationship}
                    </dt>
                    <dd className="text-right font-medium">
                      {relationshipLabel}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">
                      {t.support.table.headers.invited}
                    </dt>
                    <dd className="text-right font-medium">{invitedAtLabel}</dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-2">
                  <Badge
                    variant="secondary"
                    className="h-6 px-2 text-[11px] capitalize"
                  >
                    {accessLabel}
                  </Badge>
                  <Badge
                    variant={statusVariant}
                    className="h-6 px-2 text-[11px] capitalize"
                  >
                    {statusLabel}
                  </Badge>
                </div>

                <div className="grid gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 w-full px-4 md:min-h-9 md:px-3"
                    asChild
                  >
                    <Link
                      to={`/admin/caregivers/${connection.caregiverId}`}
                      prefetch="intent"
                    >
                      <UserIcon className="h-4 w-4" />
                      {commonT.actions.view}
                    </Link>
                  </Button>
                  <EditSupportDialog
                    patientId={patientId}
                    connection={connection}
                    onSuccess={onChange}
                    triggerClassName="w-full justify-start"
                  />
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-h-11 w-full px-4 text-destructive hover:text-destructive md:min-h-9 md:px-3"
                      >
                        <Trash2Icon className="h-4 w-4" />
                        {commonT.actions.remove}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          {t.support.removeDialog.title}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          {t.support.removeDialog.description}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>
                          {commonT.actions.cancel}
                        </AlertDialogCancel>
                        <AlertDialogAction
                          className={buttonVariants({ variant: "destructive" })}
                          onClick={() => {
                            const formData = new FormData();
                            formData.append(
                              "intent",
                              "admin:patient.support:remove",
                            );
                            formData.append("patientId", patientId);
                            formData.append("relationshipId", connection.id);
                            removeFetcher.submit(formData, { method: "post" });
                          }}
                        >
                          {commonT.actions.remove}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  }

  return (
    <Table className="min-w-[760px]">
      <TableHeader>
        <TableRow>
          <TableHead className="h-11 bg-muted/40 md:h-9">
            {t.support.table.headers.supportMember}
          </TableHead>
          <TableHead className="h-11 bg-muted/40 md:h-9">
            {t.support.table.headers.relationship}
          </TableHead>
          <TableHead className="h-11 bg-muted/40 md:h-9">
            {t.support.table.headers.permissions}
          </TableHead>
          <TableHead className="h-11 bg-muted/40 md:h-9">
            {t.support.table.headers.status}
          </TableHead>
          <TableHead className="h-11 bg-muted/40 text-right md:h-9">
            {t.support.table.headers.actions}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {connections.map((connection) => (
          <TableRow key={connection.id} className="hover:bg-accent/40">
            <TableCell>
              <div className="flex flex-col">
                <span className="font-medium text-sm">
                  {connection.caregiverName ??
                    t.support.table.fallbackSupportMember}
                </span>
                <span className="text-muted-foreground text-xs">
                  {connection.caregiverEmail}
                </span>
                <span className="mt-1 text-[10px] text-muted-foreground">
                  {t.support.table.headers.invited}{" "}
                  {formatRelativeTime(connection.invitedAt) ||
                    t.table.notAvailable}
                </span>
              </div>
            </TableCell>
            <TableCell className="text-sm">
              {connection.relationship ?? t.table.notAvailable}
            </TableCell>
            <TableCell>
              <Badge variant="secondary" className="text-[10px] capitalize">
                {connection.accessLevel === "edit"
                  ? t.support.add.accessLevels.edit
                  : t.support.add.accessLevels.view}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge
                variant={
                  connection.status === "accepted"
                    ? "secondary"
                    : connection.status === "pending"
                      ? "outline"
                      : "destructive"
                }
                className="text-[10px] capitalize"
              >
                {connection.status === "accepted"
                  ? t.support.add.statuses.accepted
                  : connection.status === "pending"
                    ? t.support.add.statuses.pending
                    : t.support.add.statuses.revoked}
              </Badge>
            </TableCell>
            <TableCell>
              <div className="flex justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 md:h-8 md:w-8"
                  asChild
                >
                  <Link
                    to={`/admin/caregivers/${connection.caregiverId}`}
                    prefetch="intent"
                  >
                    <UserIcon className="h-4 w-4" />
                    <span className="sr-only">{commonT.actions.view}</span>
                  </Link>
                </Button>
                <EditSupportDialog
                  patientId={patientId}
                  connection={connection}
                  onSuccess={onChange}
                />
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11 text-destructive md:h-8 md:w-8"
                    >
                      <Trash2Icon className="h-4 w-4" />
                      <span className="sr-only">{commonT.actions.remove}</span>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        {t.support.removeDialog.title}
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        {t.support.removeDialog.description}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>
                        {commonT.actions.cancel}
                      </AlertDialogCancel>
                      <AlertDialogAction
                        className={buttonVariants({ variant: "destructive" })}
                        onClick={() => {
                          const formData = new FormData();
                          formData.append(
                            "intent",
                            "admin:patient.support:remove",
                          );
                          formData.append("patientId", patientId);
                          formData.append("relationshipId", connection.id);
                          removeFetcher.submit(formData, { method: "post" });
                        }}
                      >
                        {commonT.actions.remove}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
