import {
  type Access,
  type Actor,
  resolveCaseAccess,
  sameAccess,
} from "./care.server";
import type { Command } from "./commands";
import {
  type HandoffReceipt,
  handoffReceipt,
  verifyHandoff,
} from "./handoff.server";
export type Connection = {
  actor: Actor;
  caseId: string;
  grant: string | null;
  term?: string | null;
  credential?: string | null;
  scope: Access["scope"];
};
export type Change =
  | { kind: "helperSupport"; request: string }
  | { kind: "supportAvailability"; grant: string }
  | { kind: "circleAudience"; post: string; grant: string }
  | { kind: "visit"; post: string }
  | { kind: "private"; actor: string }
  | { kind: "handoff"; offer: string }
  | { kind: "followUp"; item: string; revision: number }
  | { kind: "backup"; event: string }
  | { kind: "update"; post: string }
  | { kind: "task"; task: string }
  | { kind: "sourceShare"; event: string }
  | { kind: "guideShare"; event: string }
  | { kind: "keepsakeShare"; event: string }
  | { kind: "delegation"; event: string }
  | { kind: "recovery"; event: string }
  | { kind: "snapshot"; event: string }
  | { kind: "source"; event: string; document: string; revision: number }
  | { kind: "membership"; grant: string; ended?: true };
