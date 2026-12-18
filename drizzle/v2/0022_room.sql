CREATE TABLE `room_intents` (
	`case_id` text PRIMARY KEY NOT NULL,
	`id` text NOT NULL,
	`due` integer NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `room_intents_id_unique` ON `room_intents` (`id`);--> statement-breakpoint
CREATE INDEX `room_due` ON `room_intents` (`due`,`id`);
--> statement-breakpoint
-- Coalesce patient-only hints by case. Each change replaces the delivery
-- token so an older acknowledgement cannot remove a newer intent.
CREATE TRIGGER refresh_document AFTER UPDATE OF status ON care_documents WHEN OLD.status='pending'
BEGIN
 INSERT INTO room_intents(case_id,id,due) VALUES(NEW.case_id,'room-'||lower(hex(randomblob(16))),unixepoch())
 ON CONFLICT(case_id) DO UPDATE SET id=excluded.id;
END;
--> statement-breakpoint
CREATE TRIGGER refresh_result AFTER UPDATE OF state ON ai_runs WHEN NEW.state IN ('published','failed','interrupted')
BEGIN
 INSERT INTO room_intents(case_id,id,due) VALUES(NEW.case_id,'room-'||lower(hex(randomblob(16))),unixepoch())
 ON CONFLICT(case_id) DO UPDATE SET id=excluded.id;
END;
--> statement-breakpoint
CREATE TRIGGER refresh_render AFTER UPDATE OF state ON artifact_pdfs
BEGIN
 INSERT INTO room_intents(case_id,id,due)
 SELECT case_id,'room-'||lower(hex(randomblob(16))),unixepoch() FROM current_guides WHERE id=NEW.artifact
 ON CONFLICT(case_id) DO UPDATE SET id=excluded.id;
END;
--> statement-breakpoint
CREATE TRIGGER stop_room AFTER INSERT ON case_erasure
BEGIN
 DELETE FROM room_intents WHERE case_id=NEW.case_id;
END;
