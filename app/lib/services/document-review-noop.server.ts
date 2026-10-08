import { and, eq, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { documents, patientResolutionCommands } from "~/lib/database/schema";
import { normaliseText } from "~/lib/documents/chunking";
import type { DocumentReviewFacts } from "~/lib/documents/review-facts";
import {
  appendResolutionPhase,
  type ResolutionCommand,
} from "./patient-action-commands.server";

export async function applyUnchangedDocumentReview(input: {
  command: ResolutionCommand;
  document: typeof documents.$inferSelect;
  markdown: string;
  facts: DocumentReviewFacts;
}) {
  if (
    input.document.status !== "ready" ||
    !input.document.lastResolutionCommandId
  )
    return false;
  if (
    input.document.lastResolutionCommandId === input.command.id &&
    input.document.statusVersion === input.command.sourceRevision + 1
  )
    return true;
  const previous = await db.query.patientResolutionCommands.findFirst({
    where: and(
      eq(patientResolutionCommands.id, input.document.lastResolutionCommandId),
      eq(patientResolutionCommands.patientId, input.command.patientId),
      eq(patientResolutionCommands.actorId, input.command.actorId),
      eq(
        patientResolutionCommands.reviewerAuthority,
        input.command.reviewerAuthority,
      ),
    ),
  });
  if (!previous) return false;
  const decision = JSON.parse(previous.decision) as {
    type?: string;
    markdown?: string;
    facts?: DocumentReviewFacts;
  };
  if (
    decision.type !== "document" ||
    !decision.facts ||
    normaliseText(decision.markdown ?? "") !== normaliseText(input.markdown)
  )
    return false;
  const facts = {
    ...input.facts,
    labResults: input.facts.labResults ?? decision.facts.labResults,
    timelineEvents: input.facts.timelineEvents ?? decision.facts.timelineEvents,
  };
  if (
    JSON.stringify(facts) !==
    JSON.stringify({
      ...decision.facts,
      labResults: decision.facts.labResults,
      timelineEvents: decision.facts.timelineEvents,
    })
  )
    return false;
  const [updated] = await db
    .update(documents)
    .set({
      lastResolutionCommandId: input.command.id,
      statusVersion: sql`${documents.statusVersion} + 1`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(documents.id, input.document.id),
        eq(documents.patientId, input.command.patientId),
        eq(documents.statusVersion, input.command.sourceRevision),
        eq(documents.lastResolutionCommandId, previous.id),
      ),
    )
    .returning({ id: documents.id });
  if (!updated) return false;
  await appendResolutionPhase(input.command.id, "document_ready");
  return true;
}
