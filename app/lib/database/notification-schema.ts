import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { user } from "./identity-schema";
export const emailNotifications = sqliteTable(
  "email_notifications",
  {
    id: text("id").primaryKey(),
    recipientUserId: text("recipient_user_id").references(() => user.id, {
      onDelete: "cascade",
    }),
    to: text("to").notNull(),
    subject: text("subject").notNull(),
    template: text("template").notNull(),
    data: text("data"), // JSON string
    priority: text("priority", { enum: ["low", "normal", "high"] })
      .notNull()
      .default("normal"),
    scheduledAt: integer("scheduled_at", { mode: "timestamp" }),
    status: text("status", {
      enum: [
        "pending",
        "processing",
        "submitting",
        "sent",
        "failed",
        "cancelled",
      ],
    })
      .notNull()
      .default("pending"),
    retryCount: integer("retry_count").notNull().default(0),
    idempotencyKey: text("idempotency_key"),
    leaseExpiresAt: integer("lease_expires_at", { mode: "timestamp" }),
    lastError: text("last_error"),
    leaseToken: text("lease_token"),
    providerMessageId: text("provider_message_id"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }),
    sentAt: integer("sent_at", { mode: "timestamp" }),
  },
  (table) => [
    uniqueIndex("email_notifications_idempotency_unique")
      .on(table.idempotencyKey)
      .where(sql`${table.idempotencyKey} IS NOT NULL`),
    index("email_notifications_recipient_idx").on(table.recipientUserId),
    index("email_notifications_to_idx").on(table.to),
    index("email_notifications_status_idx").on(table.status),
    index("email_notifications_lease_idx").on(
      table.status,
      table.leaseExpiresAt,
    ),
    index("email_notifications_priority_idx").on(table.priority),
    index("email_notifications_scheduled_at_idx").on(table.scheduledAt),
    index("email_notifications_created_at_idx").on(table.createdAt),
  ],
);
