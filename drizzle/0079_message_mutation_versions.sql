ALTER TABLE message_threads ADD COLUMN mutation_version INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE message_mutation_clock (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL);
--> statement-breakpoint
INSERT INTO message_mutation_clock VALUES (1,1);
--> statement-breakpoint
UPDATE message_threads SET mutation_version=1;
--> statement-breakpoint
CREATE TRIGGER message_thread_created AFTER INSERT ON message_threads BEGIN
 UPDATE message_mutation_clock SET revision=revision+1 WHERE id=1;
 UPDATE message_threads SET mutation_version=(SELECT revision FROM message_mutation_clock WHERE id=1) WHERE id=NEW.id;
END;
--> statement-breakpoint
CREATE TRIGGER message_thread_changed AFTER UPDATE OF last_message_at,last_message_preview,unread_count_patient,unread_count_caregiver,archived_by_patient,archived_by_caregiver,updated_at ON message_threads BEGIN
 UPDATE message_mutation_clock SET revision=revision+1 WHERE id=1;
 UPDATE message_threads SET mutation_version=(SELECT revision FROM message_mutation_clock WHERE id=1) WHERE id=NEW.id;
END;
--> statement-breakpoint
CREATE TRIGGER message_changed AFTER UPDATE OF content,deleted_at,read_by_patient,read_by_caregiver ON messages BEGIN
 UPDATE message_threads SET updated_at=unixepoch() WHERE id=NEW.thread_id;
END;
