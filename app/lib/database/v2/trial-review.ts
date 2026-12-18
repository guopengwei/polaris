import {
  foreignKey,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { events, grants, snapshots } from "./schema";

// Offline assessments live under a separate namespace. They cannot satisfy
// an AI run, appear in the distribution views or settle a reservation.
export const trialReviews = sqliteTable(
  "trial_reviews",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id").notNull(),
    snapshot: text("snapshot").notNull(),
    grant: text("grant_id").notNull(),
    registry: text("registry").notNull(),
    assignments: text("assignments").notNull(),
    digest: text("digest").notNull(),
    objectKey: text("object_key").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.snapshot],
      foreignColumns: [snapshots.caseId, snapshots.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.grant],
      foreignColumns: [grants.caseId, grants.id],
    }),
    uniqueIndex("trial_review_case").on(t.caseId, t.id),
    uniqueIndex("trial_review_package").on(t.caseId, t.grant, t.digest),
  ],
);
export const trialDispositions = sqliteTable(
  "trial_dispositions",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id").notNull(),
    review: text("review").notNull(),
    prior: text("prior"),
    ordinal: integer("ordinal").notNull(),
    code: text("code").notNull(),
    reason: text("reason").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.review],
      foreignColumns: [trialReviews.caseId, trialReviews.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.review, t.prior],
      foreignColumns: [t.caseId, t.review, t.id],
    }),
    uniqueIndex("trial_decision_case").on(t.caseId, t.review, t.id),
    uniqueIndex("trial_decision_order").on(t.review, t.ordinal),
    uniqueIndex("trial_decision_successor").on(t.review, t.prior),
  ],
);
