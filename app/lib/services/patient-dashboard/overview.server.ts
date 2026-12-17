import { and, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { normalizeBiomarkerName } from "~/lib/clinical/biomarkers";
import { db } from "~/lib/database/db.server";
import {
  assistantSessions,
  assistantUsageDaily,
  documents,
  guidelineAnalysisRuns,
  guidelineJobs,
  patientProfiles,
  patientSelfReports,
  timelineEvents,
  todo,
} from "~/lib/database/schema";
import { acceptedTimelineSource } from "../patient-context-eligibility";
import { getPatientDocuments } from "./documents.server";
import { determineGuidelineStatus } from "./guidelines.server";
import { getPatientLabResults } from "./labs.server";
import { getPatientSelfReports } from "./self-reports.server";
import { getPatientTimeline } from "./timeline.server";
import {
  type AssistantSession,
  type AssistantUsageRow,
  isLowConfidenceUploadDate,
  type PatientDateDisplay,
  type PatientOverviewData,
  type PatientTodo,
} from "./types";
import { toIsoString } from "./utils";

function computeAssistantTotals(rows: AssistantUsageRow[]) {
  return rows.reduce(
    (acc, row) => {
      acc.prompts += row.prompts ?? 0;
      acc.responses += row.responses ?? 0;
      return acc;
    },
    { prompts: 0, responses: 0 },
  );
}

export function countUpcomingEvents(
  rows: Array<{ eventDate: string } & PatientDateDisplay>,
) {
  const today = new Date().toISOString().slice(0, 10);
  return rows.filter(
    (event) => event.eventDate >= today && !isLowConfidenceUploadDate(event),
  ).length;
}

function uniqueBiomarkers(rows: Array<{ biomarker: string }>) {
  return new Set(rows.map((row) => normalizeBiomarkerName(row.biomarker))).size;
}

function calculateStartOfWeek(): string {
  const now = new Date();
  const day = now.getUTCDay();
  const diff = now.getUTCDate() - day;
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), diff),
  );
  return start.toISOString().slice(0, 10);
}

