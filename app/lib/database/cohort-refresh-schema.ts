import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
export const cohortRefreshProgress = sqliteTable("cohort_refresh_progress", {
  id: text("id").primaryKey(),
  campaignId: text("campaign_id"),
  afterPatientId: text("after_patient_id"),
  revision: integer("revision").notNull().default(0),
});
