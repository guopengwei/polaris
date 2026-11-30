import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { user } from "./identity-schema";
export const caregiverEmailInvitations = sqliteTable(
  "caregiver_email_invitations",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    relationship: text("relationship"),
    invitedBy: text("invited_by").references(() => user.id, {
      onDelete: "set null",
    }),
    invitedAt: integer("invited_at", { mode: "timestamp" }).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    status: text("status", { enum: ["pending", "revoked"] })
      .notNull()
      .default("pending"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
    legacyUserId: text("legacy_user_id"),
  },
  (table) => [
    uniqueIndex("caregiver_email_invitation_unique").on(
      table.patientId,
      table.email,
    ),
  ],
);
