import { user } from "./auth";

export { account, rateLimit, session, user, verification } from "./auth";

import { sql } from "drizzle-orm";
import { check, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const identity = sqliteTable(
  "care_space_identity",
  {
    version: text("version").primaryKey(),
  },
  (t) => [check("v2_only", sql`${t.version}='polaris-v2'`)],
);

// Local, synthetic end-to-end probe. Carries no user or clinical data.
export const probes = sqliteTable("runtime_probes", {
  id: text("id").primaryKey(),
  rendered: integer("rendered"),
  delivered: integer("delivered"),
  bytes: integer("bytes"),
  duration: integer("duration"),
});

import { foreignKey, index, uniqueIndex } from "drizzle-orm/sqlite-core";

const id = () => text("id").primaryKey();
export const cases = sqliteTable("care_cases", {
  id: id(),
  patient: text("patient")
    .notNull()
    .references(() => user.id)
    .unique(),
});
const caseId = () =>
  text("case_id")
    .references(() => cases.id)
    .notNull();
export const events = sqliteTable(
  "care_events",
  {
    id: id(),
    caseId: caseId(),
    actor: text("actor")
      .notNull()
      .references(() => user.id),
    kind: text("kind").notNull(),
    requestKey: text("request_key").notNull(),
    digest: text("digest").notNull(),
    recorded: integer("recorded").notNull().default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex("event_retry").on(t.actor, t.requestKey),
    uniqueIndex("event_case").on(t.caseId, t.id),
  ],
);
export const invitations = sqliteTable(
  "care_invitations",
  {
    id: id(),
    caseId: caseId(),
    recipient: text("recipient").notNull(),
    scope: text("scope").notNull(),
    expires: integer("expires").notNull(),
    accepted: integer("accepted"),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    uniqueIndex("invitation_case").on(t.caseId, t.id),
    index("open_invites").on(t.recipient, t.expires),
  ],
);
export const grants = sqliteTable(
  "care_grants",
  {
    id: id(),
    caseId: caseId(),
    member: text("member")
      .notNull()
      .references(() => user.id),
    invitation: text("invitation").notNull().unique(),
    scope: text("scope").notNull(),
    confirmed: integer("confirmed"),
    revoked: integer("revoked"),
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
    uniqueIndex("grant_case").on(t.caseId, t.id),
    uniqueIndex("current_grant")
      .on(t.member, t.caseId)
      .where(sql`${t.revoked} is null`),
  ],
);
export const checkins = sqliteTable(
  "symptom_checkins",
  {
    id: id(),
    caseId: caseId(),
    recorder: text("recorder")
      .notNull()
      .references(() => user.id),
    body: text("body").notNull(),
    critical: integer("critical").notNull(),
    rule: text("rule"),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    uniqueIndex("checkin_case").on(t.caseId, t.id),
  ],
);
export const receipts = sqliteTable(
  "safety_receipts",
  {
    id: id(),
    caseId: caseId(),
    urgent: integer("urgent").notNull(),
    alerted: integer("alerted").notNull(),
    version: text("version").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [checkins.caseId, checkins.id],
    }),
  ],
);
export const tasks = sqliteTable(
  "care_tasks",
  {
    id: id(),
    caseId: caseId(),
    body: text("body").notNull(),
    revision: integer("revision").notNull().default(1),
    assignee: text("assignee"),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.assignee],
      foreignColumns: [grants.caseId, grants.id],
    }),
    uniqueIndex("task_case").on(t.caseId, t.id),
  ],
);
export const audience = sqliteTable(
  "task_audience",
  {
    caseId: caseId(),
    task: text("task").notNull(),
    grantId: text("grant_id").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.task],
      foreignColumns: [tasks.caseId, tasks.id],
    }),
    foreignKey({
      columns: [t.caseId, t.grantId],
      foreignColumns: [grants.caseId, grants.id],
    }),
    uniqueIndex("task_grant").on(t.task, t.grantId),
  ],
);

