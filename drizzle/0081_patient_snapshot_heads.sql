CREATE TABLE patient_snapshot_heads (
 patient_id TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
 snapshot_id TEXT REFERENCES patient_context_snapshots(id) ON DELETE SET NULL,
 revision INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
INSERT INTO patient_snapshot_heads (patient_id,snapshot_id)
 SELECT patient_id,id FROM patient_context_snapshots s WHERE s.rowid=(SELECT s2.rowid FROM patient_context_snapshots s2 WHERE s2.patient_id=s.patient_id ORDER BY generated_at DESC,created_at DESC,rowid DESC LIMIT 1);
