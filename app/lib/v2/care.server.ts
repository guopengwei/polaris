import {
  detectAcuteRisk,
  detectSelfReportAcuteRisk,
} from "../clinical/acute-risk";
import { parseInternationalDate } from "../clinical/international-date-parser";
import { commandDigest } from "./command-digest";
import { type Command, command, planEntry } from "./commands";
import { similarDoses } from "./doses";
import { checkInConsent, draftReply } from "./drafts";
import { fixtureRows, sourceCalendar, sourceDates } from "./evidence";
import {
  type HandoffReceipt,
  handoffReceipt,
  verifyHandoff,
} from "./handoff.server";
import { readHelperSupport } from "./helper-support.server";
import { readPlan } from "./plan.server";
import { patientTerms } from "./stewardship.server";

export type Actor = { id: string; session: string };
export type Access = {
  patient: string;
  patientId: string;
  grant: string | null;
  credential: string | null;
  term: string | null;
  termExpires: number | null;
  scope:
    | "steward"
    | "patient"
    | "coordinate"
    | "manage"
    | "view"
    | "nurse"
    | "physician"
    | "navigator";
};
export class CareError extends Error {
  constructor(readonly status: number) {
    super("Care Space request failed");
  }
}
const validSession = `SELECT userId FROM session JOIN user ON user.id=session.userId
 WHERE session.id=? AND user.id=? AND session.expiresAt>unixepoch() AND user.emailVerified=1`;
export function sameAccess(
  current: Access | null,
  prior: Pick<Access, "scope" | "grant"> &
    Partial<Pick<Access, "term" | "credential">>,
) {
  return (
    !!current &&
    current.grant === prior.grant &&
    current.scope === prior.scope &&
    current.term === (prior.term ?? null) &&
    current.credential === (prior.credential ?? null)
  );
}
export async function resolveCaseAccess(
  db: D1Database,
  actor: Actor,
  caseId: string,
) {
  const row = await db
    .prepare(`SELECT u.name patient,c.patient patientId,a.grant_id AS "grant",t.id AS term,t.expires AS termExpires,r.id AS credential,
 CASE WHEN t.id IS NOT NULL THEN 'steward' ELSE a.scope END scope
 FROM care_access a JOIN care_cases c ON c.id=a.case_id JOIN user u ON u.id=c.patient LEFT JOIN active_stewards t ON t.grant_id=a.grant_id
 LEFT JOIN credential_reviews r ON a.scope IN ('nurse','physician','navigator')
 AND r.rowid=(SELECT max(q.rowid) FROM credential_reviews q WHERE q.subject=a.actor AND q.scope=a.scope)
 WHERE a.case_id=? AND a.actor=(${validSession})`)
    .bind(caseId, actor.session, actor.id)
    .first<Access>();
  if (!row) return null;
  const patient = row.scope === "patient";
  const manage = row.scope === "manage";
  return {
    ...row,
    billingOwner: actor.id,
    audience: patient
      ? "patient"
      : manage
        ? "assigned"
        : row.scope === "physician" || row.scope === "nurse"
          ? "clinical_handoff"
          : "care_circle",
    capabilities: {
      "access.manage": patient,
      "visit.record": row.scope === "steward",
      "task.claim": row.scope === "coordinate" || row.scope === "navigator",
      "observation.write": patient || row.scope === "coordinate",
      "document.write": patient || manage,
      "review.resolve": patient || manage,
      "analysis.recover": patient || manage,
      "analysis.start": patient,
      "guide.share": patient,
      "guide.readShared": row.scope === "physician",
      "analysis.advanced": false,
      "fact.attest": row.scope === "physician",
      "handoff.respond": row.scope === "nurse",
    },
  };
}
type Capability = keyof NonNullable<
  Awaited<ReturnType<typeof resolveCaseAccess>>
>["capabilities"];
export async function requireCaseCapability(
  db: D1Database,
  actor: Actor,
  caseId: string,
  capability: Capability,
) {
  const access = await resolveCaseAccess(db, actor, caseId);
  if (!access) throw new CareError(404);
  if (!access.capabilities[capability]) throw new CareError(403);
  return access;
}
export async function inbox(db: D1Database, actor: Actor) {
  const cases = await db
    .prepare(`SELECT c.id,u.name,CASE WHEN t.id IS NOT NULL THEN 'steward' ELSE a.scope END scope FROM care_access a
 LEFT JOIN active_stewards t ON t.grant_id=a.grant_id JOIN care_cases c ON c.id=a.case_id
 JOIN user u ON u.id=c.patient WHERE a.actor=(${validSession}) ORDER BY u.name,c.id`)
    .bind(actor.session, actor.id)
    .all<{ id: string; name: string; scope: string }>();
  const invitations = await db
    .prepare(`SELECT id,scope,expires FROM care_invitations
 WHERE recipient=(SELECT email FROM user WHERE id=(${validSession})) AND accepted IS NULL AND expires>unixepoch()
 ORDER BY expires,id`)
    .bind(actor.session, actor.id)
    .all<{ id: string; scope: string; expires: number }>();
  return { cases: cases.results, invitations: invitations.results };
}