export const reviewers = sqliteTable("credential_reviewers", {
  actor: text("actor")
    .primaryKey()
    .references(() => user.id),
});
export const credentials = sqliteTable(
  "credential_reviews",
  {
    id: id(),
    subject: text("subject")
      .notNull()
      .references(() => user.id),
    reviewer: text("reviewer")
      .notNull()
      .references(() => user.id),
    scope: text("scope").notNull(),
    approved: integer("approved").notNull(),
    expires: integer("expires").notNull(),
    recorded: integer("recorded").notNull(),
  },
  (t) => [index("credential_subject").on(t.subject, t.scope, t.recorded)],
);
export const escalations = sqliteTable(
  "care_escalations",
  {
    id: id(),
    caseId: caseId(),
    owner: text("owner").notNull(),
    credential: text("credential")
      .notNull()
      .references(() => credentials.id),
    state: text("state").notNull(),
    due: integer("due").notNull(),
    coverage: text("coverage").notNull(),
    revision: integer("revision").notNull(),
    reply: text("reply"),
    changedBy: text("changed_by").references(() => user.id),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [checkins.caseId, checkins.id],
    }),
    foreignKey({
      columns: [t.caseId, t.owner],
      foreignColumns: [grants.caseId, grants.id],
    }),
    uniqueIndex("escalation_case").on(t.caseId, t.id),
    index("pending_escalations").on(t.state, t.due, t.id),
  ],
);
export const transitions = sqliteTable(
  "escalation_history",
  {
    item: text("item")
      .notNull()
      .references(() => escalations.id),
    revision: integer("revision").notNull(),
    state: text("state").notNull(),
    actor: text("actor").references(() => user.id),
    // Pre-migration transitions without a surviving assignment stay unknown.
    origin: text("origin").notNull().default("legacy"),
    owner: text("owner").references(() => grants.id),
    credential: text("credential").references(() => credentials.id),
    due: integer("due"),
    coverage: text("coverage"),
    ruleVersion: text("rule_version"),
    transferEvent: text("transfer_event").references(() => events.id),
    recorded: integer("recorded").notNull(),
  },
  (t) => [uniqueIndex("transition_revision").on(t.item, t.revision)],
);
export const intents = sqliteTable(
  "notification_intents",
  {
    id: text("id")
      .primaryKey()
      .references(() => escalations.id),
    state: text("state").notNull(),
    receipt: text("receipt"),
    due: integer("due").notNull(),
  },
  (t) => [index("due_intents").on(t.state, t.due, t.id)],
);
export const planEntries = sqliteTable(
  "plan_entries",
  {
    id: id(),
    caseId: caseId(),
    entry: text("entry", { mode: "json" }).notNull(),
    replaces: text("replaces").unique(),
  },
  (t) => [
    uniqueIndex("plan_case").on(t.caseId, t.id),
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.replaces],
      foreignColumns: [t.caseId, t.id],
    }),
  ],
);
export const lifecycle = sqliteTable("case_lifecycle", {
  caseId: text("case_id")
    .primaryKey()
    .references(() => cases.id),
  revision: integer("revision").notNull(),
  archived: integer("archived").notNull(),
});
export const documents = sqliteTable(
  "care_documents",
  {
    id: id(),
    caseId: caseId(),
    objectKey: text("object_key").notNull().unique(),
    digest: text("digest").notNull(),
    mime: text("mime").notNull(),
    status: text("status").notNull(),
    revision: integer("revision").notNull(),
    extracted: text("extracted"),
    extractionKey: text("extraction_key"),
    extractionDigest: text("extraction_digest"),
    filename: text("filename"),
    byteSize: integer("byte_size"),
    insightRun: text("insight_run"),
    photoIndex: text("photo_index"),
    ocrStarted: integer("ocr_started"),
    ocrToken: text("ocr_token"),
    repairCount: integer("repair_count").notNull().default(0),
    timedOut: integer("timed_out"),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    uniqueIndex("source_case").on(t.caseId, t.id),
  ],
);
export const decisions = sqliteTable(
  "record_decisions",
  {
    id: id(),
    caseId: caseId(),
    document: text("document").notNull(),
    revision: integer("revision").notNull(),
    date: text("report_date"),
    quote: text("quote"),
    details: text("details"),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.document],
      foreignColumns: [documents.caseId, documents.id],
    }),
    uniqueIndex("source_revision").on(t.document, t.revision),
    uniqueIndex("decision_case").on(t.caseId, t.id),
  ],
);
export const snapshots = sqliteTable(
  "patient_snapshots",
  {
    id: id(),
    caseId: caseId(),
    revision: integer("revision").notNull(),
    sources: text("sources", { mode: "json" }).notNull(),
    manifest: text("manifest"),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    uniqueIndex("snapshot_case").on(t.caseId, t.id),
    uniqueIndex("snapshot_revision").on(t.caseId, t.revision),
  ],
);

