import { sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  check,
  foreignKey,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { cases, decisions, documents, snapshots } from "./schema";

const timestamp = (name: string) =>
  integer(name).notNull().default(sql`(unixepoch())`);
const base = () => ({
  id: text("id").primaryKey().notNull(),
  caseId: text("case_id")
    .notNull()
    .references(() => cases.id),
  created: timestamp("created"),
  requestKey: text("request_key"),
  digest: text("digest"),
});
const sourced = () => ({
  ...base(),
  origin: text("origin").notNull(),
  date: text("date"),
  document: text("document"),
  decision: text("decision"),
  revision: integer("revision"),
  quote: text("quote"),
  start: integer("start"),
  end: integer("end"),
  version: text("version"),
  removedAt: integer("removed_at"),
});
type Columns<K extends string> = Record<K, AnySQLiteColumn>;
function keyed(prefix: string, t: Columns<"caseId" | "requestKey">) {
  return [
    uniqueIndex(`${prefix}_key`).on(t.caseId, t.requestKey),
    check(
      `${prefix}_request`,
      sql`(request_key IS NULL AND digest IS NULL) OR (request_key IS NOT NULL AND length(request_key) BETWEEN 1 AND 80 AND digest IS NOT NULL AND length(digest)=64)`,
    ),
  ];
}
function evidence(
  prefix: string,
  t: Columns<"caseId" | "requestKey" | "document" | "decision" | "date">,
) {
  return [
    ...keyed(prefix, t),
    foreignKey({
      columns: [t.caseId, t.document],
      foreignColumns: [documents.caseId, documents.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.decision],
      foreignColumns: [decisions.caseId, decisions.id],
    }).onDelete("cascade"),
    index(`${prefix}_date`).on(t.caseId, t.date),
    index(`${prefix}_decision`).on(t.caseId, t.decision),
    check(
      `${prefix}_day`,
      sql`date IS NULL OR (length(date)=10 AND date(date,'+0 days') IS date)`,
    ),
    check(
      `${prefix}_source`,
      sql`(origin='manual' AND date IS NOT NULL AND request_key IS NOT NULL AND document IS NULL AND decision IS NULL AND revision IS NULL AND quote IS NULL AND start IS NULL AND end IS NULL AND version IS NULL)
 OR (origin='gemini' AND removed_at IS NULL AND request_key IS NULL AND document IS NOT NULL AND decision IS NOT NULL AND revision IS NOT NULL AND revision>0 AND quote IS NOT NULL AND length(quote) BETWEEN 1 AND 2000 AND start IS NOT NULL AND start>=0 AND end IS NOT NULL AND end=start+length(quote) AND version IS NOT NULL)`,
    ),
  ];
}
export const readings = sqliteTable(
  "clinical_lab_readings",
  {
    ...sourced(),
    name: text("name").notNull(),
    normalized: text("normalized").notNull(),
    panel: text("panel"),
    kind: text("kind").notNull(),
    token: text("token").notNull(),
    value: real("value"),
    comparator: text("comparator"),
    unit: text("unit"),
    flag: text("flag"),
    low: real("low"),
    high: real("high"),
    uncertain: integer("uncertain").notNull().default(0),
  },
  (t) => [
    ...evidence("reading", t),
    check(
      "printed_lab",
      sql`length(name) BETWEEN 1 AND 120 AND length(normalized)>0 AND length(token) BETWEEN 1 AND 240 AND uncertain IN (0,1) AND (panel IS NULL OR length(panel)<=120) AND (flag IS NULL OR length(flag)<=20) AND (low IS NULL OR high IS NULL OR low<=high)
 AND ((kind='qualitative' AND value IS NULL AND unit IS NULL AND comparator IS NULL AND low IS NULL AND high IS NULL)
 OR (typeof(value) IN ('integer','real') AND unit IS NOT NULL AND length(unit) BETWEEN 1 AND 60 AND ((kind='numeric' AND comparator IS NULL) OR (kind='bound' AND comparator IS NOT NULL AND comparator IN ('<','>','<=','>=','≤','≥')))))`,
    ),
  ],
);
export const timelineEvents = sqliteTable(
  "clinical_timeline_events",
  {
    ...sourced(),
    type: text("type").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
  },
  (t) => [
    ...evidence("timeline", t),
    check(
      "milestone",
      sql`type IN ('milestone','diagnosis','surgery','treatment','imaging','pathology','consultation','lab') AND length(title) BETWEEN 1 AND 180 AND length(description)<=1200`,
    ),
  ],
);
function pinned(
  prefix: string,
  t: Columns<"caseId" | "requestKey" | "snapshot">,
) {
  return [
    ...keyed(prefix, t),
    check(`${prefix}_create`, sql`request_key IS NOT NULL`),
    foreignKey({
      columns: [t.caseId, t.snapshot],
      foreignColumns: [snapshots.caseId, snapshots.id],
    }).onDelete("cascade"),
  ];
}
export const searches = sqliteTable(
  "clinical_trial_searches",
  {
    ...base(),
    snapshot: text("snapshot"),
    query: text("query").notNull(),
    studies: text("studies").notNull(),
    returned: integer("returned").notNull(),
    more: integer("more").notNull(),
    assessments: text("assessments").notNull().default("{}"),
  },
  (t) => [
    ...pinned("search", t),
    index("search_history").on(t.caseId, t.created, t.id),
    check(
      "registry_page",
      sql`json_type(query)='object' AND json_type(studies)='array' AND returned BETWEEN 0 AND 12 AND json_array_length(studies)=returned AND more IN (0,1) AND length(cast(studies AS blob))<=524288 AND json_type(assessments)='object' AND length(cast(assessments AS blob))<=262144`,
    ),
  ],
);
export const assistantThreads = sqliteTable(
  "record_assistant_threads",
  {
    ...base(),
    snapshot: text("snapshot").notNull(),
    decisions: text("decisions").notNull(),
    title: text("title"),
    language: text("language").notNull(),
    revision: integer("revision").notNull().default(0),
    updated: timestamp("updated"),
  },
  (t) => [
    ...pinned("assistant", t),
    uniqueIndex("assistant_case").on(t.caseId, t.id),
    index("assistant_history").on(t.caseId, t.updated, t.id),
    check(
      "thread_selection",
      sql`json_type(decisions)='array' AND json_array_length(decisions) BETWEEN 1 AND 8 AND (title IS NULL OR length(title) BETWEEN 1 AND 120) AND language IN ('en','zh','ar') AND revision>=0`,
    ),
  ],
);
export const assistantMessages = sqliteTable(
  "record_assistant_messages",
  {
    ...base(),
    thread: text("thread").notNull(),
    ordinal: integer("ordinal").notNull(),
    role: text("role").notNull(),
    content: text("content").notNull(),
    language: text("language").notNull(),
    citations: text("citations").notNull(),
    questions: text("questions").notNull(),
    acute: integer("acute_risk").notNull(),
  },
  (t) => [
    ...keyed("turn", t),
    foreignKey({
      columns: [t.caseId, t.thread],
      foreignColumns: [assistantThreads.caseId, assistantThreads.id],
    }).onDelete("cascade"),
    uniqueIndex("turn_order").on(t.thread, t.ordinal),
    check(
      "turn_payload",
      sql`ordinal>=0 AND ((role='user' AND ordinal%2=0 AND request_key IS NOT NULL AND length(content)<=1500) OR (role='assistant' AND ordinal%2=1 AND request_key IS NULL)) AND length(content) BETWEEN 1 AND 4000 AND language IN ('en','zh','ar') AND json_type(citations)='array' AND json_array_length(citations)<=8 AND json_type(questions)='array' AND json_array_length(questions)<=3 AND acute_risk IN (0,1)`,
    ),
  ],
);