// The browser knows only an opaque invitation. Resolve the destination here.
// mutate rechecks ownership, expiry and the exact grant on a retry.
export async function answerInvitation(
  db: D1Database,
  actor: Actor,
  invitation: string,
  kind: "accept" | "declineInvite",
) {
  const caseId = await db
    .prepare(`SELECT case_id FROM care_invitations WHERE id=?
 AND recipient=(SELECT email FROM user WHERE id=(${validSession}))`)
    .bind(invitation, actor.session, actor.id)
    .first<string>("case_id");
  if (!caseId) throw new CareError(404);
  const { id } = await mutate(db, actor, caseId, invitation, {
    kind,
    invitation,
  });
  return { caseId, id };
}

export async function pendingInvitations(
  db: D1Database,
  actor: Actor,
  caseId: string,
) {
  return (
    await db
      .prepare(`SELECT i.id,i.recipient,i.scope,i.expires
 FROM care_invitations i JOIN verified_case_sessions s ON s.case_id=i.case_id
 WHERE i.case_id=? AND s.scope='patient' AND s.actor=? AND s.session_id=?
 AND i.accepted IS NULL AND i.expires>unixepoch()
 ORDER BY i.expires,i.id`)
      .bind(caseId, actor.id, actor.session)
      .all<{ id: string; recipient: string; scope: string; expires: number }>()
  ).results;
}