export const supportRequests = sqliteTable(
  "support_requests",
  {
    id: id(),
    caseId: caseId(),
    authorGrant: text("author_grant").notNull(),
    recipient: text("recipient")
      .notNull()
      .references(() => user.id),
    body: text("body").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.authorGrant],
      foreignColumns: [grants.caseId, grants.id],
    }),
    index("support_by_case").on(t.caseId, t.authorGrant),
  ],
);

export const transfers = sqliteTable(
  "care_transfers",
  {
    item: text("item")
      .primaryKey()
      .references(() => escalations.id),
    caseId: caseId(),
    recipient: text("recipient").notNull(),
    credential: text("credential")
      .notNull()
      .references(() => credentials.id),
    offer: text("offer").references(() => events.id),
    handoff: text("handoff"),
    accepted: text("accepted").references(() => events.id),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.recipient],
      foreignColumns: [grants.caseId, grants.id],
    }),
    index("transfer_recipient").on(t.recipient, t.item),
  ],
);

export const links = sqliteTable(
  "upload_links",
  {
    id: id(),
    caseId: caseId(),
    digest: text("digest").notNull().unique(),
    expires: integer("expires").notNull(),
    attempts: integer("attempts").notNull().default(0),
    revoked: integer("revoked"),
    document: text("document").references(() => documents.id),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    index("active_uploads").on(t.caseId, t.expires),
  ],
);

export const sourceAssignments = sqliteTable(
  "source_assignments",
  {
    id: id(),
    caseId: caseId(),
    grant: text("grant_id").notNull(),
    credential: text("credential")
      .notNull()
      .references(() => credentials.id),
    decision: text("decision").notNull(),
    inspected: text("inspected").references(() => events.id),
    attested: text("attested").references(() => events.id),
    stopped: text("stopped")
      .unique()
      .references(() => events.id),
    previous: text("previous").references(() => events.id),
    brief: text("brief"),
    reply: text("reply"),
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
      columns: [t.caseId, t.decision],
      foreignColumns: [decisions.caseId, decisions.id],
    }),
    uniqueIndex("open_source_decision")
      .on(t.decision, t.grant, t.credential)
      .where(sql`${t.stopped} IS NULL`),
  ],
);

export const helperEvents = sqliteTable(
  "helper_events",
  {
    id: id(),
    caseId: caseId(),
    grant: text("grant_id").notNull(),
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
  ],
);
export const delegations = sqliteTable(
  "care_delegations",
  {
    id: id(),
    caseId: caseId(),
    grant: text("grant_id").notNull(),
    target: text("target").notNull(),
    revision: integer("revision").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.target],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.grant],
      foreignColumns: [grants.caseId, grants.id],
    }),
    uniqueIndex("delegated_revision").on(t.grant, t.target, t.revision),
  ],
);
export const updates = sqliteTable(
  "circle_updates",
  {
    id: id(),
    caseId: caseId(),
    parent: text("parent"),
    body: text("body").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.parent],
      foreignColumns: [events.caseId, events.id],
    }),
    uniqueIndex("circle_post").on(t.caseId, t.id),
  ],
);
export const updateAudience = sqliteTable(
  "circle_audience",
  {
    caseId: caseId(),
    post: text("post").notNull(),
    grant: text("grant_id").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.post],
      foreignColumns: [updates.caseId, updates.id],
    }),
    foreignKey({
      columns: [t.caseId, t.grant],
      foreignColumns: [grants.caseId, grants.id],
    }),
    uniqueIndex("circle_readers").on(t.post, t.grant),
  ],
);

