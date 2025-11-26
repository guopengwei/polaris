import { add, format } from "date-fns";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import {
  buildRoleAwareWelcomeMessage,
  getRoleAwarePromptSuggestions,
} from "~/lib/assistant/prompts";
import { estimateTokenCount } from "~/lib/assistant/token-estimator";
import { mapCarePersonaToUserRole, type UserRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  assistantMessages,
  assistantSessions,
  assistantUsageDaily,
  patientCaregivers,
  user,
} from "~/lib/database/schema";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  getPatientBiomarkers,
  getPatientDocuments,
  getPatientSelfReports,
  getPatientTimeline,
  type PatientBiomarkerReading,
  type PatientDocumentSummary,
  type PatientSelfReport,
  type PatientTimelineEvent,
} from "~/lib/services/patient-dashboard.server";

type AssistantSessionRecord = typeof assistantSessions.$inferSelect;
type AssistantMessageRecord = typeof assistantMessages.$inferSelect;

export type AssistantThreadSummary = {
  id: string;
  status: AssistantSessionRecord["status"];
  sessionType: AssistantSessionRecord["sessionType"];
  contextVersion: number;
  startedAt: string;
  lastActiveAt: string;
  title: string;
  messagePreview: string | null;
  messageCount: number;
};

export type AssistantChatMessage = {
  id: string;
  role: AssistantMessageRecord["role"];
  content: string;
  createdAt: string;
  tokenEstimate: number | null;
};

export type AssistantPromptSuggestion = {
  id: string;
  category: "care" | "treatment" | "logistics" | "education";
  title: string;
  prompt: string;
};

export type AssistantWorkspaceContext = {
  documents: PatientDocumentSummary[];
  timeline: PatientTimelineEvent[];
  biomarkers: PatientBiomarkerReading[];
  selfReports: PatientSelfReport[];
};

export async function listAssistantThreads(
  patientId: string,
): Promise<AssistantThreadSummary[]> {
  const sessions = await db.query.assistantSessions.findMany({
    where: eq(assistantSessions.patientId, patientId),
    orderBy: (session, { desc: orderDesc }) => [
      orderDesc(session.lastActiveAt),
    ],
  });

  if (sessions.length === 0) {
    return [];
  }

  const sessionIds = sessions.map((session) => session.id);

  const [messageCounts, messages] = await Promise.all([
    db
      .select({
        sessionId: assistantMessages.sessionId,
        count: sql<number>`count(*)`,
      })
      .from(assistantMessages)
      .where(inArray(assistantMessages.sessionId, sessionIds)),
    db
      .select({
        id: assistantMessages.id,
        sessionId: assistantMessages.sessionId,
        role: assistantMessages.role,
        content: assistantMessages.content,
        createdAt: assistantMessages.createdAt,
      })
      .from(assistantMessages)
      .where(inArray(assistantMessages.sessionId, sessionIds))
      .orderBy(asc(assistantMessages.createdAt)),
  ]);

  const previewMap = new Map<string, string>();
  const titleMap = new Map<string, string>();

  for (const message of messages) {
    const sessionId = message.sessionId;
    previewMap.set(sessionId, message.content);
    if (!titleMap.has(sessionId) && message.role === "user") {
      titleMap.set(sessionId, deriveTitleFromPrompt(message.content));
    }
  }

  const messageCountMap = new Map(
    messageCounts.map((row) => [row.sessionId, row.count ?? 0]),
  );

  return sessions.map((session) => {
    const preview = previewMap.get(session.id) ?? null;
    const title = titleMap.get(session.id) ?? buildFallbackTitle(session);
    const count = messageCountMap.get(session.id) ?? 0;

    return {
      id: session.id,
      status: session.status,
      sessionType: session.sessionType,
      contextVersion: session.contextVersion,
      startedAt: toIsoString(session.startedAt),
      lastActiveAt: toIsoString(session.lastActiveAt),
      title,
      messagePreview: preview,
      messageCount: count,
    };
  });
}

