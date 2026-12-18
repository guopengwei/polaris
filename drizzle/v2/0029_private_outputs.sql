ALTER TABLE `care_documents` ADD `extraction_key` text;--> statement-breakpoint
ALTER TABLE `care_documents` ADD `extraction_digest` text;--> statement-breakpoint
ALTER TABLE `ai_artifacts` ADD `payload_key` text;--> statement-breakpoint
ALTER TABLE `ai_artifacts` ADD `payload_digest` text;
--> statement-breakpoint
-- Existing local rows retain their D1 projections. Only new publications
-- require immutable verified objects. Never synthesize missing history.
CREATE TRIGGER extraction_pointer BEFORE UPDATE OF extraction_key,extraction_digest,extracted,status ON care_documents
WHEN NEW.extraction_key IS NOT OLD.extraction_key OR NEW.extraction_digest IS NOT OLD.extraction_digest
 OR (OLD.status='pending' AND NEW.status='review')
BEGIN
 SELECT RAISE(ABORT,'invalid_extraction') WHERE OLD.status<>'pending' OR OLD.revision<>0 OR NEW.revision<>1
 OR NEW.status<>'review' OR NEW.extracted IS NULL OR NEW.digest<>OLD.digest
 OR length(NEW.extraction_digest) IS NOT 64 OR NEW.extraction_digest GLOB '*[^0-9a-f]*'
 OR NEW.extraction_key IS NOT ('cases/'||OLD.case_id||'/documents/'||OLD.id||'/'||OLD.digest||'/'||NEW.extraction_digest||'/extraction');
END;
--> statement-breakpoint
CREATE TRIGGER payload_pointer BEFORE INSERT ON ai_artifacts
BEGIN
 SELECT RAISE(ABORT,'invalid_payload') WHERE length(NEW.payload_digest) IS NOT 64
 OR NEW.payload_digest GLOB '*[^0-9a-f]*' OR NOT EXISTS(SELECT 1 FROM ai_runs r
 WHERE r.id=NEW.run AND NEW.payload_key='cases/'||r.case_id||'/artifacts/'||NEW.id||'/'||NEW.payload_digest||'/payload.json');
END;
--> statement-breakpoint
CREATE TRIGGER hold_private_outputs AFTER INSERT ON case_erasure
BEGIN
 INSERT OR IGNORE INTO erasure_manifest(case_id,object_key)
 SELECT case_id,extraction_key FROM care_documents WHERE case_id=NEW.case_id AND extraction_key IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM case_object_writes w WHERE w.case_id=NEW.case_id AND w.object_key=extraction_key)
 UNION SELECT r.case_id,a.payload_key FROM ai_artifacts a JOIN ai_runs r ON r.id=a.run
 WHERE r.case_id=NEW.case_id AND a.payload_key IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM case_object_writes w WHERE w.case_id=NEW.case_id AND w.object_key=a.payload_key);
END;
