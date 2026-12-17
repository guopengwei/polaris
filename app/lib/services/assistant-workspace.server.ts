import { and, asc, desc, eq, isNull, or, sql } from "drizzle-orm";
import {
  buildRoleAwareWelcomeMessage,
  getMultilingualPrompts,
  getRoleAwarePromptSuggestions,
} from "~/lib/assistant/prompts";
import { estimateTokenCount } from "~/lib/assistant/token-estimator";
import { turnMetadata } from "~/lib/assistant/turn-history.server";
import { mapCarePersonaToUserRole, type UserRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  assistantMessages,
  assistantSessions,
  assistantUsageDaily,
  patientCaregivers,
  user,
} from "~/lib/database/schema";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { en } from "~/lib/i18n/locales/en";
import type { LanguageCode } from "~/lib/i18n/types";
import { hasCaregiverAccess } from "~/lib/services/caregiver-access.server";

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
  responseState?: "complete" | "incomplete";
  operationId?: string;
};

export type AssistantPromptSuggestion = {
  id: string;
  category: "care" | "treatment" | "logistics" | "education";
  title: string;
  prompt: string;
};

export type AssistantWorkspaceContext = {
  summary: string | null;
};

export type AssistantThreadTitleCopy = {
  threadFallbackTitle: string;
  sessionFromTemplate: string;
};

export type AssistantActorAccess = {
  actorId: string;
  actorRole: "patient" | "caregiver" | "admin";
};

const DEFAULT_THREAD_COPY: AssistantThreadTitleCopy = {
  threadFallbackTitle: en.dashboard.assistant.threadFallbackTitle,
  sessionFromTemplate: en.dashboard.assistant.sessionFromTemplate,
};

function resolveActorId(
  patientId: string,
  actorRole: "patient" | "caregiver",
  actorId?: string,
) {
  if (actorRole === "patient") return actorId ?? patientId;
  if (!actorId) {
    throw new Error("caregiver_actor_id_required");
  }
  return actorId;
}

function buildSessionAccessCondition(access?: AssistantActorAccess) {
  if (!access) return undefined;
  if (access.actorRole === "patient") {
    return and(
      eq(assistantSessions.sessionType, "patient"),
      or(
        eq(assistantSessions.actorId, access.actorId),
        isNull(assistantSessions.actorId),
      ),
    );
  }
  if (access.actorRole === "caregiver") {
    return and(
      eq(assistantSessions.sessionType, "careteam"),
      eq(assistantSessions.actorId, access.actorId),
    );
  }
  return and(
    eq(assistantSessions.sessionType, "admin"),
    eq(assistantSessions.actorId, access.actorId),
  );
}

function fillTemplate(template: string, values: Record<string, string>) {
  let output = template;
  for (const [key, value] of Object.entries(values)) {
    output = output.replaceAll(`{${key}}`, value);
  }
  return output;
}

