CREATE TABLE `guide_translations` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`artifact` text NOT NULL,
	`revision` integer NOT NULL,
	`requested` text NOT NULL,
	`effective` text,
	`source` text,
	`reason` text,
	`model` text NOT NULL,
	`version` text NOT NULL,
	`state` text NOT NULL,
	`lines` text,
	`generated` integer,
	`review` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`artifact`) REFERENCES `ai_artifacts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`review`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`revision`) REFERENCES `patient_snapshots`(`case_id`,`revision`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "translation_state" CHECK("guide_translations"."state" IN ('pending','ready','fallback','failed','superseded'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guide_translations_review_unique` ON `guide_translations` (`review`);--> statement-breakpoint
CREATE UNIQUE INDEX `translation_language` ON `guide_translations` (`artifact`,`requested`);--> statement-breakpoint
CREATE INDEX `translation_work` ON `guide_translations` (`state`,`id`);
--> statement-breakpoint
-- The canonical guide is verbatim. Switching interface language or
-- requesting another derivative must never reserve another guide credit.
CREATE TRIGGER one_guide_per_snapshot BEFORE INSERT ON ai_runs
WHEN NEW.price>0 AND EXISTS(SELECT 1 FROM ai_runs WHERE case_id=NEW.case_id AND snapshot=NEW.snapshot
 AND contract=NEW.contract AND state IN ('reserved','published'))
BEGIN
 SELECT RAISE(ABORT,'stale_case');
END;
--> statement-breakpoint
CREATE VIEW current_translations AS
 SELECT t.*,g.payer,g.citations FROM guide_translations t JOIN current_guides g
 ON t.artifact=g.id AND t.case_id=g.case_id JOIN ai_runs r ON r.id=g.run
 JOIN patient_snapshots s ON s.id=r.snapshot AND s.case_id=t.case_id AND s.revision=t.revision
 WHERE t.model='fixture' AND t.version='t1' AND t.state<>'superseded';
--> statement-breakpoint
CREATE TRIGGER translate_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('translateGuide','confirmTranslation')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS(
 SELECT 1 FROM verified_case_sessions WHERE case_id=NEW.case_id AND actor=NEW.actor AND session_id=NEW.session_id AND scope='patient');
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO guide_translations(id,case_id,artifact,revision,requested,model,version,state)
 SELECT NEW.id,g.case_id,g.id,s.revision,NEW.input->>'language','fixture','t1','pending'
 FROM current_guides g JOIN ai_runs r ON r.id=g.run JOIN patient_snapshots s ON s.id=r.snapshot AND s.case_id=g.case_id
 WHERE NEW.kind='translateGuide' AND g.id=NEW.input->>'artifact' AND g.case_id=NEW.case_id AND g.payer=NEW.actor
 AND NEW.input->>'language' IN ('en','zh','ar');
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='translateGuide' AND changes()<>1;
 UPDATE guide_translations SET review=NEW.id WHERE NEW.kind='confirmTranslation' AND NEW.input->>'confirmed'=1 AND review IS NULL
 AND id IN (SELECT id FROM current_translations WHERE id=NEW.input->>'translation' AND payer=NEW.actor AND case_id=NEW.case_id AND state='ready');
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='confirmTranslation' AND changes()<>1;
END;
--> statement-breakpoint
CREATE TRIGGER translation_identity BEFORE UPDATE OF id,case_id,artifact,revision,requested,model,version ON guide_translations
BEGIN
 SELECT RAISE(ABORT,'immutable_derivative');
END;
--> statement-breakpoint
CREATE TRIGGER translation_publication BEFORE UPDATE OF state,source,effective,reason,generated,lines ON guide_translations
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE OLD.state<>'pending' OR NEW.state='pending';
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.state IN ('ready','fallback') AND
 (NEW.generated IS NULL OR NOT EXISTS(SELECT 1 FROM current_translations WHERE id=NEW.id));
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.state='ready' AND
 (NEW.effective IS NOT NEW.requested OR NEW.source IS NOT 'en' OR NEW.effective=NEW.source OR NEW.reason IS NOT NULL
 OR json_type(NEW.lines) IS NOT 'array' OR json_array_length(NEW.lines) IS NOT (SELECT json_array_length(citations) FROM current_translations WHERE id=NEW.id)
 OR EXISTS(SELECT 1 FROM json_each(NEW.lines) WHERE type<>'text' OR length(trim(value))=0));
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.state='fallback' AND
 (NEW.reason IS NULL OR NEW.effective IS NOT 'original' OR NEW.lines IS NOT NULL);
END;
--> statement-breakpoint
CREATE TRIGGER stop_old_translation AFTER INSERT ON patient_snapshots
BEGIN
 UPDATE guide_translations SET state='superseded' WHERE case_id=NEW.case_id AND revision<>NEW.revision AND state='pending';
END;
--> statement-breakpoint
CREATE TRIGGER archive_translation AFTER INSERT ON care_events WHEN NEW.kind='archive'
BEGIN
 UPDATE guide_translations SET state='superseded' WHERE case_id=NEW.case_id AND state='pending';
END;
--> statement-breakpoint
CREATE TRIGGER refresh_translation AFTER UPDATE OF state ON guide_translations WHEN NEW.state IN ('ready','fallback','failed')
BEGIN
 INSERT INTO room_intents(case_id,id,due)
 SELECT case_id,'room-'||lower(hex(randomblob(16))),unixepoch() FROM current_translations WHERE id=NEW.id
 ON CONFLICT(case_id) DO UPDATE SET id=excluded.id;
END;