export async function readCase(db: D1Database, actor: Actor, caseId: string) {
  const access = await resolveCaseAccess(db, actor, caseId);
  if (!access) throw new CareError(404);
  const stewardship = await patientTerms(
    db,
    caseId,
    access.scope === "patient",
  );
  const members =
    access.scope === "patient"
      ? (
          await db
            .prepare(
              `SELECT g.id,u.name,g.scope,g.confirmed,
 EXISTS(SELECT 1 FROM proxy_candidates WHERE grant_id=g.id) eligible,
 EXISTS(SELECT 1 FROM active_navigators WHERE grant_id=g.id) navigator,
 EXISTS(SELECT 1 FROM circle_members WHERE grant_id=g.id) circleReader,
 EXISTS(SELECT 1 FROM task_members WHERE grant_id=g.id) taskReader,
 (SELECT credential FROM assigned_physicians WHERE grant_id=g.id) physicianCredential,
 n.credential IS NOT NULL covered,n.credential
 FROM care_grants g JOIN user u ON u.id=g.member
 LEFT JOIN covered_nurses n ON n.grant_id=g.id AND u.emailVerified=1
 WHERE g.case_id=? AND g.revoked IS NULL`,
            )
            .bind(caseId)
            .all<{
              id: string;
              name: string;
              scope: string;
              confirmed: number | null;
              eligible: number;
              navigator: number;
              circleReader: number;
              taskReader: number;
              covered: number;
              credential: string | null;
              physicianCredential: string | null;
            }>()
        ).results
      : [];
  const checkIns =
    access.scope === "patient"
      ? (
          await db
            .prepare(`WITH replies AS (
 SELECT actor,recorded,json_group_array(digest) digests FROM care_events
 WHERE case_id=? AND kind='respond' GROUP BY actor,recorded)
 SELECT n.id,n.body text,r.urgent,r.alerted,e.reply,entry.recorded,
 responder.name repliedBy,h.recorded repliedAt,replies.digests,
 CASE WHEN e.state='resolved' THEN 'resolved'
      WHEN e.id IS NOT NULL AND owner.id IS NULL THEN 'backup'
      WHEN e.state='open' AND e.due<=unixepoch() THEN 'overdue'
      ELSE e.state END state,
 owner.name assignee,e.revision,e.owner ownerGrant,b.id backupRequest,b.receiver_name backupName,
 CASE WHEN e.state IN ('open','overdue') AND owner.id IS NOT NULL THEN e.due END due
 FROM symptom_checkins n JOIN safety_receipts r ON r.id=n.id JOIN care_events entry ON entry.id=n.id
 LEFT JOIN care_escalations e ON e.id=n.id AND e.case_id=n.case_id
 LEFT JOIN covered_nurses a ON a.grant_id=e.owner AND a.credential=e.credential
   AND a.case_id=n.case_id AND e.state IN ('open','overdue','acknowledged')
 LEFT JOIN user owner ON owner.id=a.member AND owner.emailVerified=1
 LEFT JOIN pending_backup b ON b.case_id=n.case_id AND b.item=n.id
 LEFT JOIN escalation_history h ON h.item=e.id AND h.revision=e.revision AND h.state='resolved'
 AND e.state='resolved' AND h.actor=e.changed_by AND h.owner=e.owner AND h.credential=e.credential
 LEFT JOIN care_grants signer ON signer.id=h.owner AND signer.case_id=n.case_id AND signer.member=h.actor
 LEFT JOIN credential_reviews cr ON cr.id=h.credential AND cr.subject=signer.member AND cr.scope='nurse' AND cr.approved=1
 LEFT JOIN user responder ON responder.id=cr.subject
 LEFT JOIN replies ON replies.actor=h.actor AND replies.recorded=h.recorded
 WHERE n.case_id=? AND n.recorder=(${validSession}) ORDER BY n.rowid DESC`)
            .bind(caseId, caseId, actor.session, actor.id)
            .all<{
              id: string;
              text: string;
              urgent: number;
              repliedBy: string | null;
              repliedAt: number | null;
              digests: string | null;
              recorded: number;
              alerted: number;
              state: string | null;
              assignee: string | null;
              revision: number | null;
              ownerGrant: string | null;
              backupRequest: string | null;
              backupName: string | null;
              due: number | null;
              reply: string | null;
            }>()
        ).results
      : [];
  // The responder may no longer have access. Check the final transition
  // against the exact submission, including when two replies share a second.
  // Never send receipt digests or unverified text to the patient.
  const notes = await Promise.all(
    checkIns.map(async ({ digests, reply, repliedBy, repliedAt, ...note }) => {
      if (
        reply &&
        repliedBy &&
        repliedAt !== null &&
        note.revision &&
        digests
      ) {
        const digest = await commandDigest({
          kind: "respond",
          item: note.id,
          revision: note.revision - 1,
          text: reply,
        });
        if (
          (JSON.parse(digests) as string[]).filter((value) => value === digest)
            .length === 1
        )
          return { ...note, reply, repliedBy, repliedAt };
      }
      return { ...note, reply: null, repliedBy: null, repliedAt: null };
    }),
  );
  const tasks = (
    await db
      .prepare(`SELECT t.id,t.body text,t.revision,t.assignee_name assignee,
 iif(t.assignee=?,1,0) mine,worker.name completedBy,receipt.recorded completedAt,
 (SELECT group_concat(name,', ') FROM task_readers WHERE task=t.id) audience,
 EXISTS(SELECT 1 FROM task_readers WHERE task=t.id AND can_accept=1) canAccept
 FROM current_tasks t
 LEFT JOIN task_outcomes done ON done.task=t.id AND done.finished=1
 LEFT JOIN care_events receipt ON receipt.id=done.id LEFT JOIN user worker ON worker.id=receipt.actor
 WHERE t.case_id=? AND (?='patient' OR EXISTS(SELECT 1 FROM task_readers WHERE task=t.id AND grant_id=?))
 ORDER BY t.sequence DESC`)
      .bind(access.grant, caseId, access.scope, access.grant)
      .all<{
        id: string;
        text: string;
        revision: number;
        mine: number;
        canAccept: number;
        completedBy: string | null;
        completedAt: number | null;
        assignee: string | null;
        audience: string | null;
      }>()
  ).results;
  const posts = await db
    .prepare(`SELECT p.id,p.parent,p.body text,u.name author,e.recorded,q.question,
 (SELECT json_group_array(json_object('id',a.grant_id,'name',a.name))
 FROM visible_circle_readers a WHERE a.post=p.id) readers,
 CASE WHEN ?='patient' THEN (SELECT json_group_array(json_object('id',r.grant_id,'name',r.name,'verified',r.verified))
 FROM removable_circle_readers r WHERE r.post=p.id) END removable
 FROM circle_updates p JOIN care_events e ON e.id=p.id JOIN user u ON u.id=e.actor
 LEFT JOIN question_copies q ON q.post=p.id AND q.case_id=p.case_id AND ?='patient'
 WHERE p.case_id=? AND (? IS NULL OR EXISTS(SELECT 1 FROM visible_circle_readers WHERE post=p.id AND grant_id=?))
 ORDER BY p.rowid`)
    .bind(access.scope, access.scope, caseId, access.grant, access.grant)
    .all<{
      id: string;
      question: string | null;
      parent: string | null;
      text: string;
      author: string;
      recorded: number;
      readers: string;
      removable: string | null;
    }>();
  const updates = posts.results.map(({ question, ...p }) => ({
    ...(question ? { question } : {}),
    ...p,
    removable: p.removable
      ? (JSON.parse(p.removable) as {
          id: string;
          name: string;
          verified: number;
        }[])
      : [],
    readers: JSON.parse(p.readers) as { id: string; name: string }[],
  }));
  const support = (
    await db
      .prepare(`SELECT r.id,u.name author,r.body text FROM support_requests r
 JOIN care_grants g ON g.id=r.author_grant JOIN user u ON u.id=g.member
 WHERE r.case_id=? AND (r.recipient=? OR r.author_grant=?) ORDER BY r.rowid DESC`)
      .bind(caseId, actor.id, access.grant)
      .all<{ id: string; author: string; text: string }>()
  ).results;
  // Only the patient can see a paused share and stop it before the
  // member verifies their address again. Never widen the reader view.
  const memories = await db
    .prepare(`SELECT id,entry,grant_id AS "grant",name,body AS text,1 active
 FROM shared_keepsakes WHERE case_id=? AND (?='patient' OR grant_id=?)
 UNION ALL
 SELECT a.id,a.entry,a.grant_id,u.name,p.entry->>'text',0
 FROM keepsake_audience a JOIN care_grants g ON g.id=a.grant_id AND g.case_id=a.case_id
 JOIN user u ON u.id=g.member JOIN plan_entries p ON p.id=a.entry AND p.case_id=a.case_id
 WHERE a.case_id=? AND ?='patient' AND a.stopped IS NULL AND g.revoked IS NULL
 AND u.emailVerified=0 AND p.entry->>'kind'='keepsake' AND p.entry->>'designated'=1
 ORDER BY 1`)
    .bind(caseId, access.scope, access.grant, caseId, access.scope)
    .all<{
      id: string;
      entry: string;
      grant: string;
      name: string;
      text: string;
      active: number;
    }>();
  const reminders =
    access.scope === "patient"
      ? (
          await db
            .prepare(
              "SELECT id,visit,due,state FROM visit_reminders WHERE case_id=? ORDER BY rowid DESC",
            )
            .bind(caseId)
            .all<{ id: string; visit: string; due: number; state: string }>()
        ).results
      : [];
  const alerts =
    access.scope === "patient" &&
    !!(await db
      .prepare("SELECT 1 FROM active_delivery WHERE actor=?")
      .bind(actor.id)
      .first());
  const plan = await readPlan(db, caseId, actor, access);
  const state = await db
    .prepare("SELECT revision,archived FROM case_lifecycle WHERE case_id=?")
    .bind(caseId)
    .first<{ revision: number; archived: number }>();
  const helperSupport =
    access.scope === "coordinate" && access.grant && !state?.archived
      ? await readHelperSupport(db, caseId, access.grant)
      : null;
  const current = await resolveCaseAccess(db, actor, caseId);
  if (!sameAccess(current, access)) throw new CareError(404);
  const archived = state?.archived === 1;
  return {
    access,
    stewardship,
    alerts: !archived && alerts,
    reminders: archived ? [] : reminders,
    memories: archived ? [] : memories.results,
    members: archived ? [] : members,
    notes: archived ? [] : notes,
    tasks: archived ? [] : tasks,
    helperSupport,
    support: archived ? [] : support,
    updates: archived ? [] : updates,
    plan: archived ? plan.filter((row) => row.entry.kind === "keepsake") : plan,
    archived,
    revision: state?.revision ?? 0,
  };
}

