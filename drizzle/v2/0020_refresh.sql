ALTER TABLE `ai_runs` ADD `contract` text DEFAULT 'fixture-guide-v1' NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_runs` ADD `audience` text DEFAULT 'private_patient' NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_runs` ADD `model` text DEFAULT 'local-verbatim' NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_runs` ADD `prompt` text DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE `ai_runs` ADD `release` text DEFAULT 'fixture-v1' NOT NULL;
--> statement-breakpoint
CREATE TRIGGER guide_admission BEFORE INSERT ON ai_runs
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.contract<>'fixture-guide-v1' OR NEW.model<>'local-verbatim'
 OR NEW.prompt<>'none' OR NEW.policy<>'simulation-v1' OR NEW.audience<>'private_patient' OR NEW.release<>'fixture-v1'
 OR NEW.language NOT IN ('en','zh','ar') OR NEW.state<>'reserved'
 OR NOT EXISTS(SELECT 1 FROM care_cases c JOIN care_events e ON c.id=e.case_id WHERE c.id=NEW.case_id
 AND c.patient=NEW.payer AND e.id=NEW.id AND
 ((NEW.price=1 AND NEW.generation=1 AND e.kind='guide' AND e.actor=c.patient)
 OR (NEW.price=0 AND NEW.generation=1 AND e.kind='refresh')
 OR (NEW.price=0 AND NEW.generation=2 AND e.kind='recover')))
 OR EXISTS(SELECT 1 FROM ai_runs WHERE case_id=NEW.case_id AND snapshot=NEW.snapshot AND language=NEW.language
 AND contract=NEW.contract AND state IN ('reserved','published'));
END;
--> statement-breakpoint
CREATE TRIGGER pin_guide BEFORE UPDATE OF snapshot,payer,language,policy,price,generation,case_id,contract,model,prompt,release,audience ON ai_runs
BEGIN
 SELECT RAISE(ABORT,'immutable_run');
END;
--> statement-breakpoint
-- For the single local standard family, use the last published language.
-- Scheduling is atomic with the snapshot. An empty head has no replacement.
CREATE TRIGGER refresh_guide AFTER INSERT ON patient_snapshots
WHEN json_array_length(NEW.sources)>0 AND EXISTS(
 SELECT 1 FROM ai_runs r WHERE r.case_id=NEW.case_id AND r.state='published' AND r.contract='fixture-guide-v1')
BEGIN
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 SELECT 'refresh-'||NEW.id,c.id,c.patient,'refresh:'||NEW.id,'refresh',NEW.id FROM care_cases c WHERE c.id=NEW.case_id;
 INSERT INTO ai_runs(id,case_id,snapshot,payer,language,policy,price,generation,state)
 SELECT 'refresh-'||NEW.id,NEW.case_id,NEW.id,r.payer,r.language,r.policy,0,1,'reserved'
 FROM ai_runs r WHERE r.case_id=NEW.case_id AND r.state='published' AND r.contract='fixture-guide-v1'
 ORDER BY r.rowid DESC LIMIT 1;
END;
--> statement-breakpoint
CREATE TRIGGER guard_guide_publication BEFORE INSERT ON ai_artifacts
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE NOT EXISTS(
 SELECT 1 FROM ai_runs r JOIN patient_snapshots p ON p.id=r.snapshot AND p.case_id=r.case_id
 WHERE r.id=NEW.run AND r.state='reserved' AND r.contract='fixture-guide-v1' AND r.model='local-verbatim'
 AND r.audience='private_patient' AND r.release='fixture-v1' AND r.prompt='none'
 AND p.revision=(SELECT max(revision) FROM patient_snapshots WHERE case_id=r.case_id)
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=r.case_id AND archived=1)
 AND json_array_length(NEW.citations)=json_array_length(p.sources) AND json_array_length(p.sources)>0
 AND (SELECT count(DISTINCT f.id) FROM json_each(NEW.citations) q JOIN record_decisions f ON f.id=q.value->>'decision'
 JOIN care_documents d ON d.id=f.document AND d.revision=f.revision AND d.case_id=r.case_id AND d.status='accepted'
 JOIN json_each(p.sources) s ON s.value=f.id WHERE f.quote=q.value->>'quote' AND f.report_date=q.value->>'date'
 AND d.id=q.value->>'document' AND instr(d.extracted,f.quote)>0
 AND (q.value->>'helper')=EXISTS(SELECT 1 FROM helper_events h WHERE h.id=f.id))=json_array_length(p.sources));
END;
--> statement-breakpoint
CREATE TRIGGER fixed_guide BEFORE UPDATE ON ai_artifacts
BEGIN
 SELECT RAISE(ABORT,'immutable_guide');
END;
