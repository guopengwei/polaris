import { and, desc, eq, isNull, sql } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  documents,
  guidelineAnalysisRuns,
  messages,
  messageThreads,
  patientCaregivers,
  patientProfiles,
  secondOpinionReports,
  todo,
  user,
} from "~/lib/database/schema";

export type SupportPatientSummary = {
  patient: {
    id: string;
    name: string;
    preferredName: string | null;
    diagnosis: string | null;
  };
  guidelineSummary: {
    id: string;
    guidelineId: string;
    summary: string | null;
    generatedAt: string | null;
  } | null;
  secondOpinionSummary: {
    id: string;
    guidelineId: string;
    report: string;
    generatedAt: string | null;
  } | null;
  recentDocuments: Array<{
    id: string;
    title: string | null;
    status: string;
    uploadedAt: string | null;
  }>;
  openTasks: Array<{
    id: string;
    title: string;
    dueDate: string | null;
    priority: string;
  }>;
  unreadMessages: number;
  recentMessages: Array<{
    id: string;
    threadId: string;
    content: string;
    createdAt: string | null;
    senderRole: "patient" | "caregiver";
  }>;
};

type GetSummaryArgs = {
  patientId: string;
  caregiverId: string | null;
};

export async function getSupportPatientSummary({
  patientId,
  caregiverId,
}: GetSummaryArgs): Promise<SupportPatientSummary> {
  const [patient, profile] = await Promise.all([
    db.query.user.findFirst({ where: eq(user.id, patientId) }),
    db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, patientId),
    }),
  ]);

  if (!patient) {
    throw new Error(`Patient ${patientId} not found`);
  }

  const [
    guideline,
    secondOpinion,
    recentDocuments,
    openTasks,
    unreadCount,
    recentMessages,
  ] = await Promise.all([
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
    db.query.secondOpinionReports.findFirst({
      where: eq(secondOpinionReports.patientId, patientId),
      orderBy: (report, { desc: orderDesc }) => [orderDesc(report.createdAt)],
    }),
    db
      .select({
        id: documents.id,
        title: documents.title,
        status: documents.status,
        uploadedAt: documents.uploadedAt,
      })
      .from(documents)
      .where(eq(documents.patientId, patientId))
      .orderBy(desc(documents.uploadedAt), desc(documents.createdAt))
      .limit(4),
    (() => {
      const prioritySortExpr = sql<number>`
 CASE ${todo.priority}
 WHEN 'urgent' THEN 4
 WHEN 'high' THEN 3
 WHEN 'normal' THEN 2
 WHEN 'low' THEN 1
 ELSE 0
 END
 `;
      return db
        .select({
          id: todo.id,
          title: todo.title,
          dueDate: todo.dueDate,
          priority: todo.priority,
        })
        .from(todo)
        .where(
          and(
            eq(todo.patientId, patientId),
            isNull(todo.deletedAt),
            eq(todo.completed, false),
          ),
        )
        .orderBy(desc(prioritySortExpr), ascNullable(todo.dueDate))
        .limit(5);
    })(),
    caregiverId
      ? db
          .select({
            unread: sql<number>`SUM(${messageThreads.unreadCountCaregiver})`.as(
              "unread",
            ),
          })
          .from(messageThreads)
          .where(
            and(
              eq(messageThreads.patientId, patientId),
              eq(messageThreads.caregiverId, caregiverId),
            ),
          )
      : Promise.resolve([{ unread: 0 }]),
    caregiverId
      ? db
          .select({
            id: messages.id,
            threadId: messages.threadId,
            content: messages.content,
            createdAt: messages.createdAt,
            senderRole: messages.senderRole,
          })
          .from(messages)
          .innerJoin(messageThreads, eq(messages.threadId, messageThreads.id))
          .innerJoin(
            patientCaregivers,
            eq(messageThreads.relationshipId, patientCaregivers.id),
          )
          .where(
            and(
              eq(messageThreads.patientId, patientId),
              eq(messageThreads.caregiverId, caregiverId),
              eq(patientCaregivers.status, "accepted"),
              isNull(patientCaregivers.revokedAt),
              isNull(patientCaregivers.deletedAt),
              isNull(messages.deletedAt),
            ),
          )
          .orderBy(desc(messages.createdAt))
          .limit(5)
      : Promise.resolve([]),
  ]);

  return {
    patient: {
      id: patient.id,
      name: patient.name ?? patient.email ?? "Patient",
      preferredName: profile?.preferredName ?? null,
      diagnosis: profile?.primaryDiagnosis ?? null,
    },
    guidelineSummary: guideline
      ? {
          id: guideline.id,
          guidelineId: guideline.guidelineId,
          summary: guideline.summary,
          generatedAt: iso(guideline.generatedAt),
        }
      : null,
    secondOpinionSummary: secondOpinion
      ? {
          id: secondOpinion.id,
          guidelineId: secondOpinion.guidelineId,
          report: secondOpinion.report,
          generatedAt: iso(secondOpinion.createdAt),
        }
      : null,
    recentDocuments: recentDocuments.map((doc) => ({
      id: doc.id,
      title: doc.title ?? "Untitled",
      status: doc.status,
      uploadedAt: iso(doc.uploadedAt),
    })),
    openTasks: openTasks.map((task) => ({
      id: task.id,
      title: task.title,
      dueDate: iso(task.dueDate),
      priority: task.priority,
    })),
    unreadMessages: Number(unreadCount.at(0)?.unread ?? 0),
    recentMessages: recentMessages.map((message) => ({
      id: message.id,
      threadId: message.threadId,
      content: message.content,
      createdAt: iso(message.createdAt),
      senderRole: message.senderRole,
    })),
  };
}

function iso(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
  }
  return null;
}

function ascNullable(column: typeof todo.dueDate) {
  return sql`CASE WHEN ${column} IS NULL THEN 1 ELSE 0 END ASC, ${column} ASC`;
}
