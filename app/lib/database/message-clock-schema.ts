import { sql } from "drizzle-orm";
import { check, integer, sqliteTable } from "drizzle-orm/sqlite-core";
export const messageMutationClock = sqliteTable(
  "message_mutation_clock",
  { id: integer("id").primaryKey(), revision: integer("revision").notNull() },
  (table) => [check("message_mutation_clock_singleton", sql`${table.id}=1`)],
);
