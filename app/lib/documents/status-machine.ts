import type { documents } from "~/lib/database/schema";

export type DocumentStatus = (typeof documents.$inferSelect)["status"];

export const DOCUMENT_STATUS_TRANSITIONS = {
  pending: ["processing", "failed", "archived"],
  processing: ["ready", "manual_review", "failed", "archived"],
  ready: ["processing", "archived"],
  manual_review: ["processing", "ready", "failed", "archived"],
  failed: ["processing", "archived"],
  archived: [],
} as const satisfies Record<DocumentStatus, readonly DocumentStatus[]>;

export function canTransitionDocumentStatus(
  from: DocumentStatus,
  to: DocumentStatus,
): boolean {
  return (
    DOCUMENT_STATUS_TRANSITIONS[from] as readonly DocumentStatus[]
  ).includes(to);
}

export type DocumentStatusWrite = {
  documentId: string;
  jobId: string;
  status: Exclude<DocumentStatus, "archived">;
  expectedAttempt?: number;
  expectedStatusVersion?: number;
  now: Date;
};
