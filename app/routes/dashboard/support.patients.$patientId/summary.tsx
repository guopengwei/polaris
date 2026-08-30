import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { isLlmJobRuntimeV2AiEnabled } from "@workers/shared/llm-jobs/flags";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import { createAiQueueMessage, enqueueAiMessage } from "@workers/shared/queues";
import { and, eq, sql } from "drizzle-orm";
import {
  ArrowRightIcon,
  BookOpenCheckIcon,
  FileTextIcon,
  ListTodoIcon,
  MessageSquareIcon,
  SparklesIcon,
  StethoscopeIcon,
} from "lucide-react";
import { useCallback, useEffect } from "react";
import type { LoaderFunctionArgs } from "react-router";
import { data, Link, useLoaderData, useRevalidator } from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { Skeleton } from "~/components/ui/skeleton";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { retryDbOperation } from "~/lib/database/retry.server";
import { aiTasks, llmJobs } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { supportPatientRoutes, withQuery } from "~/lib/routes";
import {
  normalizeSecondOpinionReport,
  type SecondOpinionFallbackCopy,
} from "~/lib/second-opinion/report";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import {
  buildClinicalSummaryIdempotencyKey,
  CLINICAL_SUMMARY_PROMPT_VERSION,
  CLINICAL_SUMMARY_TASK_TYPE,
  extractClinicalSummaryFromSnapshotMetadata,
} from "~/lib/services/clinical-summary.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import {
  getSupportPatientSummary,
  type SupportPatientSummary,
} from "~/lib/services/support-patient-summary.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";

const CLINICAL_SUMMARY_POLL_INTERVAL_MS = 2_000;

type ClinicalSummaryStatus = "queued" | "processing" | "completed" | "failed";

type LoaderData = {
  summary: SupportPatientSummary;
  clinicalSummary: {
    text: string | null;
    generatedAt: string | null;
    task: {
      taskId: string;
      status: ClinicalSummaryStatus;
      dispatchPending?: boolean;
    } | null;
    snapshotReady: boolean;
  };
};

type SummaryTranslations = ReturnType<
  typeof useTranslations
