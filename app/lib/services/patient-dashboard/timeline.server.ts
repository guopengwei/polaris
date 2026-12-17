import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { timelineEvents } from "~/lib/database/schema";
import type { LanguageCode } from "~/lib/i18n/types";
import { createLogger } from "~/lib/observability/logger";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import { acceptedTimelineSource } from "~/lib/services/patient-context-eligibility";
import { getTimelineDisplayText } from "./timeline-language";
import { buildPatientDateDisplay, type PatientTimelineEvent } from "./types";

const logger = createLogger("timeline");

export async function getPatientTimeline(
  patientId: string,
  {
    limit = 50,
    language = "en",
  }: { limit?: number; language?: LanguageCode } = {},
): Promise<PatientTimelineEvent[]> {
  const rows = await db.query.timelineEvents.findMany({
    where: and(
      eq(timelineEvents.patientId, patientId),
      acceptedTimelineSource(patientId),
    ),
    orderBy: (event, { asc: orderAsc, desc: orderDesc }) => [
      orderAsc(sql<number>`
        CASE
          WHEN ${event.eventDateSource} = 'upload_date'
            AND ${event.eventDateConfidence} = 'low'
          THEN 1
          ELSE 0
        END
      `),
      orderDesc(event.eventDate),
      orderDesc(event.createdAt),
    ],
    limit,
  });

  return rows.map((row) => ({
    id: row.id,
    eventType: row.eventType,
    eventDate: row.eventDate,
    ...buildPatientDateDisplay({
      storedDate: row.eventDate,
      source: row.eventDateSource,
      confidence: row.eventDateConfidence,
      note: row.eventDateNote,
    }),
    ...getTimelineDisplayText(row, language),
    documentId: row.documentId,
  }));
}

export async function createTimelineEvent(params: {
  patientId: string;
  eventType: string;
  eventDate: Date;
  title: string;
  description: string;
}): Promise<PatientTimelineEvent> {
  const { patientId, eventType, eventDate, title, description } = params;

  const now = new Date();
  const entryId = crypto.randomUUID();
  const eventDateKey = eventDate.toISOString().slice(0, 10);

  await db.insert(timelineEvents).values({
    id: entryId,
    patientId,
    eventType,
    eventDate: eventDateKey,
    title,
    description,
    documentId: null,
    sourceJobId: null,
    metadata: null,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after timeline event",
      {
        patientId,
        timelineEventId: entryId,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }

  return {
    id: entryId,
    eventType,
    eventDate: eventDateKey,
    ...buildPatientDateDisplay({
      storedDate: eventDateKey,
      source: "legacy_unknown",
      confidence: "unknown",
      note: null,
    }),
    title,
    description,
    documentId: null,
  };
}

export async function deleteTimelineEvent(
  id: string,
  patientId: string,
): Promise<void> {
  await db
    .delete(timelineEvents)
    .where(
      and(
        eq(timelineEvents.id, id),
        eq(timelineEvents.patientId, patientId),
        isNull(timelineEvents.documentId),
      ),
    );

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after timeline event deletion",
      {
        patientId,
        timelineEventId: id,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }
}