export const deliveryChoices = sqliteTable(
  "delivery_choices",
  {
    id: id(),
    actor: text("actor")
      .notNull()
      .references(() => user.id),
    address: text("address").notNull(),
    enabled: integer("enabled").notNull(),
    recorded: integer("recorded").notNull(),
  },
  (t) => [index("delivery_actor").on(t.actor, t.recorded)],
);
export const deliveryTargets = sqliteTable("delivery_targets", {
  id: id().references(() => intents.id),
  choice: text("choice")
    .notNull()
    .references(() => deliveryChoices.id),
  grant: text("grant_id")
    .notNull()
    .references(() => grants.id),
  revision: integer("revision").notNull(),
});
export const caseErasure = sqliteTable("case_erasure", {
  caseId: caseId().primaryKey(),
  actor: text("actor")
    .notNull()
    .references(() => user.id),
  requested: integer("requested").notNull(),
  state: text("state").notNull(),
  verified: integer("verified"),
  manifestVersion: integer("manifest_version").notNull().default(0),
  verifiedObjects: integer("verified_objects"),
  manifestDigest: text("manifest_digest"),
});
export const objectWrites = sqliteTable(
  "case_object_writes",
  {
    id: id(),
    caseId: caseId(),
    objectKey: text("object_key").notNull(),
    started: integer("started").notNull(),
  },
  (t) => [index("object_writes_by_case").on(t.caseId, t.started)],
);
export const erasureManifest = sqliteTable(
  "erasure_manifest",
  {
    objectKey: text("object_key").primaryKey(),
    caseId: caseId(),
    removed: integer("removed"),
  },
  (t) => [
    index("outstanding_objects").on(t.caseId, t.removed),
    index("erasure_by_case_key").on(t.caseId, t.objectKey),
  ],
);

export const applications = sqliteTable(
  "credential_applications",
  {
    id: id(),
    subject: text("subject")
      .notNull()
      .references(() => user.id),
    scope: text("scope").notNull(),
    recorded: integer("recorded").notNull(),
    review: text("review")
      .unique()
      .references(() => credentials.id),
  },
  (t) => [
    uniqueIndex("pending_application")
      .on(t.subject, t.scope)
      .where(sql`${t.review} IS NULL`),
  ],
);

// Preserve the exact grant order used by the original command digest.
// Zero marks a new task. Older tasks have receipts from the upgrade revision.
export const taskOrigins = sqliteTable(
  "task_origins",
  {
    task: text("task").primaryKey(),
    caseId: caseId(),
    recipients: text("recipients").notNull(),
    sinceRevision: integer("since_revision").notNull().default(0),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.task],
      foreignColumns: [tasks.caseId, tasks.id],
    }).onDelete("cascade"),
    check("task_origin_revision", sql`${t.sinceRevision}>=0`),
    check(
      "task_origin_size",
      sql`json_array_length(${t.recipients}) BETWEEN 1 AND 12`,
    ),
  ],
);

