import {
  foreignKey,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { events, grants, updateAudience, updates } from "./schema";

function audience() {
  return {
    caseId: text("case_id").notNull(),
    post: text("post").notNull(),
    grant: text("grant_id").notNull(),
  };
}
export const circleStops = sqliteTable(
  "circle_stops",
  {
    id: text("id").primaryKey(),
    ...audience(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.post],
      foreignColumns: [updates.caseId, updates.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.grant],
      foreignColumns: [grants.caseId, grants.id],
    }),
    foreignKey({
      columns: [t.post, t.grant],
      foreignColumns: [updateAudience.post, updateAudience.grant],
    }).onDelete("cascade"),
    uniqueIndex("stop_once").on(t.post, t.grant),
  ],
);
export const circleRefreshes = sqliteTable(
  "circle_refreshes",
  {
    id: text("id").primaryKey(),
    ...audience(),
    due: integer("due").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.post],
      foreignColumns: [updates.caseId, updates.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.grant],
      foreignColumns: [grants.caseId, grants.id],
    }),
    uniqueIndex("circle_change").on(t.post, t.grant),
    index("circle_due").on(t.due, t.id),
  ],
);
