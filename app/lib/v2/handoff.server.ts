import { commandDigest } from "./command-digest";
import { command } from "./commands";

// Historical attribution is independent of today's roster. Callers must
// separately authorize the reader. Never reconstruct an unknown sender grant.
export const handoffReceipt = `SELECT t.item,t.case_id,e.revision,t.offer,t.handoff,t.recipient,
 t.credential recipientCredential,g.member receiver,o.digest offerDigest,u.name offeredBy,
 o.recorded offeredAt,a.digest acceptedDigest,a.recorded acceptedAt
 FROM care_transfers t
 JOIN care_escalations e ON e.id=t.item AND e.case_id=t.case_id AND e.state='acknowledged'
 JOIN care_events o ON o.id=t.offer AND o.kind='handoff' AND o.case_id=t.case_id
 JOIN user u ON u.id=o.actor
 JOIN escalation_history h ON h.item=t.item AND h.revision=e.revision-(t.accepted IS NOT NULL)
 AND h.state='acknowledged' AND h.actor=o.actor AND h.recorded=o.recorded
 AND ((h.origin='captured' AND h.transfer_event=t.offer) OR (h.origin='migrated' AND h.transfer_event IS NULL))
 JOIN care_grants s ON s.id=h.owner AND s.case_id=t.case_id AND s.member=o.actor
 JOIN credential_reviews c ON c.id=h.credential AND c.subject=s.member AND c.scope='nurse' AND c.approved=1
 JOIN care_grants g ON g.id=t.recipient AND g.case_id=t.case_id AND g.member<>s.member
 JOIN credential_reviews r ON r.id=t.credential AND r.subject=g.member AND r.scope='nurse' AND r.approved=1
 LEFT JOIN care_events a ON a.id=t.accepted AND a.kind='takeover' AND a.case_id=t.case_id AND a.actor=g.member
 LEFT JOIN escalation_history k ON k.item=t.item AND k.revision=e.revision AND k.state='acknowledged'
 AND k.actor=a.actor AND k.recorded=a.recorded AND k.transfer_event=a.id AND k.origin='captured'
 WHERE (t.accepted IS NULL AND e.owner=h.owner AND e.credential=h.credential AND e.changed_by=h.actor)
 OR (t.accepted IS NOT NULL AND k.owner=t.recipient AND k.credential=t.credential
 AND e.owner=k.owner AND e.credential=k.credential AND e.changed_by=k.actor)`;

export type HandoffReceipt = {
  item: string;
  revision: number;
  offer: string;
  handoff: string;
  recipient: string;
  recipientCredential: string;
  offerDigest: string;
  offeredBy: string;
  offeredAt: number;
  acceptedDigest: string | null;
  acceptedAt: number | null;
};

export async function verifyHandoff(receipt: HandoffReceipt) {
  let raw: unknown;
  try {
    raw = JSON.parse(receipt.handoff);
  } catch {
    return null;
  }
  const parsed = command.safeParse(raw);
  if (!parsed.success || parsed.data.kind !== "handoff") return null;
  const input = parsed.data;
  const revision = input.revision + 1;
  if (
    input.item !== receipt.item ||
    input.backup !== receipt.recipient ||
    revision + Number(receipt.acceptedAt !== null) !== receipt.revision ||
    JSON.stringify(input) !== receipt.handoff ||
    (await commandDigest(input)) !== receipt.offerDigest
  )
    return null;
  if (
    receipt.acceptedAt !== null &&
    (await commandDigest({ kind: "takeover", item: input.item, revision })) !==
      receipt.acceptedDigest
  )
    return null;
  const { situation, background, assessment, recommendation } = input;
  return {
    situation,
    background,
    assessment,
    recommendation,
    offeredBy: receipt.offeredBy,
    offeredAt: receipt.offeredAt,
    acceptedAt: receipt.acceptedAt,
  };
}