export async function getAssistantThreadMessages(
  patientId: string,
  sessionId: string,
  { limit = 250 }: { limit?: number } = {},
): Promise<AssistantChatMessage[]> {
  const rows = await db
    .select()
    .from(assistantMessages)
    .where(
      and(
        eq(assistantMessages.patientId, patientId),
        eq(assistantMessages.sessionId, sessionId),
      ),
    )
    .orderBy(asc(assistantMessages.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    role: row.role,
    content: row.content,
    createdAt: toIsoString(row.createdAt),
    tokenEstimate: row.tokenCount ?? estimateTokenCount(row.content),
  }));
}

export async function ensureAssistantSession(
  patientId: string,
  options?: {
    actorId?: string;
    actorRole?: "patient" | "caregiver";
    language?: LanguageCode;
  },
): Promise<AssistantSessionRecord> {
  const actorRole = options?.actorRole || "patient";
  const sessionType = actorRole === "caregiver" ? "careteam" : "patient";

  const existing = await db.query.assistantSessions.findFirst({
    where: and(
      eq(assistantSessions.patientId, patientId),
      eq(assistantSessions.status, "active"),
      eq(assistantSessions.sessionType, sessionType),
    ),
    orderBy: (session, { desc: orderDesc }) => [
      orderDesc(session.lastActiveAt),
    ],
  });

  if (existing) {
    return existing;
  }

  // Create new session with role awareness
  return createAssistantSessionRecord(patientId, options);
}

export async function createAssistantSessionRecord(
  patientId: string,
  options?: {
    actorId?: string;
    actorRole?: "patient" | "caregiver";
    language?: LanguageCode;
  },
): Promise<AssistantSessionRecord> {
  const now = new Date();
  const sessionId = crypto.randomUUID();

  // Determine session type based on actor role
  const actorRole = options?.actorRole || "patient";
  const sessionType = actorRole === "caregiver" ? "careteam" : "patient";
  const language = options?.language ?? "en";

  await db.insert(assistantSessions).values({
    id: sessionId,
    patientId,
    sessionType,
    status: "active",
    contextVersion: 1,
    startedAt: now,
    lastActiveAt: now,
    archivedAt: null,
  });

  // Get patient and caregiver info for context
  let patientName: string | undefined;
  let caregiverRelationship: string | undefined;

  if (actorRole === "caregiver" && options?.actorId) {
    const [patientData, relationshipData] = await Promise.all([
      db.query.user.findFirst({
        where: eq(user.id, patientId),
      }),
      db.query.patientCaregivers.findFirst({
        where: and(
          eq(patientCaregivers.patientId, patientId),
          eq(patientCaregivers.caregiverId, options.actorId),
          eq(patientCaregivers.status, "accepted"),
          isNull(patientCaregivers.deletedAt),
        ),
      }),
    ]);

    patientName = patientData?.name ?? undefined;
    caregiverRelationship = relationshipData?.relationship ?? undefined;
  }

  const welcomeMessage = buildRoleAwareWelcomeMessage(
    mapCarePersonaToUserRole(actorRole),
    now,
    language,
    patientName,
  );

  await db.insert(assistantMessages).values({
    id: crypto.randomUUID(),
    sessionId,
    patientId,
    role: "assistant",
    content: welcomeMessage,
    tokenCount: estimateTokenCount(welcomeMessage),
    metadata: JSON.stringify({
      type: "welcome",
      actorRole,
      patientName,
      caregiverRelationship,
      language,
    }),
    createdAt: now,
  });

  const created = await db.query.assistantSessions.findFirst({
    where: eq(assistantSessions.id, sessionId),
  });

  if (!created) {
    throw new Error("Assistant session creation failed");
  }

  return created;
}

export async function archiveAssistantSession(
  patientId: string,
  sessionId: string,
) {
  await db
    .update(assistantSessions)
    .set({
      status: "archived",
      archivedAt: new Date(),
    })
    .where(
      and(
        eq(assistantSessions.patientId, patientId),
        eq(assistantSessions.id, sessionId),
      ),
    )
    .run();
}

