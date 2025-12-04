import { eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import type * as schema from "~/lib/database/schema";
import {
  biomarkerResults,
  documentEntities,
  timelineEvents,
} from "~/lib/database/schema";
import type { StructuredExtractionResult } from "~/lib/documents/structured-extraction";

type PolarisDb = DrizzleD1Database<typeof schema>;

type PersistLogger = {
  info?: (message: string, meta?: Record<string, unknown>) => void;
  error?: (message: string, meta?: Record<string, unknown>) => void;
};

export class StructuredPersistenceError extends Error {
  status?: number;
  code?: string;

  constructor(
    message: string,
    options: { cause?: unknown; status?: number; code?: string } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "StructuredPersistenceError";
    this.status = options.status;
    this.code = options.code;
  }
}

type PersistStructuredDataOptions = {
  db: PolarisDb;
  documentId: string;
  patientId: string;
  jobId: string;
  structured: StructuredExtractionResult;
  logger?: PersistLogger;
};

export async function persistStructuredData({
  db,
  documentId,
  patientId,
  jobId,
  structured,
  logger,
}: PersistStructuredDataOptions) {
  const now = new Date();
  const metadata = JSON.stringify({ source: "structured_extraction" });

  const timelineRows =
    structured.timelineEvents.length > 0
      ? structured.timelineEvents.map((event) => ({
          id: crypto.randomUUID(),
          patientId,
          documentId,
          sourceJobId: jobId,
          eventType: event.eventType,
          eventDate: event.eventDate,
          title: event.title,
          description: event.description ?? "",
          metadata,
          createdAt: now,
          updatedAt: now,
        }))
      : [];

  const biomarkerRows =
    structured.biomarkers.length > 0
      ? structured.biomarkers.map((biomarker) => {
          const base = {
            id: crypto.randomUUID(),
            patientId,
            documentId,
            sourceJobId: jobId,
            biomarker: biomarker.name,
            referenceMin: null,
            referenceMax: null,
            isFlagged: false,
            observedAt: biomarker.observedAt,
            createdAt: now,
            updatedAt: now,
          };
          if (biomarker.type === "numeric") {
            return {
              ...base,
              resultType: "numeric" as const,
              value: biomarker.value,
              stringValue: null,
              unit: biomarker.unit ?? "",
            };
          }
          return {
            ...base,
            resultType: "qualitative" as const,
            value: null,
            stringValue: biomarker.value,
            unit: "",
          };
        })
      : [];

  const entityRows = [
    ...structured.entities.diagnoses.map((value) => ({
      entityType: "diagnosis",
      value,
    })),
    ...structured.entities.treatments.map((value) => ({
      entityType: "treatment",
      value,
    })),
    ...structured.entities.medications.map((value) => ({
      entityType: "medication",
      value,
    })),
  ].map((entity) => ({
    id: crypto.randomUUID(),
    documentId,
    patientId,
    jobId,
    entityType: entity.entityType,
    value: entity.value,
    confidence: null,
    metadata,
    createdAt: now,
    updatedAt: now,
  }));

  const persistRows = async (client: Pick<PolarisDb, "delete" | "insert">) => {
    await client
      .delete(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));

    if (timelineRows.length > 0) {
      await client.insert(timelineEvents).values(timelineRows);
    }

    await client
      .delete(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));

    if (biomarkerRows.length > 0) {
      const BATCH_SIZE = 2;
      for (
        let offset = 0;
        offset < biomarkerRows.length;
        offset += BATCH_SIZE
      ) {
        const chunk = biomarkerRows.slice(offset, offset + BATCH_SIZE);
        try {
          await client.insert(biomarkerResults).values(chunk);
        } catch (error) {
          const failure =
            error instanceof Error ? error : new Error(String(error));
          const causeMessage = describeCause(failure);
          const constraintViolation =
            causeMessage?.toLowerCase().includes("constraint") ?? false;
          logger?.error?.("Failed to persist biomarker results", {
            error: failure.message,
            cause: causeMessage,
            biomarkerCount: biomarkerRows.length,
            chunkSize: chunk.length,
            chunkOffset: offset,
            documentId,
            jobId,
          });
          throw new StructuredPersistenceError(
            "Failed to persist biomarker results",
            {
              cause: failure,
              status: constraintViolation ? 400 : 500,
              code: "biomarker_persistence_failed",
            },
          );
        }
      }
    }

    await client
      .delete(documentEntities)
      .where(eq(documentEntities.documentId, documentId));

    if (entityRows.length > 0) {
      const BATCH_SIZE = 8;
      for (let offset = 0; offset < entityRows.length; offset += BATCH_SIZE) {
        const chunk = entityRows.slice(offset, offset + BATCH_SIZE);
        try {
          await client.insert(documentEntities).values(chunk);
        } catch (error) {
          const failure =
            error instanceof Error ? error : new Error(String(error));
          const causeMessage = describeCause(failure);
          const constraintViolation =
            causeMessage?.toLowerCase().includes("constraint") ?? false;
          logger?.error?.("Failed to persist document entities", {
            error: failure.message,
            cause: causeMessage,
            entityCount: entityRows.length,
            chunkSize: chunk.length,
            chunkOffset: offset,
            documentId,
            jobId,
          });
          throw new StructuredPersistenceError(
            "Failed to persist document entities",
            {
              cause: failure,
              status: constraintViolation ? 400 : 500,
              code: "entity_persistence_failed",
            },
          );
        }
      }
    }
  };

  const runWithTransaction = async () => {
    await db.transaction(async (tx) => {
      await persistRows(tx);
    });
  };

  try {
    await runWithTransaction();
  } catch (error) {
    if (isTransactionUnsupportedError(error)) {
      logger?.info?.(
        "Falling back to non-transactional structured persistence",
        {
          documentId,
          jobId,
        },
      );
      await persistRows(db);
    } else {
      throw error;
    }
  }

  logger?.info?.("Structured data persisted", {
    documentId,
    timelineEvents: structured.timelineEvents.length,
    biomarkers: structured.biomarkers.length,
    entities: entityRows.length,
  });
}

function isTransactionUnsupportedError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  const cause = describeCause(error)?.toLowerCase() ?? "";
  if (message.includes("failed query: begin")) {
    return true;
  }
  if (cause.includes("state.storage.transaction")) {
    return true;
  }
  return false;
}

function describeCause(error: Error): string | undefined {
  if (error.cause instanceof Error) {
    return error.cause.message;
  }
  if (typeof error.cause === "string") {
    return error.cause;
  }
  return undefined;
}