export function changeFor(input: Command, id: string, actor: string): Change {
  switch (input.kind) {
    case "stopCircle":
      return { kind: "circleAudience", post: input.post, grant: input.grant };
    case "shareVisit":
      return { kind: "visit", post: id };
    case "requestBackup":
    case "acceptBackup":
    case "cancelBackup":
      return { kind: "backup", event: id };
    case "checkin":
      return input.team
        ? { kind: "membership", grant: input.team }
        : { kind: "private", actor };
    case "handoff":
      return { kind: "handoff", offer: id };
    case "verifyProxy":
    case "declineInvite":
    case "proxyVisit":
    case "attest":
      return { kind: "membership", grant: "" };
    case "shareQuestion":
    case "shareDraft":
    case "update":
      return { kind: "update", post: id };
    case "condition":
      return { kind: "snapshot", event: id };
    case "review":
    case "dispute":
    case "withdraw":
      return {
        kind: "source",
        event: id,
        document: input.document,
        revision: input.revision,
      };
    case "helperSupport":
      return { kind: "helperSupport", request: id };
    case "supportAvailability":
      return { kind: "supportAvailability", grant: input.grant };
    case "support":
      return { kind: "private", actor: input.recipient };
    case "assignReview":
    case "assignRecovery":
      return { kind: "delegation", event: id };
    case "recover":
      return { kind: "recovery", event: id };
    case "shareMemory":
    case "stopMemory":
      return { kind: "keepsakeShare", event: id };
    case "shareGuide":
    case "stopGuide":
      return { kind: "guideShare", event: id };
    case "shareSource":
    case "stopSource":
      return { kind: "sourceShare", event: id };
    case "takeover":
    case "acknowledge":
    case "respond":
      return {
        kind: "followUp",
        item: input.item,
        revision: input.revision + 1,
      };
    case "returnTask":
    case "finishTask":
    case "claim":
      return { kind: "task", task: input.task };
    case "task":
      return { kind: "task", task: id };
    case "accept":
      return { kind: "membership", grant: id };
    case "revoke":
    case "downgrade":
      return { kind: "membership", grant: input.grant, ended: true };
    case "confirm":
      return { kind: "membership", grant: input.grant };
    default:
      return { kind: "private", actor };
  }
}
export async function hintFor(
  db: D1Database,
  ref: Connection,
  change: Change | null,
) {
  const access = await resolveCaseAccess(db, ref.actor, ref.caseId);
  if (!access || !sameAccess(access, ref)) return "close";
  if (!change) return "skip";
  if (change.kind === "private")
    return ref.actor.id === change.actor ? "refresh" : "skip";
  // A pending clinical offer changes nothing on the patient's check-in.
  // Even an opaque refresh would disclose the timing of internal work.
  if (change.kind === "handoff") {
    if (access.scope !== "nurse") return "skip";
    const visible = await db
      .prepare(`SELECT v.* FROM eligible_transfers t JOIN care_escalations e ON e.id=t.item
 JOIN (${handoffReceipt}) v ON v.item=t.item AND v.offer=t.offer
 WHERE t.case_id=? AND t.offer=? AND ((t.recipient=? AND t.credential=?) OR (e.owner=? AND e.credential=?))`)
      .bind(
        ref.caseId,
        change.offer,
        ref.grant,
        access.credential,
        ref.grant,
        access.credential,
      )
      .first<HandoffReceipt>();
    return visible && (await verifyHandoff(visible)) ? "refresh" : "skip";
  }
  if (change.kind === "helperSupport") {
    if (access.scope !== "coordinate") return "skip";
    const visible = await db
      .prepare(
        "SELECT 1 FROM helper_readers WHERE case_id=? AND id=? AND grant_id=?",
      )
      .bind(ref.caseId, change.request, ref.grant)
      .first();
    return visible ? "refresh" : "skip";
  }
  if (change.kind === "supportAvailability")
    return access.scope === "coordinate" ? "refresh" : "skip";
  if (access.scope === "patient") return "refresh";
  if (change.kind === "followUp") {
    if (access.scope !== "nurse") return "skip";
    // Evict the other party's stale card only on the transition which
    // removed it. A later reply belongs to the new owner and the patient.
    const affected = await db
      .prepare(`SELECT 1 FROM escalation_history h
 JOIN care_escalations e ON e.id=h.item
 JOIN escalation_history prior ON prior.item=h.item AND prior.revision=h.revision-1
 JOIN covered_nurses n ON n.case_id=e.case_id AND n.grant_id=? AND n.credential=?
 LEFT JOIN care_transfers t ON t.item=h.item AND t.case_id=e.case_id
 LEFT JOIN backup_requests b ON b.item=h.item AND b.case_id=e.case_id AND b.revision=prior.revision
 WHERE e.case_id=? AND h.item=? AND h.revision=? AND h.state IN ('acknowledged','resolved') AND (
 (h.owner=n.grant_id AND h.credential=n.credential)
 OR (h.transfer_event=t.accepted AND prior.owner=n.grant_id AND prior.credential=n.credential)
 OR (h.state='resolved' AND prior.transfer_event=t.offer AND t.accepted IS NULL AND t.recipient=n.grant_id AND t.credential=n.credential)
 OR (h.state='acknowledged' AND prior.state='overdue' AND b.accepted IS NULL AND b.cancelled IS NULL AND b.grant_id=n.grant_id AND b.credential=n.credential))`)
      .bind(
        ref.grant,
        access.credential,
        ref.caseId,
        change.item,
        change.revision,
      )
      .first();
    return affected ? "refresh" : "skip";
  }
  if (change.kind === "circleAudience") {
    // Refresh the removed reader once to evict the old discussion. Later
    // messages use visible_circle_readers and never target that reader.
    const affected = await db
      .prepare(`SELECT 1 FROM circle_audience a
     WHERE a.case_id=? AND a.post=? AND a.grant_id=? AND
     (a.grant_id=? OR EXISTS(SELECT 1 FROM visible_circle_readers r WHERE r.post=a.post AND r.grant_id=?))`)
      .bind(ref.caseId, change.post, change.grant, ref.grant, ref.grant)
      .first();
    return affected ? "refresh" : "skip";
  }
  if (change.kind === "visit") {
    const visible = await db
      .prepare(`SELECT 1 FROM visible_circle_readers WHERE case_id=? AND post=? AND grant_id=?
 UNION ALL SELECT 1 FROM visit_tasks v JOIN task_readers t ON t.task=v.task AND t.case_id=v.case_id
 WHERE v.case_id=? AND v.post=? AND t.grant_id=? LIMIT 1`)
      .bind(
        ref.caseId,
        change.post,
        ref.grant,
        ref.caseId,
        change.post,
        ref.grant,
      )
      .first();
    return visible ? "refresh" : "skip";
  }
  if (change.kind === "backup") {
    if (access.scope !== "nurse") return "skip";
    const affected = await db
      .prepare(`SELECT 1 FROM backup_requests b
 JOIN covered_nurses n ON n.case_id=b.case_id AND n.grant_id=?
 WHERE b.case_id=? AND (
  (b.grant_id=n.grant_id AND b.credential=n.credential AND
   (b.cancelled=? OR b.accepted=? OR (b.id=? AND EXISTS(SELECT 1 FROM pending_backup WHERE id=b.id))))
  OR (b.previous_owner=n.grant_id AND b.previous_credential=n.credential AND b.accepted=?))`)
      .bind(
        ref.grant,
        ref.caseId,
        change.event,
        change.event,
        change.event,
        change.event,
      )
      .first();
    return affected ? "refresh" : "skip";
  }
  if (change.kind === "keepsakeShare") {
    // Evict the stopped copy. A delayed share must still be that exact
    // live edition, even if the patient shared the same text again.
    const affected = await db
      .prepare(`SELECT 1 FROM keepsake_audience a
      WHERE a.case_id=? AND a.grant_id=? AND (a.stopped=? OR
        (a.id=? AND EXISTS(SELECT 1 FROM shared_keepsakes s WHERE s.id=a.id)))`)
      .bind(ref.caseId, access.grant, change.event, change.event)
      .first();
    return affected ? "refresh" : "skip";
  }
  if (change.kind === "guideShare") {
    if (!access.capabilities["guide.readShared"]) return "skip";
    const affected = await db
      .prepare(`SELECT 1 FROM guide_shares s
      WHERE s.case_id=? AND s.grant_id=? AND s.credential=? AND
      (s.stopped=? OR (s.id=? AND EXISTS(SELECT 1 FROM current_guide_shares g WHERE g.id=s.id)))`)
      .bind(
        ref.caseId,
        access.grant,
        access.credential,
        change.event,
        change.event,
      )
      .first();
    return affected ? "refresh" : "skip";
  }
  if (change.kind === "sourceShare") {
    if (access.scope !== "physician") return "skip";
    const affected = await db
      .prepare(`SELECT 1 FROM source_assignments a
 JOIN assigned_physicians p ON p.grant_id=a.grant_id AND p.credential=a.credential
 WHERE a.case_id=? AND a.grant_id=? AND (a.stopped=? OR
 (a.id=? AND EXISTS(SELECT 1 FROM current_assignments x WHERE x.id=a.id)))`)
      .bind(ref.caseId, ref.grant, change.event, change.event)
      .first();
    return affected ? "refresh" : "skip";
  }
  if (change.kind === "delegation" || change.kind === "recovery") {
    if (access.scope !== "manage") return "skip";
    // A delayed assignment may already be spent. Only the transition that
    // consumed it can clear the card for that original grant.
    const eligible = await db
      .prepare(
        change.kind === "delegation"
          ? `SELECT 1 FROM current_delegations d WHERE d.case_id=? AND d.grant_id=? AND d.id=?
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=d.case_id AND archived=1)`
          : `SELECT 1 FROM care_delegations d JOIN guide_recoveries r ON r.original=d.target
 WHERE d.case_id=? AND d.grant_id=? AND r.id=? AND d.revision=0`,
      )
      .bind(ref.caseId, ref.grant, change.event)
      .first();
    return eligible ? "refresh" : "skip";
  }
  if (change.kind === "source" || change.kind === "snapshot") {
    // Corrections and changes in condition retire retries on the immediately
    // preceding snapshot. Later private changes must not notify this helper.
    if (
      access.scope === "manage" &&
      (await db
        .prepare(`SELECT 1 FROM patient_snapshots next
 JOIN patient_snapshots prior ON prior.case_id=next.case_id AND prior.revision=next.revision-1
 JOIN ai_runs r ON r.snapshot=prior.id AND r.case_id=prior.case_id
 JOIN care_delegations d ON d.target=r.id AND d.case_id=r.case_id AND d.revision=0
 WHERE next.case_id=? AND next.id=? AND d.grant_id=?
 AND NOT EXISTS(SELECT 1 FROM guide_recoveries WHERE original=r.id)`)
        .bind(ref.caseId, change.event, ref.grant)
        .first())
    )
      return "refresh";
    if (change.kind === "snapshot") return "skip";
    if (access.scope === "manage")
      return (await db
        .prepare(
          "SELECT 1 FROM care_delegations WHERE case_id=? AND grant_id=? AND target=? AND revision=?",
        )
        .bind(ref.caseId, ref.grant, change.document, change.revision)
        .first())
        ? "refresh"
        : "skip";
    if (access.scope !== "physician") return "skip";
    const old = await db
      .prepare(`SELECT 1 FROM source_assignments a JOIN record_decisions d ON a.decision=d.id
 JOIN assigned_physicians p ON a.grant_id=p.grant_id AND a.credential=p.credential
 WHERE a.case_id=? AND a.grant_id=? AND a.stopped IS NULL AND d.document=? AND d.revision=?`)
      .bind(ref.caseId, ref.grant, change.document, change.revision)
      .first();
    return old ? "refresh" : "skip";
  }
  if (
    change.kind === "membership" &&
    change.ended &&
    change.grant !== ref.grant
  ) {
    if (access.scope === "nurse") {
      const partner = await db
        .prepare(`SELECT 1 FROM care_transfers t
 JOIN care_escalations e ON e.id=t.item AND e.case_id=t.case_id
 JOIN care_grants g ON g.case_id=e.case_id AND g.id=? AND g.revoked IS NOT NULL
 WHERE t.case_id=? AND t.accepted IS NULL AND (
  (e.state='acknowledged' AND e.owner=? AND e.credential=? AND t.recipient=g.id)
  OR (e.state='backup' AND e.owner=g.id AND t.offer IS NOT NULL AND t.recipient=? AND t.credential=?))`)
        .bind(
          change.grant,
          ref.caseId,
          ref.grant,
          access.credential,
          ref.grant,
          access.credential,
        )
        .first();
      if (partner) return "refresh";
    }
    const shared = await db
      .prepare(`SELECT 1 FROM task_readers mine
 JOIN task_audience other ON other.task=mine.task AND other.case_id=mine.case_id
 JOIN care_grants g ON g.id=other.grant_id JOIN care_invitations i ON i.id=g.invitation
 WHERE mine.case_id=? AND mine.grant_id=? AND other.grant_id=?
 AND (g.revoked IS NOT NULL OR g.scope<>i.scope)
 UNION ALL SELECT 1 FROM visible_circle_readers r
 JOIN active_circle_audience other ON other.post=r.post JOIN care_grants g ON g.id=other.grant_id
 WHERE r.case_id=? AND r.grant_id=? AND other.grant_id=? AND g.revoked IS NOT NULL LIMIT 1`)
      .bind(
        ref.caseId,
        ref.grant,
        change.grant,
        ref.caseId,
        ref.grant,
        change.grant,
      )
      .first();
    if (shared) return "refresh";
  }
  if (
    change.kind === "membership" &&
    change.ended &&
    access.scope === "coordinate" &&
    change.grant &&
    change.grant !== ref.grant
  ) {
    const ended = await db
      .prepare(`SELECT c.enabled FROM support_choices c JOIN care_grants g ON g.id=c.grant_id
      WHERE c.case_id=? AND c.grant_id=? AND (g.revoked IS NOT NULL OR g.scope<>'coordinate') ORDER BY c.rowid DESC LIMIT 1`)
      .bind(ref.caseId, change.grant)
      .first<number>("enabled");
    return ended === 1 ? "refresh" : "skip";
  }
  if (change.kind === "membership")
    return change.grant === access.grant ? "refresh" : "skip";
  if (change.kind === "update")
    return (await db
      .prepare(
        "SELECT 1 FROM visible_circle_readers WHERE case_id=? AND post=? AND grant_id=?",
      )
      .bind(ref.caseId, change.post, ref.grant)
      .first())
      ? "refresh"
      : "skip";
  const shared = await db
    .prepare(
      "SELECT 1 FROM task_readers WHERE case_id=? AND task=? AND grant_id=?",
    )
    .bind(ref.caseId, change.task, ref.grant)
    .first();
  return shared ? "refresh" : "skip";
}