export const taskReleases = sqliteTable(
  "task_releases",
  {
    caseId: caseId(),
    task: text("task").notNull(),
    revision: integer("revision").notNull(),
    grantId: text("grant_id").notNull(),
    reason: text("reason").notNull(),
    review: text("review").references(() => credentials.id),
    replacement: text("replacement"),
    recorded: integer("recorded").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.task],
      foreignColumns: [tasks.caseId, tasks.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.grantId],
      foreignColumns: [grants.caseId, grants.id],
    }),
    foreignKey({
      columns: [t.caseId, t.replacement],
      foreignColumns: [grants.caseId, grants.id],
    }),
    uniqueIndex("task_release_revision").on(t.task, t.revision),
    check(
      "task_release_reason",
      sql`(${t.reason} IN ('identity','downgraded','revoked') AND ${t.review} IS NULL) OR (${t.reason} IN ('expired','withdrawn','renewed') AND ${t.review} IS NOT NULL)`,
    ),
    check(
      "task_replacement",
      sql`${t.replacement} IS NULL OR (${t.reason}='expired' AND ${t.replacement}<>${t.grantId})`,
    ),
  ],
);

export const taskRefreshes = sqliteTable(
  "task_refreshes",
  {
    task: text("task").primaryKey(),
    caseId: caseId(),
    id: text("id").notNull().unique(),
    due: integer("due").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.task],
      foreignColumns: [tasks.caseId, tasks.id],
    }).onDelete("cascade"),
    index("task_refresh_due").on(t.due, t.id),
  ],
);
export const roomIntents = sqliteTable(
  "room_intents",
  {
    caseId: caseId().primaryKey(),
    id: text("id").notNull().unique(),
    due: integer("due").notNull(),
  },
  (t) => [index("room_due").on(t.due, t.id)],
);

// A nomination and any transfer refer to the same case and the exact
// accepted grant. Review and termination retain separate audit identities.
export const proxyTerms = sqliteTable(
  "proxy_terms",
  {
    id: id(),
    caseId: caseId(),
    grant: text("grant_id").notNull(),
    scope: text("scope").notNull(),
    previous: text("previous"),
    verified: text("verified").unique(),
    reference: text("reference").unique(),
    expires: integer("expires").notNull(),
    ended: text("ended"),
  },
  (t) => [
    uniqueIndex("term_case").on(t.caseId, t.id),
    index("term_grant").on(t.caseId, t.grant),
    foreignKey({
      columns: [t.caseId, t.grant],
      foreignColumns: [grants.caseId, grants.id],
    }),
    foreignKey({
      columns: [t.caseId, t.previous],
      foreignColumns: [t.caseId, t.id],
    }),
    ...[t.id, t.verified, t.ended].map((event) =>
      foreignKey({
        columns: [t.caseId, event],
        foreignColumns: [events.caseId, events.id],
      }),
    ),
    check("proxy_visit_only", sql`${t.scope}='visit.record'`),
    check(
      "verified_document",
      sql`(${t.verified} IS NULL)=(${t.reference} IS NULL)`,
    ),
  ],
);
export const proxyVisits = sqliteTable(
  "proxy_visits",
  { id: id(), caseId: caseId(), term: text("term").notNull() },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [planEntries.caseId, planEntries.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.term],
      foreignColumns: [proxyTerms.caseId, proxyTerms.id],
    }),
  ],
);
export const keepsakeAudience = sqliteTable(
  "keepsake_audience",
  {
    id: id(),
    caseId: caseId(),
    entry: text("entry").notNull(),
    grant: text("grant_id").notNull(),
    stopped: text("stopped"),
  },
  (t) => [
    uniqueIndex("live_keepsake_reader")
      .on(t.entry, t.grant)
      .where(sql`${t.stopped} IS NULL`),
    index("keepsake_grant").on(t.caseId, t.grant),
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.stopped],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.entry],
      foreignColumns: [planEntries.caseId, planEntries.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.grant],
      foreignColumns: [grants.caseId, grants.id],
    }),
  ],
);
export const visitReminders = sqliteTable(
  "visit_reminders",
  {
    id: id(),
    caseId: caseId(),
    visit: text("visit").notNull(),
    choice: text("choice")
      .notNull()
      .references(() => deliveryChoices.id),
    due: integer("due").notNull(),
    state: text("state").notNull(),
    cancelled: text("cancelled"),
    receipt: text("receipt").unique(),
    delivered: integer("delivered"),
  },
  (t) => [
    index("reminders_due").on(t.state, t.due, t.id),
    uniqueIndex("reminder_occurrence")
      .on(t.visit)
      .where(sql`${t.state}<>'suppressed'`),
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.cancelled],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.visit],
      foreignColumns: [planEntries.caseId, planEntries.id],
    }).onDelete("cascade"),
    check(
      "reminder_receipt",
      sql`${t.state} IN ('pending','sent','suppressed') AND (${t.state}='sent')=(${t.receipt} IS NOT NULL) AND (${t.state}='sent')=(${t.delivered} IS NOT NULL)`,
    ),
  ],
);

