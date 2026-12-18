import {
  foreignKey,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { events, user } from "./schema";

export const recoveryOperators = sqliteTable("recovery_operators", {
  actor: text("actor")
    .primaryKey()
    .references(() => user.id),
  revoked: integer("revoked"),
});

// Keep only opaque references to audit events. Account erasure removes
// the guide content and runs without losing the authorization history.
export const recoveryRequests = sqliteTable(
  "recovery_requests",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id").notNull(),
    operator: text("operator")
      .notNull()
      .references(() => recoveryOperators.actor),
    original: text("original").notNull(),
    revision: integer("revision").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.original],
      foreignColumns: [events.caseId, events.id],
    }),
    uniqueIndex("recovery_case").on(t.caseId, t.id),
    index("recovery_run").on(t.original),
    index("recovery_queue").on(t.operator, t.id),
  ],
);

export const recoveryActions = sqliteTable(
  "recovery_actions",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id").notNull(),
    ticket: text("ticket").notNull().unique(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.ticket],
      foreignColumns: [recoveryRequests.caseId, recoveryRequests.id],
    }),
  ],
);
