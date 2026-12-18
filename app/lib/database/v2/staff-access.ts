import { sql } from "drizzle-orm";
import { check, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { credentials, grants } from "./schema";

// Access ends are separate from patient-authored removals. A review can
// affect several cases. Keep the credential and case history intact.
export const staffGrantClosures = sqliteTable(
  "staff_grant_closures",
  {
    grant: text("grant_id")
      .primaryKey()
      .references(() => grants.id),
    review: text("review").references(() => credentials.id),
    reason: text("reason").notNull(),
    recorded: integer("recorded").notNull(),
  },
  (t) => [
    check(
      "staff_end_reason",
      sql`(${t.reason}='identity' AND ${t.review} IS NULL) OR (${t.reason} IN ('withdrawn','expired') AND ${t.review} IS NOT NULL)`,
    ),
  ],
);