export async function getPatientDashboardOverview(
  patientId: string,
): Promise<PatientOverviewData> {
  const startOfWeek = calculateStartOfWeek();
  const startOfWeekDateTime = `${startOfWeek}T00:00:00.000Z`;
  const now = new Date();
  const nowIso = now.toISOString();

  const [
    profile,
    recentDocuments,
    timeline,
    timelineEventTotals,
    biomarkers,
    selfReports,
    selfReportsThisWeekTotals,
    assistantUsage,
    assistantSession,
    documentMetrics,
    todoCounts,
    todosData,
    latestGuidelineRun,
    latestGuidelineJob,
  ] = await Promise.all([
    db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, patientId),
    }),
    getPatientDocuments(patientId, { limit: 6 }),
    getPatientTimeline(patientId, { limit: 6 }),
    db
      .select({ total: sql<number>`count(*)` })
      .from(timelineEvents)
      .where(
        and(
          eq(timelineEvents.patientId, patientId),
          acceptedTimelineSource(patientId),
        ),
      ),
    getPatientLabResults(patientId, { limit: 6 }),
    getPatientSelfReports(patientId, { limit: 3 }),
    db
      .select({ total: sql<number>`count(*)` })
      .from(patientSelfReports)
      .where(
        and(
          eq(patientSelfReports.patientId, patientId),
          gte(patientSelfReports.recordedAt, startOfWeekDateTime),
        ),
      ),
    db
      .select()
      .from(assistantUsageDaily)
      .where(
        and(
          eq(assistantUsageDaily.patientId, patientId),
          gte(assistantUsageDaily.usageDate, startOfWeek),
        ),
      ),
    db.query.assistantSessions.findFirst({
      where: and(
        eq(assistantSessions.patientId, patientId),
        eq(assistantSessions.status, "active"),
      ),
      orderBy: (session, { desc: orderDesc }) => [
        orderDesc(session.lastActiveAt),
      ],
    }),
    db
      .select({
        total: sql<number>`count(*)`,
        pending: sql<number>`sum(CASE WHEN ${documents.status} in ('pending','processing') THEN 1 ELSE 0 END)`,
        ready: sql<number>`sum(CASE WHEN ${documents.status} = 'ready' THEN 1 ELSE 0 END)`,
      })
      .from(documents)
      .where(eq(documents.patientId, patientId)),
    db
      .select({
        pending: sql<number>`SUM(CASE WHEN ${todo.completed} = 0 THEN 1 ELSE 0 END)`,
        overdue: sql<number>`SUM(CASE WHEN ${todo.completed} = 0 AND ${todo.dueDate} IS NOT NULL AND ${todo.dueDate} < ${nowIso} THEN 1 ELSE 0 END)`,
      })
      .from(todo)
      .where(and(eq(todo.patientId, patientId), isNull(todo.deletedAt))),
    db
      .select()
      .from(todo)
      .where(and(eq(todo.patientId, patientId), isNull(todo.deletedAt)))
      .orderBy(desc(todo.dueDate), desc(todo.createdAt))
      .limit(6),
    db.query.guidelineAnalysisRuns.findFirst({
      where: and(
        eq(guidelineAnalysisRuns.patientId, patientId),
        eq(guidelineAnalysisRuns.audience, "patient"),
      ),
      orderBy: (run, { desc: orderDesc }) => [
        orderDesc(run.generatedAt),
        orderDesc(run.createdAt),
      ],
    }),
    db.query.guidelineJobs.findFirst({
      where: and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.audience, "patient"),
        eq(guidelineJobs.type, "analysis"),
      ),
      orderBy: (job, { desc: orderDesc }) => [orderDesc(job.queuedAt)],
    }),
  ]);

  const metricsRow = documentMetrics.at(0);
  const total = metricsRow?.total ?? 0;
  const pending = metricsRow?.pending ?? 0;
  const ready = metricsRow?.ready ?? 0;
  const assistantTotals = computeAssistantTotals(assistantUsage);
  const totalTimelineEvents = timelineEventTotals.at(0)?.total ?? 0;
  const selfReportsThisWeek = selfReportsThisWeekTotals.at(0)?.total ?? 0;

  // Process todos
  const todos: PatientTodo[] = todosData.map((t) => ({
    id: t.id,
    title: t.title,
    completed: t.completed,
    dueDate: t.dueDate ? toIsoString(t.dueDate) : null,
    priority: t.priority,
    category: t.category,
    notes: t.notes,
    createdAt: toIsoString(t.createdAt) ?? new Date().toISOString(),
  }));

  // Calculate todo metrics
  const todoMetricsRow = todoCounts.at(0);
  const pendingTodos = Number(todoMetricsRow?.pending ?? 0);
  const overdueTodos = Number(todoMetricsRow?.overdue ?? 0);
  const guidelineStatus = determineGuidelineStatus(
    latestGuidelineJob ?? undefined,
    latestGuidelineRun ?? undefined,
  );

  return {
    patient: {
      id: patientId,
      name: profile?.preferredName ?? "",
      preferredName: profile?.preferredName ?? null,
    },
    metrics: {
      totalDocuments: total,
      pendingDocuments: pending,
      readyDocuments: ready,
      timelineEventsTracked: totalTimelineEvents,
      upcomingEvents: countUpcomingEvents(timeline),
      trackedBiomarkers: uniqueBiomarkers(biomarkers),
      assistantPromptsThisWeek: assistantTotals.prompts,
      selfReportsThisWeek,
      pendingTodos,
      overdueTodos,
    },
    recentDocuments,
    recentTimeline: timeline,
    biomarkerHighlights: biomarkers,
    selfReportHighlights: selfReports,
    todos,
    assistantSummary: {
      lastSessionAt: assistantSession
        ? toIsoString((assistantSession as AssistantSession).lastActiveAt)
        : null,
      activeSession: Boolean(assistantSession),
    },
    guidelineStatus,
  };
}

export async function getAssistantSummary(patientId: string) {
  const startOfWeek = calculateStartOfWeek();
  const [usageRows, session] = await Promise.all([
    db
      .select()
      .from(assistantUsageDaily)
      .where(
        and(
          eq(assistantUsageDaily.patientId, patientId),
          gte(assistantUsageDaily.usageDate, startOfWeek),
        ),
      ),
    db.query.assistantSessions.findFirst({
      where: and(
        eq(assistantSessions.patientId, patientId),
        eq(assistantSessions.status, "active"),
      ),
      orderBy: (entry, { desc: orderDesc }) => [orderDesc(entry.lastActiveAt)],
    }),
  ]);

  const totals = computeAssistantTotals(usageRows);

  return {
    active: Boolean(session),
    lastSessionAt: session
      ? toIsoString((session as AssistantSession).lastActiveAt)
      : null,
    promptsThisWeek: totals.prompts,
    responsesThisWeek: totals.responses,
  };
}