export async function touchAssistantSession(
  patientId: string,
  sessionId: string,
) {
  await db
    .update(assistantSessions)
    .set({
      lastActiveAt: new Date(),
    })
    .where(
      and(
        eq(assistantSessions.patientId, patientId),
        eq(assistantSessions.id, sessionId),
        eq(assistantSessions.status, "active"),
      ),
    )
    .run();
}

export async function getAssistantSession(
  patientId: string,
  sessionId: string,
) {
  return db.query.assistantSessions.findFirst({
    where: and(
      eq(assistantSessions.patientId, patientId),
      eq(assistantSessions.id, sessionId),
    ),
  });
}

/**
 * Verify that a caregiver has access to a patient's data.
 */
export async function verifyCaregiverAccess(
  caregiverId: string,
  patientId: string,
): Promise<boolean> {
  const relationship = await db.query.patientCaregivers.findFirst({
    where: and(
      eq(patientCaregivers.caregiverId, caregiverId),
      eq(patientCaregivers.patientId, patientId),
      eq(patientCaregivers.status, "accepted"),
      isNull(patientCaregivers.deletedAt),
    ),
  });

  return relationship !== undefined;
}

export async function fetchAssistantContext(
  patientId: string,
): Promise<AssistantWorkspaceContext> {
  const [documents, timeline, biomarkers, selfReports] = await Promise.all([
    getPatientDocuments(patientId, { limit: 6 }),
    getPatientTimeline(patientId, { limit: 6 }),
    getPatientBiomarkers(patientId, { limit: 10 }),
    getPatientSelfReports(patientId, { limit: 6 }),
  ]);

  return {
    documents,
    timeline,
    biomarkers,
    selfReports,
  };
}

export function generatePromptSuggestions(
  context: AssistantWorkspaceContext,
  userRole?: UserRole,
): AssistantPromptSuggestion[] {
  // Use role-aware suggestions from prompts module
  const baseSuggestions = getRoleAwarePromptSuggestions(userRole ?? "patient");

  const suggestions: AssistantPromptSuggestion[] = [...baseSuggestions];

  const flaggedBiomarkers = context.biomarkers.filter(
    (reading) => reading.isFlagged,
  );

  const [flaggedPrimary] = flaggedBiomarkers;
  if (flaggedPrimary) {
    suggestions.unshift({
      id: `biomarker-${flaggedPrimary.id}`,
      category: "treatment",
      title: `${flaggedPrimary.biomarker} is flagged`,
      prompt: `Explain why my ${flaggedPrimary.biomarker} value of ${formatBiomarkerReadingValue(flaggedPrimary)} is flagged and how I should follow up.`,
    });
  }

  if (context.timeline.length > 0) {
    const nextEvent = context.timeline
      .slice()
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
      .find((event) => new Date(event.eventDate) >= new Date());

    if (nextEvent) {
      suggestions.push({
        id: `timeline-${nextEvent.id}`,
        category: "care",
        title: "Upcoming milestone",
        prompt: `Help me get ready for the upcoming ${nextEvent.title} on ${formatDisplayDate(nextEvent.eventDate)}.`,
      });
    }
  }

  if (context.documents.length > 0) {
    const recentDoc = context.documents.at(0);
    if (recentDoc) {
      suggestions.push({
        id: `doc-${recentDoc.id}`,
        category: "education",
        title: "Latest document",
        prompt: `Summarize the key takeaways from the recent "${recentDoc.title ?? "document"}".`,
      });
    }
  }

  return suggestions;
}

export async function createAssistantMessage(
  input: Omit<AssistantMessageRecord, "createdAt" | "tokenCount"> & {
    createdAt?: Date;
    tokenCount?: number | null;
  },
) {
  const createdAt = input.createdAt ?? new Date();
  const tokenCount =
    input.tokenCount ?? estimateTokenCount(input.content ?? "");

  await db.insert(assistantMessages).values({
    ...input,
    tokenCount,
    createdAt,
  });
}

