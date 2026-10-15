-- Clinical mutations and their rebuild intent commit in the same statement.
ALTER TABLE patient_snapshot_heads ADD COLUMN dirty INTEGER NOT NULL DEFAULT 0;
ALTER TABLE patient_snapshot_heads ADD COLUMN refresh_attempted_at INTEGER;
CREATE INDEX patient_snapshot_heads_dirty_idx ON patient_snapshot_heads(dirty, refresh_attempted_at);
CREATE TRIGGER snapshot_dirty_patient_profiles_insert
AFTER INSERT ON patient_profiles
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_patient_profiles_update
AFTER UPDATE ON patient_profiles
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_patient_profiles_delete
AFTER DELETE ON patient_profiles
WHEN EXISTS (SELECT 1 FROM user WHERE id = OLD.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (OLD.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_patient_self_reports_insert
AFTER INSERT ON patient_self_reports
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_patient_self_reports_update
AFTER UPDATE ON patient_self_reports
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_patient_self_reports_delete
AFTER DELETE ON patient_self_reports
WHEN EXISTS (SELECT 1 FROM user WHERE id = OLD.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (OLD.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_biomarker_results_insert
AFTER INSERT ON biomarker_results
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_biomarker_results_update
AFTER UPDATE ON biomarker_results
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_biomarker_results_delete
AFTER DELETE ON biomarker_results
WHEN EXISTS (SELECT 1 FROM user WHERE id = OLD.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (OLD.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_timeline_events_insert
AFTER INSERT ON timeline_events
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_timeline_events_update
AFTER UPDATE ON timeline_events
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_timeline_events_delete
AFTER DELETE ON timeline_events
WHEN EXISTS (SELECT 1 FROM user WHERE id = OLD.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (OLD.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_document_entities_insert
AFTER INSERT ON document_entities
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_document_entities_update
AFTER UPDATE ON document_entities
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_document_entities_delete
AFTER DELETE ON document_entities
WHEN EXISTS (SELECT 1 FROM user WHERE id = OLD.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (OLD.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_document_insights_insert
AFTER INSERT ON document_insights
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_document_insights_update
AFTER UPDATE ON document_insights
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_document_insights_delete
AFTER DELETE ON document_insights
WHEN EXISTS (SELECT 1 FROM user WHERE id = OLD.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (OLD.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_documents_insert
AFTER INSERT ON documents
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_documents_update
AFTER UPDATE ON documents
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_documents_delete
AFTER DELETE ON documents
WHEN EXISTS (SELECT 1 FROM user WHERE id = OLD.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (OLD.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_patient_condition_decisions_insert
AFTER INSERT ON patient_condition_decisions
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_patient_condition_decisions_update
AFTER UPDATE ON patient_condition_decisions
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_patient_condition_decisions_delete
AFTER DELETE ON patient_condition_decisions
WHEN EXISTS (SELECT 1 FROM user WHERE id = OLD.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (OLD.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_todo_insert
AFTER INSERT ON todo
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_todo_update
AFTER UPDATE ON todo
WHEN EXISTS (SELECT 1 FROM user WHERE id = NEW.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (NEW.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
CREATE TRIGGER snapshot_dirty_todo_delete
AFTER DELETE ON todo
WHEN EXISTS (SELECT 1 FROM user WHERE id = OLD.patient_id)
BEGIN
  INSERT INTO patient_snapshot_heads(patient_id, snapshot_id, revision, dirty)
  VALUES (OLD.patient_id, NULL, 1, 1)
  ON CONFLICT(patient_id) DO UPDATE SET revision = revision + 1, dirty = 1;
END;
UPDATE patient_snapshot_heads SET dirty = 1, revision = revision + 1;
