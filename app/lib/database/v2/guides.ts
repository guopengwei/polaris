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
import { cases, credentials, events, grants, snapshots, user } from "./schema";

const id = () => text("id").primaryKey();
const caseId = () =>
  text("case_id")
    .references(() => cases.id)
    .notNull();

export const runs = sqliteTable(
  "ai_runs",
  {
    id: id(),
    caseId: caseId(),
    snapshot: text("snapshot").notNull(),
    payer: text("payer")
      .notNull()
      .references(() => user.id),
    language: text("language").notNull(),
    policy: text("policy").notNull(),
    contract: text("contract").notNull().default("fixture-guide-v1"),
    audience: text("audience").notNull().default("private_patient"),
    model: text("model").notNull().default("local-verbatim"),
    prompt: text("prompt").notNull().default("none"),
    release: text("release").notNull().default("fixture-v1"),
    price: integer("price").notNull(),
    generation: integer("generation").notNull(),
    repairCount: integer("repair_count").notNull().default(0),
    state: text("state").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.snapshot],
      foreignColumns: [snapshots.caseId, snapshots.id],
    }),
    index("pending_runs").on(t.state, t.id),
  ],
);
export const guideDeadlines = sqliteTable(
  "guide_deadlines",
  {
    run: text("run")
      .primaryKey()
      .references(() => runs.id, { onDelete: "cascade" }),
    deadline: integer("deadline").notNull(),
    timedOut: integer("timed_out"),
  },
  (t) => [index("guide_due").on(t.deadline, t.run)],
);
export const ledger = sqliteTable(
  "credit_ledger",
  {
    id: id(),
    payer: text("payer")
      .notNull()
      .references(() => user.id),
    amount: integer("amount").notNull(),
    effect: text("effect").unique().notNull(),
    recorded: integer("recorded").notNull(),
  },
  (t) => [index("ledger_payer").on(t.payer)],
);
export const outputs = sqliteTable("ai_artifacts", {
  id: id(),
  run: text("run")
    .notNull()
    .unique()
    .references(() => runs.id),
  citations: text("citations", { mode: "json" }).notNull(),
  payloadKey: text("payload_key"),
  payloadDigest: text("payload_digest"),
  published: integer("published").notNull(),
});
export const pdfs = sqliteTable("artifact_pdfs", {
  artifact: text("artifact")
    .primaryKey()
    .references(() => outputs.id),
  state: text("state").notNull(),
  repairCount: integer("repair_count").notNull().default(0),
  timedOut: integer("timed_out"),
  objectKey: text("object_key"),
  digest: text("digest"),
});

export const recoveries = sqliteTable("guide_recoveries", {
  id: id().references(() => runs.id),
  original: text("original")
    .notNull()
    .unique()
    .references(() => runs.id),
});

export const guideTranslations = sqliteTable(
  "guide_translations",
  {
    id: id(),
    caseId: caseId(),
    artifact: text("artifact")
      .notNull()
      .references(() => outputs.id, { onDelete: "cascade" }),
    revision: integer("revision").notNull(),
    requested: text("requested").notNull(),
    repairCount: integer("repair_count").notNull().default(0),
    timedOut: integer("timed_out"),
    effective: text("effective"),
    source: text("source"),
    reason: text("reason"),
    model: text("model").notNull(),
    version: text("version").notNull(),
    state: text("state").notNull(),
    lines: text("lines", { mode: "json" }),
    generated: integer("generated"),
    review: text("review").unique(),
  },
  (t) => [
    uniqueIndex("translation_language").on(t.artifact, t.requested),
    index("translation_work").on(t.state, t.id),
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.review],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.revision],
      foreignColumns: [snapshots.caseId, snapshots.revision],
    }),
    check(
      "translation_state",
      sql`${t.state} IN ('pending','ready','fallback','failed','superseded')`,
    ),
  ],
);

export const purchases = sqliteTable(
  "fixture_purchases",
  {
    id: id(),
    payer: text("payer")
      .notNull()
      .references(() => user.id),
    request: text("request").notNull(),
    payment: text("payment").notNull().unique(),
    cents: integer("cents").notNull(),
    credits: integer("credits").notNull(),
  },
  (t) => [uniqueIndex("fixture_request").on(t.payer, t.request)],
);
export const payments = sqliteTable(
  "fixture_payment_events",
  {
    id: id(),
    payment: text("payment")
      .notNull()
      .references(() => purchases.payment),
    state: text("state").notNull(),
    recorded: integer("recorded").notNull(),
    bodyDigest: text("body_digest"),
  },
  (t) => [index("payment_status").on(t.payment, t.state)],
);

// A reviewed projection binds every citation to its original assignment.
// The private run, payload and all derivatives keep their original audience.
export const guideShares = sqliteTable(
  "guide_shares",
  {
    id: id(),
    caseId: caseId(),
    artifact: text("artifact")
      .notNull()
      .references(() => outputs.id, { onDelete: "cascade" }),
    grant: text("grant_id").notNull(),
    credential: text("credential")
      .notNull()
      .references(() => credentials.id),
    assignments: text("assignments", { mode: "json" }).notNull(),
    previous: text("previous"),
    stopped: text("stopped").unique(),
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
    foreignKey({
      columns: [t.caseId, t.previous],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.stopped],
      foreignColumns: [events.caseId, events.id],
    }),
    index("guide_by_recipient").on(t.caseId, t.grant, t.credential, t.artifact),
    check(
      "guide_assignments",
      sql`json_type(${t.assignments})='array' AND json_array_length(${t.assignments})>0`,
    ),
  ],
);
