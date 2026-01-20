import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { createAiQueueMessage, enqueueAiMessage } from "@workers/shared/queues";
import { and, eq } from "drizzle-orm";
import { useCallback, useEffect } from "react";
import type { LoaderFunctionArgs } from "react-router";
import { data, Link, useLoaderData, useRevalidator } from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { Skeleton } from "~/components/ui/skeleton";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { aiTasks } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { resolveRequestLanguage } from "~/lib/i18n/server";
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
  } | null = null;

  if (snapshot?.id && snapshot.summary && !clinicalSummary && queue) {
    const idempotencyKey = buildClinicalSummaryIdempotencyKey({
      patientId,
      snapshotHash: snapshot.inputHash,
      promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
    });

    const [existing] = await db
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
      .limit(1);

    const enqueueTask = async (taskId: string, traceId: string) => {
      const message = createAiQueueMessage({
        taskId,
        patientId,
        taskType: CLINICAL_SUMMARY_TASK_TYPE,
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
      if (existing.status === "queued" || existing.status === "processing") {
        clinicalSummaryTask = {
          taskId: existing.id,
          status: existing.status as ClinicalSummaryStatus,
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

        try {
          await enqueueTask(existing.id, traceId);
          clinicalSummaryTask = { taskId: existing.id, status: "queued" };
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
          try {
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
  const caregiverBase = `/dashboard/caregiver/${patient.id}`;
  const defaultThreadId = recentMessages[0]?.threadId ?? null;
  const messagesHref = defaultThreadId
    ? `/dashboard/messages?threadId=${defaultThreadId}`
    : "/dashboard/messages";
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
      <PageHeader
        as="h2"
        size="md"
        title={pageTitle}
        actions={
          <div className="flex flex-wrap justify-start gap-2 sm:justify-end">
            <Button asChild size="sm" variant="secondary">
              <Link to={`${caregiverBase}/documents`}>
                {t.overview.buttons.documents}
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to={`${caregiverBase}/tasks`}>
                {t.overview.buttons.tasks}
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to={messagesHref}>{t.overview.buttons.messages}</Link>
            </Button>
          </div>
        }
      />
      <Card>
        <CardHeader className="space-y-2">
          <div className="space-y-1">
            <p className="font-medium text-muted-foreground text-xs">
              {t.overview.label}
            </p>
            <h3 className="font-semibold text-2xl">
              {patient.preferredName ?? patient.name}
            </h3>
            {patient.diagnosis ? (
              <p className="text-muted-foreground text-sm">
                {t.overview.diagnosisLabel.replace(
                  "{diagnosis}",
                  patient.diagnosis,
                )}
              </p>
            ) : null}
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader className="space-y-1">
          <CardTitle className="text-lg">{t.clinicalSummary.title}</CardTitle>
          <p className="text-muted-foreground text-xs">
            {clinicalSummary.generatedAt
              ? t.insightCard.updatedTemplate.replace(
                  "{relative}",
                  formatRelative(clinicalSummary.generatedAt),
                )
              : clinicalSummary.task
                ? t.clinicalSummary.generating
                : t.insightCard.noActivity}
          </p>
        </CardHeader>
        <CardContent>
          {clinicalSummary.text ? (
            <Markdown className="prose prose-sm dark:prose-invert max-w-none">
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
                {t.clinicalSummary.generating}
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

      <div className="grid gap-4 md:grid-cols-2">
        <InsightCard
          title={t.insights.guideline.title}
          description={guidelineSummary?.summary ?? t.insights.guideline.empty}
          timestamp={guidelineSummary?.generatedAt}
          ctaLabel={t.insights.guideline.cta}
          ctaHref={`${caregiverBase}/guidelines`}
          t={t}
          formatRelative={formatRelative}
        />
        <InsightCard
          title={t.insights.secondOpinion.title}
          description={secondOpinionDescription}
          timestamp={secondOpinionSummary?.generatedAt}
          ctaLabel={t.insights.secondOpinion.cta}
          ctaHref={`${caregiverBase}/second-opinion`}
          t={t}
          formatRelative={formatRelative}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t.documents.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {recentDocuments.length === 0 ? (
              <p className="text-muted-foreground">{t.documents.empty}</p>
            ) : (
              recentDocuments.map((doc) => (
                <div key={doc.id} className="flex flex-col">
                  <span className="font-medium">{doc.title}</span>
                  <span className="text-muted-foreground text-xs">
                    {t.documents.metaTemplate
                      .replace(
                        "{status}",
                        common.status[
                          doc.status as keyof typeof common.status
                        ] ?? doc.status,
                      )
                      .replace("{relative}", formatRelative(doc.uploadedAt))}
                  </span>
                </div>
              ))
            )}
            <Link
              to={`${caregiverBase}/documents`}
              className="text-primary text-xs underline underline-offset-4"
            >
              {t.documents.viewAll}
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t.tasks.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {openTasks.length === 0 ? (
              <p className="text-muted-foreground">{t.tasks.empty}</p>
            ) : (
              openTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between"
                >
                  <div className="flex flex-col">
                    <span className="font-medium">{task.title}</span>
                    <span className="text-muted-foreground text-xs">
                      {task.dueDate
                        ? t.tasks.dueTemplate.replace(
                            "{relative}",
                            formatRelative(task.dueDate),
                          )
                        : t.tasks.noDueDate}
                    </span>
                  </div>
                  <span className="font-medium text-muted-foreground text-xs">
                    {common.priorities[
                      task.priority as keyof typeof common.priorities
                    ] ?? task.priority}
                  </span>
                </div>
              ))
            )}
            <Link
              to={`${caregiverBase}/tasks`}
              className="text-primary text-xs underline underline-offset-4"
            >
              {t.tasks.viewAll}
            </Link>
          </CardContent>
          <div className="border-border/60 border-t p-4">
            <Button asChild size="sm" variant="secondary">
              <Link to={messagesHref}>{t.tasks.openMessages}</Link>
            </Button>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t.messages.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {unreadMessages > 0 ? (
            <p>
              {t.messages.unreadTemplate
                .replace("{count}", unreadMessages.toString())
                .replace(
                  "{suffix}",
                  unreadMessages === 1 ? "" : t.messages.unreadSuffixPlural,
                )}
            </p>
          ) : (
            <p className="text-muted-foreground">{t.messages.caughtUp}</p>
          )}
          {recentMessages.length > 0 ? (
            recentMessages.slice(0, 3).map((message) => (
              <div
                key={message.id}
                className="border-t pt-2 first:border-t-0 first:pt-0"
              >
                <p className="font-medium">
                  {message.senderRole === "patient"
                    ? messagesT.senderLabels.patient
                    : messagesT.senderLabels.you}
                </p>
                <p className="line-clamp-2 text-muted-foreground text-sm">
                  {message.content}
                </p>
                <p className="text-muted-foreground text-xs">
                  {formatRelative(message.createdAt)}
                </p>
              </div>
            ))
          ) : (
            <p className="text-muted-foreground text-xs">
              {t.messages.recentEmpty}
            </p>
          )}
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
}: {
  title: string;
  description: string;
  timestamp: string | null | undefined;
  ctaHref: string;
  ctaLabel: string;
  t: SummaryTranslations;
  formatRelative: (value: string | null | undefined) => string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <Markdown className="[&>*]:overflow-wrap-anywhere line-clamp-8 text-muted-foreground leading-relaxed">
          {description}
        </Markdown>
        <div className="flex items-center justify-between text-muted-foreground text-xs">
          <span>
            {timestamp
              ? t.insightCard.updatedTemplate.replace(
                  "{relative}",
                  formatRelative(timestamp),
                )
              : t.insightCard.noActivity}
          </span>
          <Link
            to={ctaHref}
            className="text-primary underline underline-offset-4"
          >
            {ctaLabel}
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