export function roomDelivery(rooms: DurableObjectNamespace) {
  return async (caseId: string, change: Change) => {
    const result = await rooms.getByName(caseId).fetch("https://room/hint", {
      method: "POST",
      body: JSON.stringify(change),
    });
    if (!result.ok) throw new Error("Refresh unavailable");
  };
}

// A lost queue acknowledgement can replay this hint. No patient content
// travels in the queue or in the WebSocket frame.
export async function relayRefreshes(
  db: D1Database,
  deliver: (caseId: string, change: Change) => Promise<void>,
  id: string | null = null,
  staff?: { subject: string; scope: string },
) {
  const due = await db
    .prepare(`SELECT i.id,i.case_id AS caseId,c.patient FROM room_intents i JOIN care_cases c ON c.id=i.case_id
 WHERE (? IS NULL OR i.id=?) AND i.due<=unixepoch()
 AND (? IS NULL OR EXISTS(SELECT 1 FROM care_grants g WHERE g.case_id=i.case_id AND g.member=? AND g.scope=?))
 ORDER BY i.due,i.id LIMIT 10`)
    .bind(
      id,
      id,
      staff?.subject ?? null,
      staff?.subject ?? null,
      staff?.scope ?? null,
    )
    .all<{ id: string; caseId: string; patient: string }>();
  let delayed = 0;
  for (const item of due.results) {
    try {
      await deliver(item.caseId, { kind: "private", actor: item.patient });
    } catch {
      await db
        .prepare("UPDATE room_intents SET due=unixepoch() WHERE id=?")
        .bind(item.id)
        .run();
      if (id) throw new Error("Room delivery unconfirmed");
      delayed++;
      continue;
    }
    await db.prepare("DELETE FROM room_intents WHERE id=?").bind(item.id).run();
  }
  return delayed;
}