>["supportWorkspace"]["summary"];

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).supportWorkspace.messages.errors[
        "patient-id-required"
      ],
      { status: 400 },
    );
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const caregiverId = isCaregiverRole(user.role) ? user.id : null;

  const env = getRuntimeEnv();
  const queue = env.AI_QUEUE;
  const runtimeV2Enabled = isLlmJobRuntimeV2AiEnabled(
    env as { LLM_JOB_RUNTIME_V2_AI?: string },
  );
  const { language } = await resolveRequestLanguage(request);

  const [summary, snapshot] = await Promise.all([
    getSupportPatientSummary({
      patientId,
      caregiverId,
    }),
    ensureLatestSnapshot(db, patientId),
  ]);

  const clinicalSummary =
    snapshot?.inputHash && snapshot?.metadata
      ? extractClinicalSummaryFromSnapshotMetadata({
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
    const idempotencyKey = buildClinicalSummaryIdempotencyKey({
      patientId,
      snapshotHash: snapshot.inputHash,
      promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
    });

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
              eq(aiTasks.taskType, CLINICAL_SUMMARY_TASK_TYPE),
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
        taskType: CLINICAL_SUMMARY_TASK_TYPE,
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
              jobType: CLINICAL_SUMMARY_TASK_TYPE,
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
          taskType: CLINICAL_SUMMARY_TASK_TYPE,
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

      const [created] = await db
        .select({ id: aiTasks.id, status: aiTasks.status })
        .from(aiTasks)
        .where(
          and(
            eq(aiTasks.patientId, patientId),
            eq(aiTasks.taskType, CLINICAL_SUMMARY_TASK_TYPE),
            eq(aiTasks.idempotencyKey, idempotencyKey),
          ),
        )
        .limit(1);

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
              jobType: CLINICAL_SUMMARY_TASK_TYPE,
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

  // Log workspace view
  await logWorkspaceView({
    actorId: user.id,
    patientId,
    tab: "summary",
  });

  return data<LoaderData>({
    summary,
    clinicalSummary: {
      text: clinicalSummary?.text ?? null,
      generatedAt: clinicalSummary?.generatedAt ?? null,
      task: clinicalSummaryTask,
      snapshotReady: Boolean(snapshot?.id && snapshot.summary),
    },
  });
}

export default function SupportPatientSummaryRoute() {
  const { summary, clinicalSummary } = useLoaderData<typeof loader>();
  const revalidator = useRevalidator();

  useEffect(() => {
    if (clinicalSummary.text || !clinicalSummary.task) {
      return;
    }
    if (
      clinicalSummary.task.status !== "queued" &&
      clinicalSummary.task.status !== "processing"
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      revalidator.revalidate();
    }, CLINICAL_SUMMARY_POLL_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [clinicalSummary, revalidator]);

  return <SummaryTab summary={summary} clinicalSummary={clinicalSummary} />;
}

function SummaryTab({
  summary,
  clinicalSummary,
}: {
  summary: SupportPatientSummary;
  clinicalSummary: LoaderData["clinicalSummary"];
}) {
  const translations = useTranslations();
  const t = translations.supportWorkspace.summary;
  const messagesT = translations.supportWorkspace.messages;
  const pageTitle = translations.supportWorkspace.layout.tabs.summary;
  const {
    patient,
    guidelineSummary,
    secondOpinionSummary,
    recentDocuments,
    openTasks,
    unreadMessages,
    recentMessages,
  } = summary;
  const caregiverBase = supportPatientRoutes.workspace(patient.id);
  const defaultThreadId = recentMessages[0]?.threadId ?? null;
  const messagesHref = defaultThreadId
    ? withQuery(
        supportPatientRoutes.messages(patient.id),
        new URLSearchParams({ threadId: defaultThreadId }),
      )
    : supportPatientRoutes.messages(patient.id);
  const secondOpinionFallbackCopy =
    translations.dashboard.secondOpinionPage.report.fallback;
  const secondOpinionDescription = secondOpinionSummary?.report
    ? extractSecondOpinionSummary(
        secondOpinionSummary.report,
        secondOpinionFallbackCopy,
      )
    : t.insights.secondOpinion.empty;

  const common = translations.common;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const formatRelative = useCallback(
    (value: string | null | undefined) => {
      if (!value) return t.relativeFallbacks.unknown;
      const formatted = formatRelativeTime(value);
      return formatted === value ? t.relativeFallbacks.recently : formatted;
    },
    [
      formatRelativeTime,
      t.relativeFallbacks.unknown,
      t.relativeFallbacks.recently,
    ],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader as="h2" size="md" title={pageTitle} />
        <div className="flex flex-wrap justify-start gap-2 sm:justify-end">
          <Button
            asChild
            size="sm"
            variant="outline"
            className="min-h-11 shadow-sm md:min-h-8"
          >
            <Link to={`${caregiverBase}/documents`}>
              <FileTextIcon className="me-2 size-3.5" />
              {t.overview.buttons.documents}
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="min-h-11 shadow-sm md:min-h-8"
          >
            <Link to={`${caregiverBase}/tasks`}>
              <ListTodoIcon className="me-2 size-3.5" />
              {t.overview.buttons.tasks}
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="min-h-11 shadow-sm md:min-h-8"
          >
            <Link to={messagesHref}>
              <MessageSquareIcon className="me-2 size-3.5" />
              {t.overview.buttons.messages}
            </Link>
          </Button>
        </div>
      </div>

      <Card className="border-primary/20 border-s-4 bg-primary/[0.02] shadow-sm">
        <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-3">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <SparklesIcon className="size-4" />
          </div>
          <div className="space-y-1">
            <CardTitle className="font-semibold text-base">
              {t.clinicalSummary.title}
            </CardTitle>
            <p className="text-muted-foreground text-xs">
              {clinicalSummary.generatedAt
                ? t.insightCard.updatedTemplate.replace(
                    "{relative}",
                    formatRelative(clinicalSummary.generatedAt),
                  )
                : clinicalSummary.task
                  ? clinicalSummary.task.dispatchPending
                    ? t.clinicalSummary.delayed
                    : t.clinicalSummary.generating
                  : t.insightCard.noActivity}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          {clinicalSummary.text ? (
            <Markdown className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground leading-relaxed">
              {clinicalSummary.text}
            </Markdown>
          ) : clinicalSummary.task?.status === "failed" ? (
            <p className="text-muted-foreground text-sm">
              {t.clinicalSummary.failed}
            </p>
          ) : clinicalSummary.task ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <p className="text-muted-foreground text-xs">
                {clinicalSummary.task.dispatchPending
                  ? t.clinicalSummary.delayed
                  : t.clinicalSummary.generating}
              </p>
            </div>
          ) : clinicalSummary.snapshotReady ? (
            <p className="text-muted-foreground text-sm">
              {t.clinicalSummary.empty}
            </p>
          ) : (
            <p className="text-muted-foreground text-sm">
              {t.clinicalSummary.noSnapshot}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <InsightCard
          icon={BookOpenCheckIcon}
          title={t.insights.guideline.title}
          description={guidelineSummary?.summary ?? t.insights.guideline.empty}
          timestamp={guidelineSummary?.generatedAt}
          ctaLabel={t.insights.guideline.cta}
          ctaHref={`${caregiverBase}/guidelines`}
          t={t}
          formatRelative={formatRelative}
        />
        <InsightCard
          icon={StethoscopeIcon}
          title={t.insights.secondOpinion.title}
          description={secondOpinionDescription}
          timestamp={secondOpinionSummary?.generatedAt}
          ctaLabel={t.insights.secondOpinion.cta}
          ctaHref={`${caregiverBase}/second-opinion`}
          t={t}
          formatRelative={formatRelative}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col transition hover:shadow-md">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-3">
            <div className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <FileTextIcon className="size-4" />
            </div>
            <CardTitle className="font-semibold text-base">
              {t.documents.title}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-3 text-sm">
            {recentDocuments.length === 0 ? (
              <p className="text-muted-foreground">{t.documents.empty}</p>
            ) : (
              <div className="space-y-1">
                {recentDocuments.map((doc) => (
                  <Link
                    key={doc.id}
                    to={`${caregiverBase}/documents`}
                    className="-mx-2 flex flex-col rounded-md px-2 py-2 transition-colors hover:bg-muted/50"
                  >
                    <span className="font-medium text-foreground">
                      {doc.title}
                    </span>
                    <span className="flex items-center gap-2 text-muted-foreground text-xs">
                      <span>
                        {common.status[
                          doc.status as keyof typeof common.status
                        ] ?? doc.status}
                      </span>
                      <span className="text-border">•</span>
                      <span>{formatRelative(doc.uploadedAt)}</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-auto border-border/50 border-t pt-3">
              <Link
                to={`${caregiverBase}/documents`}
                className="flex items-center gap-1 text-link text-xs hover:underline"
              >
                {t.documents.viewAll}
                <ArrowRightIcon className="size-3" />
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col transition hover:shadow-md">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-3">
            <div className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <ListTodoIcon className="size-4" />
            </div>
            <CardTitle className="font-semibold text-base">
              {t.tasks.title}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-3 text-sm">
            {openTasks.length === 0 ? (
              <p className="text-muted-foreground">{t.tasks.empty}</p>
            ) : (
              <div className="space-y-1">
                {openTasks.map((task) => (
                  <Link
                    key={task.id}
                    to={`${caregiverBase}/tasks`}
                    className="-mx-2 flex items-center justify-between rounded-md px-2 py-2 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium text-foreground">
                        {task.title}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {task.dueDate
                          ? t.tasks.dueTemplate.replace(
                              "{relative}",
                              formatRelative(task.dueDate),
                            )
                          : t.tasks.noDueDate}
                      </span>
                    </div>
                    <Badge variant="outline" className="text-[10px]">
                      {common.priorities[
                        task.priority as keyof typeof common.priorities
                      ] ?? task.priority}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-auto flex items-center justify-between border-border/50 border-t pt-3">
              <Link
                to={`${caregiverBase}/tasks`}
                className="flex items-center gap-1 text-link text-xs hover:underline"
              >
                {t.tasks.viewAll}
                <ArrowRightIcon className="size-3" />
              </Link>
              <Link
                to={messagesHref}
                className="flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground"
              >
                {t.tasks.openMessages}
                <ArrowRightIcon className="size-3" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="transition hover:shadow-md">
        <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-3">
          <div className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <MessageSquareIcon className="size-4" />
          </div>
          <CardTitle className="font-semibold text-base">
            {t.messages.title}
          </CardTitle>
          {unreadMessages > 0 && (
            <Badge variant="secondary" className="ms-auto">
              {t.messages.unreadTemplate
                .replace("{count}", unreadMessages.toString())
                .replace(
                  "{suffix}",
                  unreadMessages === 1 ? "" : t.messages.unreadSuffixPlural,
                )}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {unreadMessages === 0 && (
            <p className="text-muted-foreground">{t.messages.caughtUp}</p>
          )}
          {recentMessages.length > 0 ? (
            <div className="divide-y divide-border/50 rounded-md border border-border/50 bg-muted/20">
              {recentMessages.slice(0, 3).map((message) => (
                <Link
                  key={message.id}
                  to={withQuery(
                    supportPatientRoutes.messages(patient.id),
                    new URLSearchParams({ threadId: message.threadId }),
                  )}
                  className="block p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-xs">
                      {message.senderRole === "patient"
                        ? messagesT.senderLabels.patient
                        : messagesT.senderLabels.you}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatRelative(message.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-muted-foreground text-sm">
                    {message.content}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-xs">
              {t.messages.recentEmpty}
            </p>
          )}
          <div className="pt-2">
            <Link
              to={messagesHref}
              className="flex items-center gap-1 text-link text-xs hover:underline"
            >
              {t.messages.viewAll}
              <ArrowRightIcon className="size-3" />
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function InsightCard({
  title,
  description,
  timestamp,
  ctaHref,
  ctaLabel,
  t,
  formatRelative,
  icon: Icon,
}: {
  title: string;
  description: string;
  timestamp: string | null | undefined;
  ctaHref: string;
  ctaLabel: string;
  t: SummaryTranslations;
  formatRelative: (value: string | null | undefined) => string;
  icon?: React.ElementType;
}) {
  return (
    <Card className="flex flex-col transition hover:shadow-md">
      <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-3">
        {Icon && (
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="size-4" />
          </div>
        )}
        <CardTitle className="font-semibold text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <Markdown className="[&>*]:overflow-wrap-anywhere line-clamp-4 text-muted-foreground text-sm leading-relaxed">
          {description}
        </Markdown>
        <div className="flex items-center justify-between border-border/50 border-t pt-3 text-xs">
          <span className="text-muted-foreground">
            {timestamp
              ? t.insightCard.updatedTemplate.replace(
                  "{relative}",
                  formatRelative(timestamp),
                )
              : t.insightCard.noActivity}
          </span>
          <Link
            to={ctaHref}
            className="flex items-center gap-1 font-medium text-link hover:underline"
          >
            {ctaLabel}
            <ArrowRightIcon className="size-3" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

function extractSecondOpinionSummary(
  raw: string,
  fallbackCopy: SecondOpinionFallbackCopy,
): string {
  try {
    const parsed = JSON.parse(raw) as SecondOpinionPayload | null;
    return normalizeSecondOpinionReport(parsed, fallbackCopy).executiveSummary;
  } catch {
    return raw;
  }
}
