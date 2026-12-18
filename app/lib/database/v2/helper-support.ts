import {
  foreignKey,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { events, grants } from "./schema";

const authored = () => ({
  id: text("id").primaryKey(),
  caseId: text("case_id").notNull(),
  grant: text("grant_id").notNull(),
});
export const supportChoices = sqliteTable(
  "support_choices",
  {
    ...authored(),
    enabled: integer("enabled").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.grant],
      foreignColumns: [grants.caseId, grants.id],
    }),
    uniqueIndex("choice_case").on(t.caseId, t.id),
    index("choice_grant").on(t.grant),
  ],
);
export const helperRequests = sqliteTable(
  "helper_requests",
  {
    ...authored(),
    body: text("body").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.grant],
      foreignColumns: [grants.caseId, grants.id],
    }),
    uniqueIndex("helper_request_case").on(t.caseId, t.id),
    index("helper_request_grant").on(t.grant),
  ],
);
export const helperAudience = sqliteTable(
  "helper_audience",
  {
    caseId: text("case_id").notNull(),
    request: text("request").notNull(),
    choice: text("choice").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.request],
      foreignColumns: [helperRequests.caseId, helperRequests.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.choice],
      foreignColumns: [supportChoices.caseId, supportChoices.id],
    }),
    uniqueIndex("helper_target").on(t.request, t.choice),
    index("helper_incoming").on(t.choice),
  ],
);
