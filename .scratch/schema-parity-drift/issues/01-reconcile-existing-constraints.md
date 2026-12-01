# Reconcile the six inherited Drizzle and migrated SQLite constraint differences

Status: needs-triage

Owner: database maintainer. Source: architecture governance PL-11, baseline through migration 0094.

The migrated database and Drizzle declarations contain the same 128 tables. Migrations 0084, 0085, 0089 and 0081 omit explicit NOT NULL on the text primary keys of caregiver_email_invitations, cohort_refresh_progress, llm_terminal_repairs and patient_snapshot_heads. Migration 0079 omits explicit NOT NULL on the integer primary key of message_mutation_clock. Migration 0063 gives llm_jobs.release_set_id the default ON DELETE NO ACTION while Drizzle declares RESTRICT. The current parity gate records their exact signatures.

1. Establish a read-only inventory of NULL text keys, duplicate or orphaned references, affected writers and any deferred parent deletes. Obtain environment-specific authorization for any remote inventory.
2. Decide whether each declaration or persisted constraint is the intended contract. Keep text keys and the integer rowid case distinct. Record the disposition of existing rows, including ownership, retention and rollback strategy before considering a table rebuild.
3. If a database change is approved, add a separate forward migration with active/rollback Worker compatibility, trigger/index preservation and staged validation. Keep all historical migrations intact.
4. Run the parity and local D1 contracts and update only the reviewed difference entries and digests. Preserve ledger, snapshot, terminal-intent and account deletion behavior.