export async function listAssistantThreads(
  patientId: string,
  options?: {
    language?: LanguageCode;
    copy?: AssistantThreadTitleCopy;
    access?: AssistantActorAccess;
  },
): Promise<AssistantThreadSummary[]> {
  const copy = options?.copy ?? DEFAULT_THREAD_COPY;
  const language = options?.language;
  const sessions = await db.query.assistantSessions.findMany({
    where: and(
      eq(assistantSessions.patientId, patientId),
      buildSessionAccessCondition(options?.access),
    ),
    orderBy: (session, { desc: orderDesc }) => [
      orderDesc(session.lastActiveAt),
    ],
  });

  if (sessions.length === 0) {
    return [];
  }

  const sessionScope = JSON.stringify(sessions.map((session) => session.id));

  const [messageCounts, messages] = await Promise.all([
    db
      .select({
        sessionId: assistantMessages.sessionId,
        count: sql<number>`count(*)`,
      })
      .from(assistantMessages)
      .where(
        sql`${assistantMessages.sessionId} IN (SELECT value FROM json_each(${sessionScope}))`,
      )
      .groupBy(assistantMessages.sessionId),
    db
      .select({
        id: assistantMessages.id,
        sessionId: assistantMessages.sessionId,
        role: assistantMessages.role,
        content: assistantMessages.content,
        createdAt: assistantMessages.createdAt,
      })
      .from(assistantMessages)
      .where(sql`${assistantMessages.id} IN (
        SELECT (SELECT m.id FROM assistant_messages AS m
          WHERE m.session_id = scope.value
          ORDER BY m.created_at DESC, m.id DESC LIMIT 1)
        FROM json_each(${sessionScope}) AS scope
        UNION ALL
        SELECT (SELECT m.id FROM assistant_messages AS m
          WHERE m.session_id = scope.value AND m.role = 'user'
          ORDER BY m.created_at ASC, m.id ASC LIMIT 1)
        FROM json_each(${sessionScope}) AS scope
      )`)
      .orderBy(asc(assistantMessages.createdAt), asc(assistantMessages.id)),
  ]);

  const previewMap = new Map<string, string>();
  const titleMap = new Map<string, string>();
  const lastMessageAtMap = new Map<string, Date | string | number>();

  for (const message of messages) {
    const sessionId = message.sessionId;
    previewMap.set(sessionId, message.content);
    lastMessageAtMap.set(sessionId, message.createdAt);
    if (!titleMap.has(sessionId) && message.role === "user") {
      titleMap.set(
        sessionId,
        deriveTitleFromPrompt(message.content, copy.threadFallbackTitle),
      );
    }
  }

  const messageCountMap = new Map(
    messageCounts.map((row) => [row.sessionId, row.count ?? 0]),
  );

  return sessions.map((session) => {
    const preview = previewMap.get(session.id) ?? null;
    const title =
      titleMap.get(session.id) ??
      buildFallbackTitle(session, { copy, language });
    const count = messageCountMap.get(session.id) ?? 0;

    const lastActivity =
      lastMessageAtMap.get(session.id) ?? session.lastActiveAt;

    return {
      id: session.id,
      status: session.status,
      sessionType: session.sessionType,
      contextVersion: session.contextVersion,
      startedAt: toIsoString(session.startedAt),
      lastActiveAt: toIsoString(lastActivity),
      title,
      messagePreview: preview,
      messageCount: count,
    };
  });
}

