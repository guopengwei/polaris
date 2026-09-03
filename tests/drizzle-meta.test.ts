import { existsSync, readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

type DrizzleJournal = {
  entries: Array<{
    idx: number;
    tag: string;
  }>;
};

type DrizzleSnapshot = {
  id: string;
  prevId: string;
};

describe("drizzle metadata", () => {
  it("allows each trial-search job to own its localized PDF", () => {
    const migration = readFileSync(
      "drizzle/0060_make_trial_pdfs_job_scoped.sql",
      "utf8",
    );

    expect(migration.trim()).toBe(
      "DROP INDEX `trial_search_pdfs_patient_context_unique`;",
    );
  });

  it("assigns stable credential and Google account issuers", () => {
    const migration = readFileSync(
      "drizzle/0053_better_auth_account_issuers.sql",
      "utf8",
    );
    expect(migration).toContain("'local:credential'");
    expect(migration).toContain("'https://accounts.google.com'");
    expect(migration).toContain(
      "CREATE UNIQUE INDEX `account_issuer_accountId_uidx`",
    );
  });

  it("keeps condition analysis orchestration v2 additive and auditable", () => {
    const migration = readFileSync(
      "drizzle/0047_condition_analysis_orchestration_v2.sql",
      "utf8",
    );

    expect(migration).toContain("CREATE TABLE `run_all_child_dependencies`");
    expect(migration).toContain("CREATE TABLE `run_all_events`");
    expect(migration).toContain(
      "ALTER TABLE `run_all_runs` ADD `patient_snapshot_id`",
    );
    expect(migration).toContain(
      "ALTER TABLE `run_all_child_jobs` ADD `max_execution_attempts` integer DEFAULT 3 NOT NULL",
    );
    expect(migration).not.toMatch(/DROP TABLE|DELETE FROM|UPDATE `run_all_/u);
  });
  it("keeps migrations compatible with remote D1 authorization", () => {
    const migrations = readdirSync("drizzle")
      .filter((file) => file.endsWith(".sql"))
      .map((file) => readFileSync(`drizzle/${file}`, "utf8"));

    for (const migration of migrations) {
      expect(migration).not.toMatch(/CREATE\s+TEMP(?:ORARY)?\s+TABLE/i);
    }
  });

  it("tracks every checked-in SQL migration in the journal", () => {
    const journal = JSON.parse(
      readFileSync("drizzle/meta/_journal.json", "utf8"),
    ) as DrizzleJournal;
    const sqlMigrations = readdirSync("drizzle")
      .filter((file) => file.endsWith(".sql"))
      .map((file) => file.replace(/\.sql$/, ""))
      .sort();

    expect(journal.entries.map((entry) => entry.tag)).toEqual(sqlMigrations);
    expect(journal.entries.map((entry) => entry.idx)).toEqual(
      sqlMigrations.map((_, index) => index),
    );
  });

  it("keeps the latest snapshot aligned with the latest migration tag", () => {
    const journal = JSON.parse(
      readFileSync("drizzle/meta/_journal.json", "utf8"),
    ) as DrizzleJournal;
    const latestTag = journal.entries.at(-1)?.tag;

    expect(latestTag).toBeDefined();
    expect(
      existsSync(`drizzle/meta/${latestTag?.slice(0, 4)}_snapshot.json`),
    ).toBe(true);
  });

  it("links the latest snapshot to the previous snapshot id", () => {
    const journal = JSON.parse(
      readFileSync("drizzle/meta/_journal.json", "utf8"),
    ) as DrizzleJournal;
    const latestTag = journal.entries.at(-1)?.tag;
    const previousTag = journal.entries.at(-2)?.tag;

    expect(latestTag).toBeDefined();
    expect(previousTag).toBeDefined();

    const latest = JSON.parse(
      readFileSync(
        `drizzle/meta/${latestTag?.slice(0, 4)}_snapshot.json`,
        "utf8",
      ),
    ) as DrizzleSnapshot;
    const previous = JSON.parse(
      readFileSync(
        `drizzle/meta/${previousTag?.slice(0, 4)}_snapshot.json`,
        "utf8",
      ),
    ) as DrizzleSnapshot;

    expect(latest.id).not.toBe(previous.id);
    expect(latest.prevId).toBe(previous.id);
  });

  it("creates the patient document upload link table", () => {
    const migration = readFileSync(
      "drizzle/0023_add_patient_document_upload_links.sql",
      "utf8",
    );

    expect(migration).toContain("CREATE TABLE `patient_document_upload_links`");
    expect(migration).toContain("`token_hash` text NOT NULL");
    expect(migration).toContain(
      "patient_document_upload_links_token_hash_unique",
    );
    expect(migration).toContain(
      "patient_document_upload_links_active_patient_unique",
    );
  });

  it("creates document recovery batch and page tables", () => {
    const migration = readFileSync(
      "drizzle/0025_add_document_recovery_tables.sql",
      "utf8",
    );

    expect(migration).toContain("CREATE TABLE `document_recovery_batches`");
    expect(migration).toContain("CREATE TABLE `document_recovery_pages`");
    expect(migration).toContain("`recovered_document_id` text NOT NULL");
    expect(migration).toContain("`page_number` integer NOT NULL");
    expect(migration).toContain("document_recovery_pages_batch_page_unique");
  });

  it("adds document latest-insight and entity uniqueness indexes", () => {
    const migration = readFileSync(
      "drizzle/0029_document_pipeline_foundation_indexes.sql",
      "utf8",
    );

    expect(migration).toContain("document_insights_document_updated_idx");
    expect(migration).toContain("document_entities_document_type_value_unique");
  });

  it("adds guarded document status and upload recovery migration state", () => {
    const migration = readFileSync(
      "drizzle/0030_document_status_upload_reliability.sql",
      "utf8",
    );

    expect(migration).toContain("status_version");
    expect(migration).toContain("document_upload_attempts");
    expect(migration).toContain("queue_enqueued_at");
    expect(migration).not.toContain("BEGIN");
    expect(migration).not.toContain("COMMIT");
  });

  it("adds durable dispatch state without rebuilding unrelated tables", () => {
    const llmMigration = readFileSync(
      "drizzle/0057_durable_llm_job_dispatch.sql",
      "utf8",
    );
    expect(llmMigration).toContain("dispatch_generation");
    expect(llmMigration).toContain("queue_enqueued_at");
    expect(llmMigration).not.toMatch(/DROP TABLE|BEGIN|COMMIT/u);

    const campaignMigration = readFileSync(
      "drizzle/0058_durable_campaign_export_dispatch.sql",
      "utf8",
    );
    expect(campaignMigration).toContain("campaign_export_jobs_dispatch_idx");
    expect(campaignMigration).toContain("last_dispatch_error");
    expect(campaignMigration).not.toMatch(/DROP TABLE|BEGIN|COMMIT/u);
  });

  it("adds document insight artifact references", () => {
    const migration = readFileSync(
      "drizzle/0031_document_artifact_storage_metadata.sql",
      "utf8",
    );

    expect(migration).toContain("extracted_text_storage_key");
    expect(migration).toContain("markdown_storage_key");
    expect(migration).toContain("artifact_metadata");
    expect(migration).toContain("schema_version");
    expect(migration).not.toContain("BEGIN");
    expect(migration).not.toContain("COMMIT");
  });

  it("adds analysis lineage table", () => {
    const migration = readFileSync("drizzle/0032_analysis_lineage.sql", "utf8");

    expect(migration).toContain("CREATE TABLE `analysis_lineage`");
    expect(migration).toContain("analysis_lineage_unique");
    expect(migration).toContain("analysis_lineage_patient_context_idx");
    expect(migration).toContain("analysis_lineage_document_idx");
    expect(migration).not.toContain("BEGIN");
    expect(migration).not.toContain("COMMIT");
  });

  it("adds document date provenance fields and patient review indexes", () => {
    const migration = readFileSync(
      "drizzle/0033_document_date_provenance.sql",
      "utf8",
    );

    expect(migration).toContain(
      "ALTER TABLE documents ADD COLUMN document_date_source TEXT",
    );
    expect(migration).toContain(
      "ALTER TABLE documents ADD COLUMN document_date_confidence TEXT",
    );
    expect(migration).toContain(
      "ALTER TABLE documents ADD COLUMN document_date_note TEXT",
    );
    expect(migration).toContain(
      "ALTER TABLE timeline_events ADD COLUMN event_date_source TEXT NOT NULL DEFAULT 'legacy_unknown'",
    );
    expect(migration).toContain(
      "ALTER TABLE timeline_events ADD COLUMN event_date_confidence TEXT NOT NULL DEFAULT 'unknown'",
    );
    expect(migration).toContain(
      "ALTER TABLE timeline_events ADD COLUMN event_date_note TEXT",
    );
    expect(migration).toContain(
      "ALTER TABLE biomarker_results ADD COLUMN observed_at_source TEXT NOT NULL DEFAULT 'legacy_unknown'",
    );
    expect(migration).toContain(
      "ALTER TABLE biomarker_results ADD COLUMN observed_at_confidence TEXT NOT NULL DEFAULT 'unknown'",
    );
    expect(migration).toContain(
      "ALTER TABLE biomarker_results ADD COLUMN observed_at_note TEXT",
    );
    expect(migration).toContain(
      "ON documents(patient_id, document_date_confidence)",
    );
    expect(migration).toContain(
      "ON timeline_events(patient_id, event_date_confidence)",
    );
    expect(migration).toContain(
      "ON biomarker_results(patient_id, observed_at_confidence)",
    );
    expect(migration).not.toContain("BEGIN");
    expect(migration).not.toContain("COMMIT");
  });

  it("updates the report default without rewriting model provenance", () => {
    const migration = readFileSync(
      "drizzle/0045_update_gemini_models_to_gemini_3_7_flash.sql",
      "utf8",
    );

    expect(migration).toContain(
      `\`model\` text DEFAULT '${["gemini", "3.7", "flash"].join("-")}' NOT NULL`,
    );
    expect(migration).toContain('"citation_count", "model", "metadata"');
    expect(migration).not.toContain("UPDATE `deep_search_reports`");
    expect(migration).not.toContain("UPDATE `guideline_analysis_runs`");
    expect(migration).not.toContain("UPDATE `second_opinion_reports`");
    expect(migration).not.toContain("UPDATE `molecular_tumor_board_reports`");
    expect(migration).not.toContain("BEGIN");
    expect(migration).not.toContain("COMMIT");
  });

  it("moves the report default to Gemini 3.8 without rewriting provenance", () => {
    const migration = readFileSync(
      "drizzle/0059_update_gemini_models_to_gemini_3_8_flash.sql",
      "utf8",
    );

    expect(migration).toContain(
      "`model` text DEFAULT 'gemini-3.8-flash' NOT NULL",
    );
    expect(migration).toContain('"citation_count", "model", "metadata"');
    expect(migration).not.toContain("UPDATE `deep_search_reports`");
    expect(migration).not.toContain("BEGIN");
    expect(migration).not.toContain("COMMIT");
  });

  it("adds the opt-in trigger credit ledger and payout membership guard", () => {
    const migration = readFileSync(
      "drizzle/0046_d1_trigger_credit_ledger.sql",
      "utf8",
    );
    expect(migration).toContain("mutation_mode");
    expect(migration).toContain("source_transaction_id");
    expect(migration).toContain("credit_transactions_trigger_v1_validate");
    expect(migration).toContain("credit_transactions_trigger_v1_apply");
    expect(migration).toContain("payment_batch_items_ledger_unique");
    expect(migration).toContain("SELECT (CASE");
    expect(migration).toContain("END);\nEND;--> statement-breakpoint");
    const applyTrigger = migration.slice(
      migration.indexOf(
        "CREATE TRIGGER `credit_transactions_trigger_v1_apply`",
      ),
    );
    expect(applyTrigger).not.toMatch(/\bCASE\b/u);
    expect(migration).not.toContain("BEGIN TRANSACTION");
    expect(migration).not.toMatch(/\bCOMMIT\b/u);
  });

  it("hardens public managed-patient upload links and records submissions", () => {
    const migration = readFileSync(
      "drizzle/0036_managed_patient_upload_link_hardening.sql",
      "utf8",
    );

    expect(migration).toContain(
      "CREATE TABLE `patient_document_upload_submissions`",
    );
    expect(migration).toContain("`principal_type` text");
    expect(migration).toContain("`billing_user_id` text");
    expect(migration).toContain(
      "ALTER TABLE `patient_document_upload_links` ADD `expires_at`",
    );
    expect(migration).toContain(
      "ALTER TABLE `patient_document_upload_links` ADD `max_uses`",
    );
    expect(migration).toContain(
      "ALTER TABLE `patient_document_upload_links` ADD `max_bytes`",
    );
    expect(migration).toContain("WHERE `status` = 'active'");
  });

  it("rebuilds Better Auth rate-limit state with one valid row per key", () => {
    const migration = readFileSync(
      "drizzle/0037_auth_rate_limit_atomicity.sql",
      "utf8",
    );

    expect(migration).toContain("CREATE TABLE `__new_rateLimit`");
    expect(migration).toContain("`key` text NOT NULL");
    expect(migration).toContain("`count` integer NOT NULL");
    expect(migration).toContain("`lastRequest` integer NOT NULL");
    expect(migration).toContain("row_number() OVER");
    expect(migration).toContain("PARTITION BY `key`");
    expect(migration).toContain("typeof(`key`) = 'text'");
    expect(migration).toContain("typeof(`count`) = 'integer'");
    expect(migration).toContain("typeof(`lastRequest`) = 'integer'");
    expect(migration).toContain(
      "CREATE UNIQUE INDEX `rateLimit_key_unique` ON `rateLimit` (`key`)",
    );
    expect(migration).not.toContain("PRAGMA");
    expect(migration).not.toContain("BEGIN");
    expect(migration).not.toContain("COMMIT");
  });

  it("versions analysis artifacts and adds auditable free-upgrade grants", () => {
    const migration = readFileSync(
      "drizzle/0038_analysis_report_v2.sql",
      "utf8",
    );

    expect(migration).toContain(
      "CREATE TABLE `analysis_report_upgrade_grants`",
    );
    expect(migration).toContain(
      "analysis_report_upgrade_grants_version_unique",
    );
    expect(migration).toContain(
      "ALTER TABLE `guideline_analysis_runs` ADD `prompt_version` integer DEFAULT 1 NOT NULL",
    );
    expect(migration).toContain(
      "ALTER TABLE `second_opinion_reports` ADD `schema_version` integer DEFAULT 1 NOT NULL",
    );
    expect(migration).toContain(
      "trial_matching_jobs_active_patient_version_unique",
    );
    expect(migration).toContain(
      "ALTER TABLE `trial_matching_jobs` ADD `language` text DEFAULT 'en' NOT NULL",
    );
    expect(migration).toContain("deep_search_reports_generation_key_unique");
    expect(migration).toContain(
      "molecular_tumor_board_reports_generation_key_unique",
    );
    expect(migration).not.toContain("BEGIN");
    expect(migration).not.toContain("COMMIT");
  });
});