// A cleared thread retains one empty revision to invalidate delayed writes.
export const companionTurns = sqliteTable(
  "companion_turns",
  {
    id: id(),
    caseId: caseId(),
    revision: integer("revision").notNull(),
    language: text("language"),
    text: text("text"),
    reply: text("reply"),
  },
  (t) => [
    uniqueIndex("turn_revision").on(t.caseId, t.revision),
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    check(
      "turn_body",
      sql`(${t.text} IS NULL AND ${t.reply} IS NULL AND ${t.language} IS NULL) OR
    (${t.text} IS NOT NULL AND ${t.reply} IS NOT NULL AND ${t.language} IS NOT NULL AND length(${t.text}) BETWEEN 1 AND 2000 AND length(${t.reply})>0 AND ${t.language} IN ('en','zh','ar'))`,
    ),
  ],
);

export const inspectors = sqliteTable("system_inspectors", {
  actor: text("actor")
    .primaryKey()
    .references(() => user.id),
  revoked: integer("revoked"),
});

export const inspections = sqliteTable("system_inspections", {
  id: id(),
  actor: text("actor")
    .notNull()
    .references(() => inspectors.actor),
  recorded: integer("recorded").notNull(),
});

// One receipt per accepted revision, including the grant that acted.
// Completed tasks have no live assignee to release on a later revocation.
export const taskOutcomes = sqliteTable(
  "task_outcomes",
  {
    id: id(),
    caseId: caseId(),
    task: text("task").notNull(),
    grantId: text("grant_id").notNull(),
    revision: integer("revision").notNull(),
    finished: integer("finished").notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.task],
      foreignColumns: [tasks.caseId, tasks.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.grantId],
      foreignColumns: [grants.caseId, grants.id],
    }),
    uniqueIndex("task_revision").on(t.task, t.revision),
    uniqueIndex("task_finished").on(t.task).where(sql`${t.finished}=1`),
    check("outcome_flag", sql`${t.finished} IN (0,1)`),
  ],
);

export const conditions = sqliteTable(
  "condition_decisions",
  {
    id: id(),
    caseId: caseId(),
    prior: text("prior"),
    provenance: text("provenance").notNull(),
    source: text("source"),
    label: text("label"),
  },
  (t) => [
    foreignKey({
      columns: [t.caseId, t.id],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.prior],
      foreignColumns: [events.caseId, events.id],
    }),
    foreignKey({
      columns: [t.caseId, t.source],
      foreignColumns: [decisions.caseId, decisions.id],
    }),
    index("condition_case").on(t.caseId),
    check(
      "condition_provenance",
      sql`(${t.provenance}='unknown' AND ${t.source} IS NULL AND ${t.label} IS NULL)
 OR (${t.provenance} IN ('personal','record') AND (${t.provenance}='record')=(${t.source} IS NOT NULL)
 AND ${t.label} IS NOT NULL AND length(trim(${t.label})) BETWEEN 1 AND 160)`,
    ),
  ],
);

export const visitMailAttempts = sqliteTable("visit_mail_attempts", {
  reminder: text("reminder")
    .primaryKey()
    .references(() => visitReminders.id, { onDelete: "cascade" }),
  started: integer("started").notNull(),
});
