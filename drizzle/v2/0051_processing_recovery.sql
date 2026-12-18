ALTER TABLE `care_documents` ADD `repair_count` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `care_documents` ADD `timed_out` integer;--> statement-breakpoint
ALTER TABLE `guide_translations` ADD `repair_count` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `guide_translations` ADD `timed_out` integer;--> statement-breakpoint
ALTER TABLE `artifact_pdfs` ADD `repair_count` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `artifact_pdfs` ADD `timed_out` integer;--> statement-breakpoint
ALTER TABLE `ai_runs` ADD `repair_count` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
-- The local clocks begin at acceptance, guide publication and translation
-- request respectively. Retries and upgrades never restart a clock.
CREATE VIEW document_work AS
 SELECT d.id,d.repair_count,e.recorded+900 deadline FROM care_documents d
 JOIN care_events e ON e.id=d.id AND e.case_id=d.case_id
 WHERE d.status='pending' AND d.revision=0
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=d.case_id AND archived=1);
--> statement-breakpoint
CREATE VIEW pdf_work AS
 SELECT p.artifact id,p.repair_count,a.published+900 deadline FROM artifact_pdfs p
 JOIN ai_artifacts a ON a.id=p.artifact JOIN current_guides g ON g.id=p.artifact
 WHERE p.state='pending';
--> statement-breakpoint
CREATE VIEW translation_jobs AS
 SELECT t.id,t.repair_count,e.recorded+900 deadline FROM current_translations t
 JOIN care_events e ON e.id=t.id AND e.case_id=t.case_id WHERE t.state='pending';
--> statement-breakpoint
CREATE TRIGGER fixed_processing_clock BEFORE UPDATE OF recorded ON care_events
WHEN EXISTS(SELECT 1 FROM care_documents WHERE id=OLD.id)
 OR EXISTS(SELECT 1 FROM guide_translations WHERE id=OLD.id)
BEGIN
 SELECT RAISE(ABORT,'immutable_deadline');
END;
--> statement-breakpoint
CREATE TRIGGER document_clock BEFORE UPDATE OF status,timed_out ON care_documents
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE OLD.status='failed' OR NEW.status='pending'
 OR (OLD.status='pending' AND (NEW.revision<>1 OR NEW.status NOT IN ('original','review','failed')
 OR NOT EXISTS(SELECT 1 FROM document_work WHERE id=OLD.id AND (NEW.status='failed' OR deadline>unixepoch()))))
 OR (NEW.timed_out IS NOT NULL AND (NEW.status<>'failed' OR NEW.timed_out<>unixepoch()
 OR NOT EXISTS(SELECT 1 FROM document_work WHERE id=OLD.id AND deadline<=NEW.timed_out)));
END;
--> statement-breakpoint
CREATE TRIGGER pdf_clock BEFORE UPDATE OF artifact,state,object_key,digest,timed_out ON artifact_pdfs
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE OLD.state<>'pending' OR NEW.artifact<>OLD.artifact
 OR NEW.state NOT IN ('ready','failed')
 OR NOT EXISTS(SELECT 1 FROM pdf_work WHERE id=OLD.artifact AND (NEW.state='failed' OR deadline>unixepoch()))
 OR (NEW.state='failed' AND (NEW.object_key IS NOT NULL OR NEW.digest IS NOT NULL))
 OR (NEW.timed_out IS NOT NULL AND (NEW.state<>'failed' OR NEW.timed_out<>unixepoch()
 OR NOT EXISTS(SELECT 1 FROM pdf_work WHERE id=OLD.artifact AND deadline<=NEW.timed_out)));
END;
--> statement-breakpoint
CREATE TRIGGER translation_clock BEFORE UPDATE OF state,timed_out ON guide_translations
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE OLD.state<>'pending'
 OR (NEW.state IN ('ready','fallback') AND NOT EXISTS(
 SELECT 1 FROM translation_jobs WHERE id=OLD.id AND deadline>unixepoch()))
 OR (NEW.timed_out IS NOT NULL AND (NEW.state<>'failed' OR NEW.timed_out<>unixepoch()
 OR NOT EXISTS(SELECT 1 FROM translation_jobs WHERE id=OLD.id AND deadline<=NEW.timed_out)));
END;
