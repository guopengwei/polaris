import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { intents } from "./schema";

export const deliveryAttempts = sqliteTable(
  "delivery_attempts",
  {
    id: text("id").primaryKey(),
    intent: text("intent")
      .notNull()
      .references(() => intents.id, { onDelete: "cascade" }),
    ordinal: integer("ordinal").notNull(),
    transport: text("transport").notNull(),
    started: integer("started").notNull(),
    expires: integer("expires").notNull(),
  },
  (t) => [
    uniqueIndex("delivery_sequence").on(t.intent, t.ordinal),
    index("delivery_expiry").on(t.transport, t.expires, t.intent),
  ],
);

export const fixtureReceipts = sqliteTable("fixture_receipts", {
  id: text("id")
    .primaryKey()
    .references(() => intents.id),
  receipt: text("receipt").notNull().unique(),
  recorded: integer("recorded").notNull(),
  attempt: text("attempt").references(() => deliveryAttempts.id),
});
