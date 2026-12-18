import type { Actor } from "./care.server";
import { acceptFixtureNotice, claimNotice } from "./delivery.server";
import {
  type HandoffReceipt,
  handoffReceipt,
  verifyHandoff,
} from "./handoff.server";
import { pageSize } from "./work.server";

export {
  applyCredential,
  type Discipline,
  reviewCredential,
} from "./credentials.server";
export async function teamInbox(
  db: D1Database,
  actor: Actor,
  caseId: string | null = null,
  offset = 0,
) {
  const statement =
    db.prepare(`SELECT e.id,e.case_id AS caseId,p.name patient,entry.recorded,owner.name assignee,max(0,(unixepoch()-entry.recorded)/60) waitMinutes,
 iif(s.userId=b.receiver,b.id,NULL) backupRequest,
 CASE WHEN s.userId=b.receiver THEN 'backupOffer' WHEN a.member<>s.userId THEN 'offered'
 WHEN e.state='open' AND e.due<=unixepoch() THEN 'overdue' ELSE e.state END state,e.revision,e.due,n.body text,r.urgent,
 iif(a.member=s.userId AND t.offer IS NULL,t.recipient,NULL) backup,backup.name backupName,
 CASE WHEN h.accepted IS NOT NULL THEN 'accepted' WHEN h.offer IS NOT NULL AND t.offer IS NULL THEN 'unavailable'
 WHEN h.offer IS NOT NULL THEN 'pending' END handoffStatus,
 v.item,v.offer,v.handoff,v.recipient,v.recipientCredential,v.offerDigest,v.offeredBy,v.offeredAt,v.acceptedDigest,v.acceptedAt
 FROM care_escalations e LEFT JOIN covered_nurses a ON a.grant_id=e.owner AND a.credential=e.credential AND e.state<>'backup'
 LEFT JOIN user owner ON owner.id=a.member AND owner.emailVerified=1 JOIN care_events entry ON entry.id=e.id
 LEFT JOIN eligible_transfers t ON t.item=e.id LEFT JOIN user backup ON t.receiver=backup.id
 LEFT JOIN pending_backup b ON b.item=e.id AND b.case_id=e.case_id
 JOIN session s ON (s.userId=owner.id OR (s.userId=t.receiver AND t.offer IS NOT NULL AND owner.id IS NOT NULL) OR s.userId=b.receiver)
 LEFT JOIN care_transfers h ON h.item=e.id AND e.state='acknowledged'
 AND NOT EXISTS(SELECT 1 FROM backup_requests r WHERE r.item=e.id AND r.accepted IS NOT NULL)
 LEFT JOIN (${handoffReceipt}) v ON v.item=e.id AND v.offer=h.offer
 JOIN user u ON u.id=s.userId JOIN care_cases c ON c.id=e.case_id
 JOIN user p ON p.id=c.patient JOIN symptom_checkins n ON n.id=e.id JOIN safety_receipts r ON r.id=n.id
 WHERE s.id=? AND s.expiresAt>unixepoch() AND u.emailVerified=1 AND s.userId=? AND e.state IN ('open','overdue','acknowledged','backup')
 AND (? IS NULL OR e.case_id=?) ORDER BY r.urgent DESC,e.due,e.id LIMIT ? OFFSET ?`);
  const limit = caseId === null ? pageSize + 1 : -1;
  const visible = [];
  // A withheld offer must not create a gap or a next-page hint. Count
  // only authorized, verified rows toward the caller's page offset.
  for (let cursor = 0; ; cursor += limit) {
    const { results } = await statement
      .bind(actor.session, actor.id, caseId, caseId, limit, cursor)
      .all<InboxRow>();
    for (const row of results) {
      const entry = await visibleItem(row);
      if (!entry) continue;
      if (offset > 0) {
        offset--;
        continue;
      }
      visible.push(entry);
      if (visible.length === limit) return visible;
    }
    if (limit < 0 || results.length < limit) return visible;
  }
}

type InboxRow = {
  assignee: string | null;
  backupRequest: string | null;
  waitMinutes: number;
  recorded: number;
  handoffStatus: "accepted" | "unavailable" | "pending" | null;
  id: string;
  caseId: string;
  patient: string;
  state: string;
  revision: number;
  due: number;
  text: string;
  urgent: number;
  backup: string | null;
  backupName: string | null;
} & (
  | HandoffReceipt
  | { [K in keyof HandoffReceipt]: K extends "revision" ? number : null }
);

async function visibleItem(row: InboxRow) {
  // Only these fields can cross the loader boundary. In particular, keep
  // request digests, credential IDs and the stored command on the server.
  const entry = {
    id: row.id,
    caseId: row.caseId,
    patient: row.patient,
    assignee: row.assignee,
    backupRequest: row.backupRequest,
    waitMinutes: row.waitMinutes,
    recorded: row.recorded,
    handoffStatus: row.handoffStatus,
    state: row.state,
    revision: row.revision,
    due: row.due,
    text: row.text,
    urgent: row.urgent,
    backup: row.backup,
    backupName: row.backupName,
  };
  const verified = row.item === null ? null : await verifyHandoff(row);
  if (!verified && entry.state === "offered") return null;
  if (verified) return { ...entry, ...verified };
  return {
    ...entry,
    ...(entry.handoffStatus
      ? { handoffStatus: "unverified" as const, backupName: null, backup: null }
      : {}),
    situation: null,
    background: null,
    assessment: null,
    recommendation: null,
    offeredBy: null,
    offeredAt: null,
    acceptedAt: null,
  };
}
export async function repairCoverage(db: D1Database) {
  await db
    .prepare(`INSERT INTO staff_grant_closures(grant_id,review,reason,recorded)
 SELECT grant_id,review,'expired',unixepoch() FROM expired_staff_grants ORDER BY expires,grant_id LIMIT 25`)
    .run();
  await db
    .prepare(`UPDATE care_tasks SET assignee=NULL,revision=revision+1 WHERE id IN(
 SELECT t.id FROM care_tasks t JOIN care_grants g ON g.id=t.assignee
 WHERE g.scope='navigator' AND NOT EXISTS(SELECT 1 FROM active_navigators n WHERE n.grant_id=t.assignee) ORDER BY t.id LIMIT 25)`)
    .run();
  await db
    .prepare(`UPDATE care_escalations SET state='backup',changed_by=NULL,revision=revision+1 WHERE id IN (
 SELECT e.id FROM care_escalations e WHERE state IN ('open','overdue','acknowledged') AND NOT EXISTS (
 SELECT 1 FROM covered_nurses n WHERE n.grant_id=e.owner AND n.credential=e.credential) ORDER BY due,id LIMIT 25)`)
    .run();
  await db
    .prepare(`UPDATE care_escalations SET state='overdue',changed_by=NULL,revision=revision+1 WHERE id IN (
 SELECT id FROM care_escalations WHERE state='open' AND due<=unixepoch() ORDER BY due,id LIMIT 25)`)
    .run();
}
// An injected transport is opaque. Its missing responses are never
// automatically retried. Only the local receipt store can fence old claims.
export async function dispatchIntent(
  db: D1Database,
  id: string,
  send?: (key: string) => Promise<string | null>,
) {
  const attempt = await claimNotice(db, id, send ? "opaque" : "fixture");
  if (!attempt) return;
  const receipt = send
    ? await send(id)
    : await acceptFixtureNotice(db, id, attempt);
  if (!receipt) return;
  await db
    .prepare(
      "UPDATE notification_intents SET state='sent',receipt=? WHERE id=? AND state='sending'",
    )
    .bind(receipt, id)
    .run();
}
