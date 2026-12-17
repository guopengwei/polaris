import { z } from "zod/v3";
import type { StructuredExtractionResult } from "./structured-extraction";

const fact = z.string().trim().min(1).max(1000);
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/u)
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  });
export const clinicalReviewDateSchema = date;
const optionalDate = z.union([date, z.literal("")]);
const rowId = z.string().min(1).max(256);
const identity = {
  reviewId: rowId.optional(),
  dateConfirmed: z.boolean().optional(),
};
export const documentReviewFactsSchema = z.object({
  diagnoses: z.array(fact).max(100),
  treatments: z.array(fact).max(100),
  medications: z.array(fact).max(100),
  documentDate: date.nullable().default(null),
  // In patch mode absence means retain. Deletion is explicit, including a full clear.
  removedLabIds: z.array(rowId).max(1000).optional(),
  removedEventIds: z.array(rowId).max(1000).optional(),
  excludedLabOccurrences: z.array(rowId).max(1000).optional(),
  sourceJobId: rowId.nullable().optional(),
  timelineEvents: z
    .array(
      z.object({
        ...identity,
        eventType: z.enum([
          "diagnosis",
          "treatment",
          "test",
          "scan",
          "consultation",
          "surgery",
          "medication",
        ]),
        eventDate: optionalDate,
        title: fact,
        description: z.string().max(10000),
      }),
    )
    .max(100)
    .optional(),
  labResults: z
    .array(
      z.discriminatedUnion("type", [
        z.object({
          ...identity,
          type: z.literal("numeric"),
          name: fact,
          value: z.number().finite(),
          unit: z.string().trim().min(1).max(100),
          referenceMin: z.number().finite().optional(),
          referenceMax: z.number().finite().optional(),
          observedAt: optionalDate,
        }),
        z.object({
          ...identity,
          type: z.literal("qualitative"),
          unit: z.string().trim().max(100).optional(),
          name: fact,
          value: fact,
          observedAt: optionalDate,
        }),
      ]),
    )
    .max(100)
    .optional(),
});
export type DocumentReviewFacts = z.infer<typeof documentReviewFactsSchema>;
export function toConfirmedStructuredFacts(
  input: DocumentReviewFacts,
): StructuredExtractionResult {
  const facts = documentReviewFactsSchema.parse(input);
  return {
    entities: {
      diagnoses: facts.diagnoses,
      treatments: facts.treatments,
      medications: facts.medications,
    },
    clinicalImplications: null,
    documentDate: facts.documentDate,
    documentDateSource: facts.documentDate ? "manual" : null,
    documentDateConfidence: facts.documentDate ? "high" : null,
    timelineEvents: (facts.timelineEvents ?? []).map((event) => ({
      ...event,
      eventDateSource: event.dateConfirmed ? "manual" : "legacy_unknown",
      eventDateConfidence:
        event.eventDate && event.dateConfirmed ? "high" : "unknown",
    })),
    labResults: (facts.labResults ?? []).map((result) => ({
      ...result,
      observedAtSource: result.dateConfirmed ? "manual" : "legacy_unknown",
      observedAtConfidence:
        result.observedAt && result.dateConfirmed ? "high" : "unknown",
    })),
    biomarkers: [],
    dateReview: {
      omittedLabResultsMissingDate: 0,
      omittedTimelineEventsMissingDate: 0,
    },
  };
}
