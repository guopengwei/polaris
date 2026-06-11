import { sql } from "drizzle-orm";

import { documents } from "~/lib/database/schema";
import type { DocumentStatus } from "~/lib/documents/status-machine";

export function createVersionedDocumentStatusUpdate(
  status: Exclude<DocumentStatus, "archived">,
  now: Date,
) {
  return {
    status,
    statusVersion: sql`${documents.statusVersion} + 1`,
    updatedAt: now,
  };
}