export async function updateUsageCounters(
  patientId: string,
  {
    prompts,
    responses,
    tokensPrompt,
    tokensCompletion,
  }: {
    prompts: number;
    responses: number;
    tokensPrompt: number;
    tokensCompletion: number;
  },
) {
  const today = new Date().toISOString().slice(0, 10);
  const now = new Date();

  const existing = await db.query.assistantUsageDaily.findFirst({
    where: and(
      eq(assistantUsageDaily.patientId, patientId),
      eq(assistantUsageDaily.usageDate, today),
    ),
  });

  if (existing) {
    await db
      .update(assistantUsageDaily)
      .set({
        prompts: existing.prompts + prompts,
        responses: existing.responses + responses,
        tokensPrompt: existing.tokensPrompt + tokensPrompt,
        tokensCompletion: existing.tokensCompletion + tokensCompletion,
        updatedAt: now,
      })
      .where(eq(assistantUsageDaily.id, existing.id))
      .run();
    return;
  }

  await db.insert(assistantUsageDaily).values({
    id: crypto.randomUUID(),
    patientId,
    usageDate: today,
    prompts,
    responses,
    tokensPrompt,
    tokensCompletion,
    createdAt: now,
    updatedAt: now,
  });
}

export async function synthesizeAssistantReply(
  _patientId: string,
  prompt: string,
  context: AssistantWorkspaceContext,
) {
  const sanitizedPrompt = prompt.trim();
  const intro = `You asked: _${escapeMarkdown(sanitizedPrompt)}_. Here's what I'm seeing right now:`;

  const bulletPoints = createContextualBullets(context);
  const nextSteps = createNextSteps(context);

  const sections = [
    `## ${createHeadingFromPrompt(sanitizedPrompt)}`,
    intro,
    "",
    ...bulletPoints,
    "",
    "---",
    "",
    "**Next steps**",
    ...nextSteps.map((step) => `- ${step}`),
    "",
    `I'll keep monitoring and can draft follow-ups or resources whenever you need.`,
  ].filter(Boolean);

  const content = sections.join("\n");
  const metadata = {
    contextVersion: 1,
    generatedAt: new Date().toISOString(),
  };

  return {
    content,
    metadata,
    tokenEstimate: estimateTokenCount(content),
  };
}

function createContextualBullets(context: AssistantWorkspaceContext) {
  const bullets: string[] = [];
  const newestDocument = context.documents.at(0);
  if (newestDocument) {
    const status =
      newestDocument.status === "ready"
        ? "is ready"
        : `is ${newestDocument.status}`;
    bullets.push(
      `- Latest document **${escapeMarkdown(newestDocument.title ?? "document")}** ${status} and was uploaded ${formatDisplayDate(newestDocument.uploadedAt)}.`,
    );
  } else {
    bullets.push("- No recent documents on file this week.");
  }

  const flagged = context.biomarkers.filter((reading) => reading.isFlagged);
  if (flagged.length > 0) {
    const highlights = flagged
      .slice(0, 2)
      .map(
        (reading) =>
          `**${escapeMarkdown(reading.biomarker)}** at ${formatBiomarkerReadingValue(reading)}`,
      )
      .join(" and ");
    bullets.push(
      `- Biomarker alerts: ${highlights}. I'm watching these values closely against your thresholds.`,
    );
  } else {
    bullets.push("- All tracked biomarkers are within the thresholds we set.");
  }

  const latestReport = context.selfReports.at(0);
  if (latestReport) {
    bullets.push(
      `- Your most recent self-report (${formatDisplayDate(latestReport.recordedAt)}) highlights ${escapeMarkdown(latestReport.category.toLowerCase())}${latestReport.symptom ? ` — noted symptom: ${escapeMarkdown(latestReport.symptom)}` : ""}.`,
    );
  } else {
    bullets.push(
      "- No recent self-reports logged—consider adding an update so I can adapt follow-up guidance.",
    );
  }

  const upcoming = getUpcomingTimelineEvent(context.timeline);
  if (upcoming) {
    bullets.push(
      `- Next timeline milestone: **${escapeMarkdown(upcoming.title)}** on ${formatDisplayDate(upcoming.eventDate)} (${escapeMarkdown(upcoming.eventType)}).`,
    );
  } else {
    bullets.push(
      "- There are no upcoming events on the timeline for the next two weeks.",
    );
  }

  return bullets;
}

