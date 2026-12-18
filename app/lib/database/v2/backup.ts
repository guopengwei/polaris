import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { credentials, escalations, events, grants } from "./schema";

// A patient may name a replacement for one revision. The offer itself
// does not constitute acceptance and never contains a clinical handoff.
export const backupRequests = sqliteTable(
  "backup_requests",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id").notNull(),
    item: text("item").notNull(),
    revision: integer("revision").notNull(),
    grantId: text("grant_id").notNull(),
    credential: text("credential")
      .notNull()
      .references(() => credentials.id),
    previousOwner: text("previous_owner").notNull(),
    previousCredential: text("previous_credential")
      .notNull()
      .references(() => credentials.id),
    accepted: text("accepted"),
    cancelled: text("cancelled"),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.item],
      foreignColumns: [escalations.caseId, escalations.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.grantId],
      foreignColumns: [grants.caseId, grants.id],
    }),
    foreignKey({
      columns: [t.caseId, t.previousOwner],
      foreignColumns: [grants.caseId, grants.id],
    }),
    foreignKey({
      columns: [t.caseId, t.accepted],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.cancelled],
      foreignColumns: [events.caseId, events.id],
    }),
    uniqueIndex("backup_item_revision").on(t.item, t.revision),
    index("backup_recipient").on(t.grantId, t.item),
    check(
      "single_backup_outcome",
      sql`${t.accepted} IS NULL OR ${t.cancelled} IS NULL`,
    ),
    check("different_backup", sql`${t.grantId}<>${t.previousOwner}`),
  ],
);