// These refreshes can reach other readers of a task. A private Workflow
// refresh must never be widened to that audience, even for the same case.
export async function relayTaskRefreshes(
  db: D1Database,
  deliver: (caseId: string, change: Change) => Promise<void>,
) {
  return relayAudienceChanges(db, deliver, "task_refreshes");
}

export async function relayCircleRefreshes(
  db: D1Database,
  deliver: (caseId: string, change: Change) => Promise<void>,
) {
  return relayAudienceChanges(db, deliver, "circle_refreshes");
}

async function relayAudienceChanges(
  db: D1Database,
  deliver: (caseId: string, change: Change) => Promise<void>,
  table: "task_refreshes" | "circle_refreshes",
) {
  const due = await db
    .prepare(
      table === "circle_refreshes"
        ? "SELECT id,case_id caseId,post,grant_id AS changed FROM circle_refreshes WHERE due<=unixepoch() ORDER BY due,id LIMIT 10"
        : "SELECT id,case_id caseId,task FROM task_refreshes WHERE due<=unixepoch() ORDER BY due,id LIMIT 10",
    )
    .all<
      { id: string; caseId: string } & (
        | { post: string; changed: string }
        | { task: string }
      )
    >();
  let delayed = 0;
  for (const item of due.results) {
    try {
      await deliver(
        item.caseId,
        "task" in item
          ? { kind: "task", task: item.task }
          : { kind: "circleAudience", post: item.post, grant: item.changed },
      );
    } catch {
      await db
        .prepare(
          table === "task_refreshes"
            ? "UPDATE task_refreshes SET due=unixepoch()+5 WHERE id=?"
            : "UPDATE circle_refreshes SET due=unixepoch()+5 WHERE id=?",
        )
        .bind(item.id)
        .run();
      delayed++;
      continue;
    }
    await db
      .prepare(
        table === "task_refreshes"
          ? "DELETE FROM task_refreshes WHERE id=?"
          : "DELETE FROM circle_refreshes WHERE id=?",
      )
      .bind(item.id)
      .run();
  }
  return delayed;
}
