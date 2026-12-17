import { and, eq, gt, isNotNull, type SQL, sql } from "drizzle-orm";
import type { Database } from "~/lib/database/db.server";
import { emailNotifications } from "~/lib/database/schema";

export async function beginEmailSubmission(
  db: Database,
  id: string,
  leaseToken: string,
  now: Date,
  guard: SQL,
) {
  const [owned] = await db
    .update(emailNotifications)
    .set({
      status: "submitting",
      leaseExpiresAt: null,
      lastError: "provider_submission_unconfirmed",
      updatedAt: now,
    })
    .where(
      and(
        eq(emailNotifications.id, id),
        eq(emailNotifications.status, "processing"),
        gt(emailNotifications.leaseExpiresAt, now),
        guard,
        eq(emailNotifications.leaseToken, leaseToken),
      ),
    )
    .returning({ id: emailNotifications.id });
  return Boolean(owned);
}

export async function recordEmailReceipt(
  db: Database,
  id: string,
  leaseToken: string,
  receipt: string,
  sentAt: Date,
) {
  const owned = and(
    eq(emailNotifications.id, id),
    eq(emailNotifications.status, "submitting"),
    eq(emailNotifications.leaseToken, leaseToken),
  );
  try {
    await db
      .update(emailNotifications)
      .set({
        status: "sent",
        providerMessageId: receipt,
        sentAt,
        updatedAt: sentAt,
        lastError: null,
        leaseToken: null,
        leaseExpiresAt: null,
      })
      .where(owned);
  } catch {
    // Preserve the provider's receipt even if publishing the sent state failed.
    await db
      .update(emailNotifications)
      .set({ providerMessageId: receipt, sentAt, updatedAt: sentAt })
      .where(owned);
  }
}

export async function reconcileAcceptedEmails(db: Database, id?: string) {
  await db
    .update(emailNotifications)
    .set({
      status: "sent",
      lastError: null,
      leaseToken: null,
      leaseExpiresAt: null,
      sentAt: sql`coalesce(${emailNotifications.sentAt}, ${emailNotifications.updatedAt}, unixepoch())`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(emailNotifications.status, "submitting"),
        isNotNull(emailNotifications.providerMessageId),
        id ? eq(emailNotifications.id, id) : undefined,
      ),
    );
}
