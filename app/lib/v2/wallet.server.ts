import { type Actor, CareError } from "./care.server";

type Entry = {
  position: number;
  kind:
    | "payment"
    | "refund"
    | "reserve"
    | "published"
    | "release"
    | "adjustment";
  amount: number;
  recorded: number;
};

// Read one snapshot even when a hold settles during navigation. Project
// only the account owner's amounts. No case, run or provider identifiers.
export async function walletActivity(db: D1Database, actor: Actor) {
  const { results } = await db
    .prepare(`WITH owner AS (
 SELECT u.id FROM user u JOIN session s ON u.id=s.userId
 WHERE u.emailVerified=1 AND u.id=? AND s.id=? AND s.expiresAt>unixepoch()
 ), recent AS (
 SELECT row_number() OVER (ORDER BY l.rowid) position,l.amount,l.recorded,
 CASE WHEN l.effect GLOB 'payment:*' THEN 'payment'
 WHEN l.effect GLOB 'refund:*' THEN 'refund'
 WHEN l.effect GLOB 'reserve:*' THEN 'reserve'
 WHEN l.effect GLOB 'published:*' THEN 'published'
 WHEN l.id GLOB 'settle:*' AND l.amount>0 THEN 'release'
 ELSE 'adjustment' END kind
 FROM credit_ledger l JOIN owner o ON l.payer=o.id ORDER BY l.rowid DESC LIMIT 20
 )
 SELECT (SELECT coalesce(sum(amount),0) FROM credit_ledger WHERE payer=o.id) balance,
 r.position,r.amount,r.recorded,r.kind FROM owner o LEFT JOIN recent r ON true ORDER BY r.position DESC`)
    .bind(actor.id, actor.session)
    .all<Entry & { balance: number }>();
  if (!results[0]) throw new CareError(403);
  return {
    balance: results[0].balance,
    recent: results.flatMap(({ position, kind, amount, recorded }) =>
      kind ? [{ position, kind, amount, recorded }] : [],
    ),
  };
}
