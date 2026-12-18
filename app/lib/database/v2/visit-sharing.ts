import {
  foreignKey,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { planEntries, tasks, updates } from "./schema";

// The patient can follow the link back to the private visit. Circle
// and task readers are authorized through the individual copies only.
export const visitShares = sqliteTable(
  "visit_shares",
  {
    post: text("post").primaryKey(),
    caseId: text("case_id").notNull(),
    visit: text("visit").notNull().unique(),
    taskCount: integer("task_count").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.post],
      foreignColumns: [updates.caseId, updates.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.visit],
      foreignColumns: [planEntries.caseId, planEntries.id],
    }).onDelete("cascade"),
    uniqueIndex("visit_share_case").on(t.caseId, t.post),
  ],
);
export const visitTasks = sqliteTable(
  "visit_tasks",
  {
    task: text("task").primaryKey(),
    post: text("post").notNull(),
    caseId: text("case_id").notNull(),
    position: integer("position").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.task],
      foreignColumns: [tasks.caseId, tasks.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.post],
      foreignColumns: [visitShares.caseId, visitShares.post],
    }).onDelete("cascade"),
    uniqueIndex("visit_task_position").on(t.post, t.position),
  ],
);

// Private provenance. A Circle reader receives the reviewed copy alone.
export const questionCopies = sqliteTable(
  "question_copies",
  {
    post: text("post").primaryKey(),
    caseId: text("case_id").notNull(),
    question: text("question").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.post],
      foreignColumns: [updates.caseId, updates.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.question],
      foreignColumns: [planEntries.caseId, planEntries.id],
    }).onDelete("cascade"),
  ],
);