export async function getAssistantThreadMessages(
  patientId: string,
  sessionId: string,
  {
    limit = 250,
    access,
  }: { limit?: number; access?: AssistantActorAccess } = {},
): Promise<AssistantChatMessage[]> {
  if (access && !(await getAssistantSession(patientId, sessionId, access))) {
    return [];
  }
  const rows = await db
    .select()
    .from(assistantMessages)
    .where(
      and(
        eq(assistantMessages.patientId, patientId),
        eq(assistantMessages.sessionId, sessionId),
      ),
    )
    .orderBy(desc(assistantMessages.createdAt), sql`rowid DESC`)
    .limit(limit);

  return rows.reverse().map((row) => ({
    id: row.id,
    role: row.role,
    content: row.content,
    createdAt: toIsoString(row.createdAt),
    ...turnMetadata(row),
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
  const actorId = resolveActorId(patientId, actorRole, options?.actorId);
  const sessionType = actorRole === "caregiver" ? "careteam" : "patient";

  const existing = await db.query.assistantSessions.findFirst({
    where: and(
      eq(assistantSessions.patientId, patientId),
      eq(assistantSessions.status, "active"),
      eq(assistantSessions.sessionType, sessionType),
      eq(assistantSessions.actorId, actorId),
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
  const actorId = resolveActorId(patientId, actorRole, options?.actorId);
  const sessionType = actorRole === "caregiver" ? "careteam" : "patient";
  const audience = actorRole === "caregiver" ? "careteam" : "private";
  const language = options?.language ?? "en";

  await db.insert(assistantSessions).values({
    id: sessionId,
    patientId,
    actorId,
    actorRole,
    audience,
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
          isNull(patientCaregivers.revokedAt),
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
    actorId: null,
    actorRole: "assistant",
    audience,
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
  access?: AssistantActorAccess,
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
        buildSessionAccessCondition(access),
      ),
    )
    .run();
}

export async function deleteAssistantSession(
  patientId: string,
  sessionId: string,
  access?: AssistantActorAccess,
) {
  await db
    .delete(assistantSessions)
    .where(
      and(
        eq(assistantSessions.patientId, patientId),
        eq(assistantSessions.id, sessionId),
        buildSessionAccessCondition(access),
      ),
    )
    .run();
}

export async function touchAssistantSession(
  patientId: string,
  sessionId: string,
  access?: AssistantActorAccess,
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
        buildSessionAccessCondition(access),
      ),
    )
    .run();
}

export async function getAssistantSession(
  patientId: string,
  sessionId: string,
  access?: AssistantActorAccess,
) {
  return db.query.assistantSessions.findFirst({
    where: and(
      eq(assistantSessions.patientId, patientId),
      eq(assistantSessions.id, sessionId),
      buildSessionAccessCondition(access),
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
  return hasCaregiverAccess({
    caregiverId,
    patientId,
  });
}

export function generatePromptSuggestions(
  context: AssistantWorkspaceContext,
  userRole?: UserRole,
  language: LanguageCode = "en",
): AssistantPromptSuggestion[] {
  const dynamicSuggestions =
    getMultilingualPrompts(language).dynamicSuggestions;
  const baseSuggestions = getRoleAwarePromptSuggestions(
    userRole ?? "patient",
    language,
  );
  const suggestions: AssistantPromptSuggestion[] = [...baseSuggestions];
  const signals = extractAssistantSnapshotSignals(context.summary);
  const [flaggedPrimary] = signals.flaggedBiomarkers;
  if (flaggedPrimary) {
    suggestions.unshift({
      id: `biomarker-${slugifyId(flaggedPrimary.biomarker)}`,
      category: "treatment",
      title: dynamicSuggestions
        ? fillTemplate(dynamicSuggestions.biomarkerFlaggedTitleTemplate, {
            biomarker: flaggedPrimary.biomarker,
          })
        : `${flaggedPrimary.biomarker} is flagged`,
      prompt: dynamicSuggestions
        ? fillTemplate(dynamicSuggestions.biomarkerFlaggedPromptTemplate, {
            biomarker: flaggedPrimary.biomarker,
          })
        : `Explain why my ${flaggedPrimary.biomarker} reading appears flagged and how I should follow up.`,
    });
  }

  const upcomingEvent = findNextTimelineEvent(signals.timelineEvents);
  if (upcomingEvent) {
    suggestions.push({
      id: `timeline-${slugifyId(upcomingEvent.title)}`,
      category: "care",
      title: dynamicSuggestions?.upcomingMilestoneTitle ?? "Upcoming milestone",
      prompt: dynamicSuggestions
        ? fillTemplate(dynamicSuggestions.upcomingMilestonePromptTemplate, {
            eventTitle: upcomingEvent.title,
            date: formatDisplayDate(upcomingEvent.eventDate),
          })
        : `Help me get ready for the upcoming ${upcomingEvent.title} on ${formatDisplayDate(upcomingEvent.eventDate)}.`,
    });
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

  const inserted = await db
    .insert(assistantMessages)
    .values({
      ...input,
      tokenCount,
      createdAt,
    })
    .onConflictDoNothing({ target: assistantMessages.id })
    .returning({ id: assistantMessages.id });
  if (!inserted.length) return false;

  // Ensure the parent session reflects the most recent activity timestamp
  await db
    .update(assistantSessions)
    .set({ lastActiveAt: createdAt })
    .where(
      and(
        eq(assistantSessions.id, input.sessionId),
        eq(assistantSessions.patientId, input.patientId),
      ),
    )
    .run();
  return true;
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

  await db
    .insert(assistantUsageDaily)
    .values({
      id: crypto.randomUUID(),
      patientId,
      usageDate: today,
      prompts,
      responses,
      tokensPrompt,
      tokensCompletion,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [assistantUsageDaily.patientId, assistantUsageDaily.usageDate],
      set: {
        prompts: sql`${assistantUsageDaily.prompts} + ${prompts}`,
        responses: sql`${assistantUsageDaily.responses} + ${responses}`,
        tokensPrompt: sql`${assistantUsageDaily.tokensPrompt} + ${tokensPrompt}`,
        tokensCompletion: sql`${assistantUsageDaily.tokensCompletion} + ${tokensCompletion}`,
        updatedAt: now,
      },
    })
    .run();
}

function deriveTitleFromPrompt(prompt: string, fallbackTitle: string) {
  const cleaned = prompt.trim();
  if (cleaned.length === 0) {
    return fallbackTitle;
  }
  if (cleaned.length <= 54) {
    return cleaned;
  }
  return `${cleaned.slice(0, 54)}…`;
}

function buildFallbackTitle(
  session: AssistantSessionRecord,
  options: { copy: AssistantThreadTitleCopy; language?: LanguageCode },
) {
  const started = formatDisplayDate(session.startedAt, options.language);
  return fillTemplate(options.copy.sessionFromTemplate, { started });
}

function toIsoString(value: Date | string | number | null) {
  if (!value) return new Date().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  return new Date(value).toISOString();
}

function formatDisplayDate(input: Date | string, language?: LanguageCode) {
  const value = input instanceof Date ? input : new Date(input);
  try {
    return new Intl.DateTimeFormat(getIntlLocaleTag(language), {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(value);
  } catch {
    return value.toISOString().slice(0, 10);
  }
}

export type AssistantSnapshotTimelineEvent = {
  eventDate: string;
  title: string;
  description: string | null;
  eventType: string | null;
};

export type AssistantSnapshotSignals = {
  flaggedBiomarkers: Array<{ biomarker: string; details: string }>;
  timelineEvents: AssistantSnapshotTimelineEvent[];
};

export function extractAssistantSnapshotSignals(
  summary: string | null,
): AssistantSnapshotSignals {
  if (!summary) {
    return { flaggedBiomarkers: [], timelineEvents: [] };
  }
  const flaggedBiomarkers: AssistantSnapshotSignals["flaggedBiomarkers"] = [];
  const timelineEvents: AssistantSnapshotTimelineEvent[] = [];

  const biomarkerSection = extractMarkdownSection(summary, "Biomarkers");
  if (biomarkerSection) {
    const rows = parseMarkdownTable(biomarkerSection);
    for (const row of rows) {
      const flagged = row.flagged ?? row.is_flagged ?? row.flag;
      if (!isAffirmative(flagged)) {
        continue;
      }
      const biomarker =
        row.biomarker ?? row.name ?? row.marker ?? "Unknown biomarker";
      const observed = row.observed ?? "";
      const detailParts = [row.value, observed]
        .map((part) => part?.trim())
        .filter((part) => part && part.length > 0);
      flaggedBiomarkers.push({
        biomarker: biomarker.trim(),
        details: detailParts.join(" | "),
      });
    }
  }

  const timelineSection = extractMarkdownSection(summary, "Timeline");
  if (timelineSection) {
    const rows = parseMarkdownTable(timelineSection);
    for (const row of rows) {
      const eventDate = row.date ?? row.event_date ?? "";
      const title = row.title ?? "";
      if (!eventDate || !title) {
        continue;
      }
      timelineEvents.push({
        eventDate: eventDate.trim(),
        eventType: (row.type ?? row.event_type ?? "").trim() || null,
        title: title.trim(),
        description: (row.description ?? "").trim() || null,
      });
    }
  }

  return { flaggedBiomarkers, timelineEvents };
}

export function findNextTimelineEvent(
  events: AssistantSnapshotTimelineEvent[],
): AssistantSnapshotTimelineEvent | null {
  if (events.length === 0) {
    return null;
  }
  const candidates = events
    .map((event) => ({
      event,
      timestamp: Date.parse(event.eventDate),
    }))
    .filter((entry) => Number.isFinite(entry.timestamp));
  if (candidates.length === 0) {
    return null;
  }
  candidates.sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));
  const upcoming = candidates.find(
    (entry) => (entry.timestamp ?? 0) >= Date.now(),
  );
  return upcoming?.event ?? candidates[candidates.length - 1]?.event ?? null;
}

function extractMarkdownSection(
  summary: string,
  heading: string,
): string | null {
  const escapedHeading = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `(^|\\n)## ${escapedHeading}\\s*\\n+([\\s\\S]*?)(?=\\n## |$)`,
    "i",
  );
  const match = pattern.exec(summary);
  if (!match) {
    return null;
  }
  return match[2]?.trim() ?? null;
}

function parseMarkdownTable(section: string): Array<Record<string, string>> {
  const lines = section
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line.startsWith("|"));
  if (lines.length < 2) {
    return [];
  }
  const headerLine = lines[0];
  if (!headerLine) {
    return [];
  }
  const header = parseMarkdownRow(headerLine);
  const normalizedHeader = header.map((cell) => normalizeTableKey(cell));
  const dataLines = lines.slice(2); // skip header + divider
  const rows: Array<Record<string, string>> = [];
  for (const line of dataLines) {
    const cells = parseMarkdownRow(line);
    const record: Record<string, string> = {};
    normalizedHeader.forEach((key, index) => {
      if (!key) {
        return;
      }
      record[key] = cells[index]?.trim() ?? "";
    });
    rows.push(record);
  }
  return rows;
}

function parseMarkdownRow(line: string): string[] {
  return line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());
}

function normalizeTableKey(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function isAffirmative(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return (
    normalized === "yes" ||
    normalized === "true" ||
    normalized === "y" ||
    normalized === "1" ||
    normalized === "flagged" ||
    normalized.includes("⚠")
  );
}

export function slugifyId(input: string): string {
  const slug = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "item";
}