export async function mutate(
  db: D1Database,
  actor: Actor,
  caseId: string,
  key: string,
  raw: Command,
) {
  const parsed = command.safeParse(raw);
  if (!parsed.success || !/^[a-zA-Z0-9_-]{1,80}$/.test(key))
    throw new CareError(400);
  const input = parsed.data;
  const originalDate = input.kind === "review" ? input.date : undefined;
  if (input.kind === "review") {
    const date = parseInternationalDate(input.date);
    if (!date) throw new CareError(400);
    input.date = date;
  }
  if (
    input.kind === "checkin" &&
    ((input.backup && !input.team) ||
      (!input.team && input.teamCredential) ||
      (!input.backup && input.backupCredential))
  )
    throw new CareError(400);
  const canonical =
    input.kind === "review"
      ? { ...input, originalDate, rows: fixtureRows(input.quote) }
      : input;
  // Keep the original request fingerprint across the metadata upgrade.
  // Calendar annotations are derived by the server, never supplied as facts.
  const serialized =
    canonical.kind === "review"
      ? {
          ...canonical,
          calendar: sourceCalendar(canonical.originalDate ?? ""),
          rows: canonical.rows.map((row) => ({
            ...row,
            calendar: sourceCalendar(row.dateText),
          })),
        }
      : canonical;
  const json = JSON.stringify(serialized);
  let payload =
    input.kind === "checkin"
      ? JSON.stringify({
          ...input,
          rule:
            detectSelfReportAcuteRisk({
              category: "symptom",
              symptom: null,
              notes: input.text,
              severity: input.critical ? "critical" : null,
            })?.ruleId ?? null,
        })
      : json;
  if (
    (input.kind === "shareDraft" || input.kind === "shareQuestion") &&
    detectAcuteRisk(input.text)
  )
    throw new CareError(400);
  if (input.kind === "saveTurn") {
    const reply = draftReply(input.text, input.language);
    if (reply.urgent) throw new CareError(400);
    payload = JSON.stringify({ ...input, reply: reply.text });
  }
  // File identity is the original content and upload key. A retry across
  // the filename migration must still resolve to the first committed row.
  const digest = await commandDigest(
    canonical.kind === "upload"
      ? { ...canonical, filename: undefined, byteSize: undefined }
      : canonical,
  );
  let authority: string | null | undefined;
  async function authorize() {
    if (input.kind === "verifyProxy") {
      if (
        actor.id !== "registrar" ||
        !(await db
          .prepare(
            "SELECT 1 FROM user WHERE id=(" +
              validSession +
              ") AND email='registrar@example.test'",
          )
          .bind(actor.session, actor.id)
          .first())
      )
        throw new CareError(403);
    } else if (input.kind === "accept" || input.kind === "declineInvite") {
      // An accepted clinician may still be waiting for approval. Replay
      // only their exact receipt while the original grant remains open.
      // The reply route separately checks access before revealing a case.
      const invitation = await db
        .prepare(`SELECT i.id FROM care_invitations i
 LEFT JOIN care_grants g ON g.invitation=i.id
 LEFT JOIN invitation_closures x ON x.invitation=i.id
 LEFT JOIN care_events e ON e.id=coalesce(g.id,x.id) AND e.case_id=i.case_id
 WHERE i.case_id=? AND i.id=? AND i.recipient=(SELECT email FROM user WHERE id=(${validSession}))
 AND ((i.expires>unixepoch() AND i.accepted IS NULL)
   OR (e.kind=? AND e.actor=? AND e.request_key=?
     AND ((e.kind='accept' AND g.member=e.actor AND g.revoked IS NULL)
       OR (e.kind='declineInvite' AND x.id=e.id))))`)
        .bind(
          caseId,
          input.invitation,
          actor.session,
          actor.id,
          input.kind,
          actor.id,
          key,
        )
        .first();
      if (!invitation) throw new CareError(404);
    } else {
      const access = await resolveCaseAccess(db, actor, caseId);
      if (!access) throw new CareError(404);
      if (authority !== undefined && authority !== access.grant)
        throw new CareError(404);
      authority = access.grant;
      if (
        input.kind === "translateGuide" ||
        input.kind === "confirmTranslation"
      ) {
        if (!access.capabilities["analysis.start"]) throw new CareError(403);
        const current =
          input.kind === "translateGuide"
            ? db
                .prepare(
                  "SELECT id FROM current_guides WHERE id=? AND case_id=? AND payer=?",
                )
                .bind(input.artifact, caseId, actor.id)
            : db
                .prepare(
                  "SELECT id FROM current_translations WHERE id=? AND case_id=? AND payer=?",
                )
                .bind(input.translation, caseId, actor.id);
        if (!(await current.first())) throw new CareError(404);
      } else if (input.kind === "shareGuide" || input.kind === "stopGuide") {
        if (!access.capabilities["guide.share"]) throw new CareError(403);
      } else if (input.kind === "proxyVisit") {
        if (!access.capabilities["visit.record"] || input.term !== access.term)
          throw new CareError(403);
      } else if (input.kind === "upload") {
        if (!access.capabilities["document.write"]) throw new CareError(403);
        if (input.authority !== access.grant) throw new CareError(404);
      } else if (input.kind === "guide") {
        if (!access.capabilities["analysis.start"]) throw new CareError(403);
      } else if (input.kind === "review" || input.kind === "recover") {
        if (
          !access.capabilities[
            input.kind === "review" ? "review.resolve" : "analysis.recover"
          ]
        )
          throw new CareError(403);
        if (
          access.grant &&
          !(await db
            .prepare(`SELECT 1 FROM current_delegations WHERE case_id=? AND grant_id=? AND target=? AND revision=?
        UNION ALL SELECT 1 FROM helper_events h JOIN care_events e ON e.id=h.id WHERE h.grant_id=? AND e.request_key=? AND e.digest=?`)
            .bind(
              caseId,
              access.grant,
              input.kind === "review" ? input.document : input.run,
              input.kind === "review" ? input.revision : 0,
              access.grant,
              key,
              digest,
            )
            .first())
        )
          throw new CareError(404);
      } else if (input.kind === "inspect" || input.kind === "attest") {
        if (!access.capabilities["fact.attest"]) throw new CareError(403);
        if (
          !(await db
            .prepare(
              "SELECT 1 FROM current_assignments WHERE member=? AND case_id=? AND id=?",
            )
            .bind(actor.id, caseId, input.assignment)
            .first())
        )
          throw new CareError(404);
      } else if (input.kind === "acceptBackup") {
        if (!access.capabilities["handoff.respond"]) throw new CareError(403);
        const request = await db
          .prepare(`SELECT b.id FROM backup_requests b
 JOIN covered_nurses n ON n.grant_id=b.grant_id AND n.credential=b.credential
 WHERE b.case_id=? AND b.item=? AND b.id=? AND b.grant_id=? AND n.member=?
 AND (EXISTS(SELECT 1 FROM pending_backup WHERE id=b.id)
 OR EXISTS(SELECT 1 FROM care_events e WHERE e.id=b.accepted AND e.actor=n.member AND e.request_key=? AND e.digest=?))`)
          .bind(
            caseId,
            input.item,
            input.request,
            access.grant,
            actor.id,
            key,
            digest,
          )
          .first();
        if (!request) throw new CareError(404);
      } else if (input.kind === "takeover") {
        if (
          !(await db
            .prepare(
              "SELECT 1 FROM care_transfers t JOIN covered_nurses n ON n.grant_id=t.recipient AND n.credential=t.credential WHERE t.case_id=? AND t.item=? AND n.member=? AND t.offer IS NOT NULL",
            )
            .bind(caseId, input.item, actor.id)
            .first())
        )
          throw new CareError(404);
      } else if (
        input.kind === "handoff" ||
        input.kind === "acknowledge" ||
        input.kind === "respond"
      ) {
        if (
          !(await db
            .prepare(
              "SELECT 1 FROM care_escalations e JOIN covered_nurses n ON n.credential=e.credential AND n.grant_id=e.owner WHERE e.case_id=? AND e.id=? AND n.member=?",
            )
            .bind(caseId, input.item, actor.id)
            .first())
        )
          throw new CareError(404);
      } else if (input.kind === "update") {
        if (!access.capabilities["observation.write"]) throw new CareError(403);
        if (
          input.parent &&
          !(await db
            .prepare(`SELECT 1 FROM circle_updates p WHERE p.id=? AND p.parent IS NULL AND p.case_id=?
         AND (? IS NULL OR EXISTS(SELECT 1 FROM visible_circle_readers WHERE post=p.id AND grant_id=?))`)
            .bind(input.parent, caseId, access.grant, access.grant)
            .first())
        )
          throw new CareError(404);
        if (
          access.grant &&
          (!input.recipients.includes(access.grant) ||
            (!input.parent && input.recipients.length !== 1))
        )
          throw new CareError(403);
      } else if (
        input.kind === "claim" ||
        input.kind === "finishTask" ||
        input.kind === "returnTask"
      ) {
        if (
          !(await db
            .prepare(
              "SELECT 1 FROM task_readers WHERE case_id=? AND task=? AND grant_id=?",
            )
            .bind(caseId, input.task, access.grant)
            .first())
        )
          throw new CareError(404);
        if (!access.capabilities["task.claim"]) throw new CareError(403);
      } else if (
        input.kind === "helperSupport" ||
        input.kind === "supportAvailability"
      ) {
        if (access.scope !== "coordinate") throw new CareError(403);
        if (input.grant !== access.grant) throw new CareError(404);
      } else if (input.kind === "pulse" || input.kind === "support") {
        if (access.scope !== "coordinate") throw new CareError(403);
      } else if (access.scope !== "patient") throw new CareError(403);
    }
  }
  await authorize();
  async function previous() {
    const event = await db
      .prepare(
        "SELECT id,case_id,digest FROM care_events WHERE actor=? AND request_key=?",
      )
      .bind(actor.id, key)
      .first<{ id: string; case_id: string; digest: string }>();
    if (!event) return null;
    if (event.case_id !== caseId || event.digest !== digest)
      throw new CareError(409);
    if (
      authority &&
      (input.kind === "review" ||
        input.kind === "recover" ||
        input.kind === "upload") &&
      !(await db
        .prepare("SELECT 1 FROM helper_events WHERE id=? AND grant_id=?")
        .bind(event.id, authority)
        .first())
    )
      throw new CareError(404);
    return { id: event.id };
  }
  const prior = await previous();
  if (prior) return prior;
  if (input.kind === "review" && input.dateStart !== undefined) {
    const text = await db
      .prepare(`SELECT d.extracted FROM care_documents d JOIN verified_case_sessions a ON a.case_id=d.case_id
   WHERE d.id=? AND d.case_id=? AND d.revision=? AND a.actor=? AND a.session_id=? AND
   (a.scope='patient' OR (a.scope='manage' AND a.grant_id=? AND EXISTS(
     SELECT 1 FROM current_delegations x WHERE x.grant_id=a.grant_id AND x.target=d.id AND x.kind='assignReview' AND x.revision=d.revision)))`)
      .bind(
        input.document,
        caseId,
        input.revision,
        actor.id,
        actor.session,
        authority ?? null,
      )
      .first<string>("extracted");
    if (
      !text ||
      !sourceDates(text).some(
        (token) =>
          token.start === input.dateStart &&
          token.original === originalDate &&
          token.iso === input.date,
      )
    )
      throw new CareError(409);
  }
  if (input.kind === "shareVisit") {
    payload = JSON.stringify({
      ...input,
      tasks: input.tasks.map((task) => ({ ...task, id: crypto.randomUUID() })),
    });
  }
  const id = crypto.randomUUID();
  const insert =
    "INSERT INTO care_command(id,case_id,actor,session_id,request_key,kind,digest,input)";
  try {
    if (input.kind === "takeover") {
      const pending = `SELECT * FROM (${handoffReceipt}) WHERE case_id=? AND item=? AND revision=? AND acceptedAt IS NULL AND receiver=?`;
      const target = [caseId, input.item, input.revision, actor.id];
      const receipt = await db
        .prepare(pending)
        .bind(...target)
        .first<HandoffReceipt>();
      if (!receipt || !(await verifyHandoff(receipt))) throw new CareError(409);
      // Bind the verified bytes again in the write. The assignment trigger
      // checks the session and both nurses' coverage at this same instant.
      const written = await db
        .prepare(`${insert} SELECT ?,?,?,?,?,?,?,?
       WHERE EXISTS(${pending} AND offer=? AND handoff=? AND offerDigest=? AND recipient=? AND recipientCredential=?)
       RETURNING id`)
        .bind(
          id,
          caseId,
          actor.id,
          actor.session,
          key,
          input.kind,
          digest,
          payload,
          ...target,
          receipt.offer,
          receipt.handoff,
          receipt.offerDigest,
          receipt.recipient,
          receipt.recipientCredential,
        )
        .first("id");
      if (written !== id) throw new CareError(409);
      return { id };
    }
    if (input.kind === "checkin") {
      // The permission ID doubles as the opaque request key, so an exact
      // replay is safe and a second entry cannot spend the same consent.
      if (input.voice && key !== input.voice.consent) throw new CareError(409);
      // A grant can survive renewal. Require the exact reviewed credentials
      // for both recipients before creating the clinical log and its intent.
      const current = `SELECT 1 FROM covered_nurses n JOIN user u ON u.id=n.member
       WHERE n.case_id=? AND n.grant_id=? AND n.credential=? AND u.emailVerified=1`;
      const written = await db
        .prepare(`${insert} SELECT ?,?,?,?,?,?,?,?
       WHERE (? IS NULL OR EXISTS(${current})) AND (? IS NULL OR EXISTS(${current}))
       AND (? IS NULL OR EXISTS (
        SELECT 1 FROM care_events v WHERE v.id=? AND v.kind='dictation' AND v.case_id=? AND v.actor=? AND v.digest=?
        AND NOT EXISTS (SELECT 1 FROM care_events x WHERE x.case_id=v.case_id AND x.kind='archive' AND x.rowid>v.rowid)
       )) RETURNING id`)
        .bind(
          id,
          caseId,
          actor.id,
          actor.session,
          key,
          input.backup ? "team_pair" : input.team ? "team_report" : "checkin",
          digest,
          payload,
          input.team ?? null,
          caseId,
          input.team ?? null,
          input.teamCredential ?? null,
          input.backup ?? null,
          caseId,
          input.backup ?? null,
          input.backupCredential ?? null,
          input.voice?.consent ?? null,
          key,
          caseId,
          actor.id,
          input.voice ? await commandDigest(checkInConsent) : null,
        )
        .first("id");
      if (written !== id) throw new CareError(409);
      return { id };
    }
    if (input.kind === "shareSource" && input.brief?.history) {
      // Check the complete selection in the same statement as the existing
      // source, session and physician checks. Never publish a partial brief.
      const written = await db
        .prepare(`${insert} SELECT ?,?,?,?,?,?,?,?
        WHERE ?=(SELECT count(*) FROM plan_entries p JOIN care_events e ON e.id=p.id AND e.case_id=p.case_id
        WHERE p.case_id=? AND e.actor=? AND e.kind='context' AND p.entry->>'kind'='context'
        AND p.id IN (SELECT value FROM json_each(?,'$.brief.history'))) RETURNING id`)
        .bind(
          id,
          caseId,
          actor.id,
          actor.session,
          key,
          input.kind,
          digest,
          payload,
          input.brief.history.length,
          caseId,
          actor.id,
          payload,
        )
        .first("id");
      if (written !== id) throw new CareError(409);
      return { id };
    }
    if (input.kind === "dose") {
      const rows = await db
        .prepare(`SELECT p.id,p.entry FROM plan_entries p
        JOIN care_events e ON e.id=p.id
        JOIN verified_case_sessions s ON s.case_id=p.case_id
        WHERE p.case_id=? AND s.actor=? AND s.session_id=? AND s.scope='patient'
        AND e.kind='dose' AND NOT EXISTS(SELECT 1 FROM plan_entries n WHERE n.replaces=p.id)
        ORDER BY p.rowid DESC`)
        .bind(caseId, actor.id, actor.session)
        .all<{ id: string; entry: string }>();
      const current = rows.results.map(({ id, entry }) => ({
        id,
        entry: planEntry.parse(JSON.parse(entry)),
      }));
      const matches = similarDoses(current, input)
        .map(({ id }) => id)
        .sort();
      const checked = input.reviewedAgainst ?? [];
      const needsReview = matches.length > 0;
      if (
        (input.reviewed === true) !== needsReview ||
        checked.length !== matches.length ||
        matches.some((id, i) => checked[i] !== id)
      )
        throw new CareError(409);
      // Every correction appends another dose. Check the newest ID again
      // inside the write so a concurrent report cannot escape review.
      const written = await db
        .prepare(`${insert} SELECT ?,?,?,?,?,?,?,?
        WHERE ? IS (SELECT p.id FROM plan_entries p JOIN care_events e ON e.id=p.id
        WHERE p.case_id=? AND e.kind='dose' ORDER BY p.rowid DESC LIMIT 1)
        RETURNING id`)
        .bind(
          id,
          caseId,
          actor.id,
          actor.session,
          key,
          input.kind,
          digest,
          payload,
          current[0]?.id ?? null,
          caseId,
        )
        .first("id");
      if (written !== id) throw new CareError(409);
      return { id };
    }
    await db
      .prepare(`${insert} VALUES(?,?,?,?,?,?,?,?)`)
      .bind(
        id,
        caseId,
        actor.id,
        actor.session,
        key,
        input.kind,
        digest,
        authority && (input.kind === "review" || input.kind === "recover")
          ? JSON.stringify({ ...serialized, authority })
          : payload,
      )
      .run();
  } catch (error) {
    await authorize();
    const recovered = await previous();
    if (recovered) return recovered;
    if (error instanceof CareError) throw error;
    if (
      /stale_case|similar_dose|stale_task|stale_grant|invalid_invitation|UNIQUE constraint/.test(
        String(error),
      )
    )
      throw new CareError(409);
    throw new CareError(503);
  }
  return { id };
}
