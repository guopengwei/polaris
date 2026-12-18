import {
  foreignKey,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { cases, events, invitations } from "./schema";

export const invitationClosures = sqliteTable(
  "invitation_closures",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id")
      .references(() => cases.id)
      .notNull(),
    invitation: text("invitation").notNull().unique(),
    originalExpiry: integer("original_expiry").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.invitation],
      foreignColumns: [invitations.caseId, invitations.id],
    }),
  ],
);