function createNextSteps(context: AssistantWorkspaceContext) {
  const steps: string[] = [
    "Confirm which caregivers should receive the next recap.",
    "Flag anything that needs escalation so I can draft the outreach.",
  ];

  const flagged = context.biomarkers.filter((reading) => reading.isFlagged);
  if (flagged.length > 0) {
    steps.unshift(
      `Review the flagged biomarker trend for ${escapeMarkdown(flagged[0]?.biomarker ?? "your biomarker")} and decide if a message to the care team is needed.`,
    );
  }

  const upcoming = getUpcomingTimelineEvent(context.timeline);
  if (upcoming) {
    const followUpWindow = add(new Date(upcoming.eventDate), { days: 1 });
    steps.push(
      `Check back ${formatDisplayDate(followUpWindow.toISOString())} so I can capture how ${escapeMarkdown(upcoming.title.toLowerCase())} went.`,
    );
  }

  return steps;
}

function getUpcomingTimelineEvent(
  events: PatientTimelineEvent[],
): PatientTimelineEvent | null {
  const now = new Date();
  const upcoming = events
    .slice()
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
    .find((event) => new Date(event.eventDate) >= now);
  return upcoming ?? null;
}

function _buildWelcomeMessage(createdAt: Date) {
  return [
    "Hi there! I'm your Polaris assistant.",
    "",
    "I can summarize documents, prep you for appointments, and keep caregivers up to speed.",
    `Ask me anything—I'll keep this space updated (last refreshed ${formatDisplayDate(createdAt.toISOString())}).`,
  ].join("\n");
}

function deriveTitleFromPrompt(prompt: string) {
  const cleaned = prompt.trim();
  if (cleaned.length === 0) {
    return "Untitled conversation";
  }
  if (cleaned.length <= 54) {
    return cleaned;
  }
  return `${cleaned.slice(0, 54)}…`;
}

function buildFallbackTitle(session: AssistantSessionRecord) {
  const started = formatDisplayDate(session.startedAt);
  return `Session from ${started}`;
}

function createHeadingFromPrompt(prompt: string) {
  const cleaned = prompt.replace(/[?#.]+$/g, "").trim();
  if (cleaned.length === 0) {
    return "Assistant update";
  }
  const capitalized = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return capitalized.length > 48 ? `${capitalized.slice(0, 48)}…` : capitalized;
}

function toIsoString(value: Date | string | number | null) {
  if (!value) return new Date().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  return new Date(value).toISOString();
}

function escapeMarkdown(input: string) {
  return input.replace(/([_*`~])/g, "\\$1");
}

function formatDisplayDate(input: Date | string) {
  const value = input instanceof Date ? input : new Date(input);
  try {
    return format(value, "MMM d, yyyy");
  } catch {
    return value.toISOString().slice(0, 10);
  }
}

function formatBiomarkerReadingValue(reading: PatientBiomarkerReading): string {
  if (reading.resultType === "qualitative") {
    return reading.stringValue?.trim() || "Not reported";
  }
  if (typeof reading.value === "number" && Number.isFinite(reading.value)) {
    const unit = reading.unit?.trim() ? ` ${reading.unit.trim()}` : "";
    return `${reading.value}${unit}`;
  }
  if (reading.stringValue?.trim()) {
    return reading.stringValue.trim();
  }
  return "Not reported";
}
