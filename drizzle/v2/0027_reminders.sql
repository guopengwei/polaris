CREATE TABLE `visit_reminders` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`visit` text NOT NULL,
	`choice` text NOT NULL,
	`due` integer NOT NULL,
	`state` text NOT NULL,
	`cancelled` text,
	`receipt` text,
	`delivered` integer,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`choice`) REFERENCES `delivery_choices`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`cancelled`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`visit`) REFERENCES `plan_entries`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "reminder_receipt" CHECK("visit_reminders"."state" IN ('pending','sent','suppressed') AND ("visit_reminders"."state"='sent')=("visit_reminders"."receipt" IS NOT NULL) AND ("visit_reminders"."state"='sent')=("visit_reminders"."delivered" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `visit_reminders_receipt_unique` ON `visit_reminders` (`receipt`);--> statement-breakpoint
CREATE INDEX `reminders_due` ON `visit_reminders` (`state`,`due`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `reminder_occurrence` ON `visit_reminders` (`visit`) WHERE "visit_reminders"."state"<>'suppressed';
--> statement-breakpoint
CREATE VIEW upcoming_visits AS
 SELECT p.id,p.case_id,c.patient,unixepoch(p.entry->>'at') AS instant
 FROM plan_entries p JOIN care_cases c ON c.id=p.case_id
 WHERE p.entry->>'kind'='visit' AND unixepoch(p.entry->>'at')>unixepoch()
 AND NOT EXISTS(SELECT 1 FROM plan_entries WHERE replaces=p.id)
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=p.case_id AND archived=1);
--> statement-breakpoint
CREATE TRIGGER reminder_command INSTEAD OF INSERT ON care_command WHEN NEW.kind IN ('remind','cancelReminder')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NEW.input->>'confirmed' IS NOT 1 OR NOT EXISTS(
 SELECT 1 FROM verified_case_sessions WHERE actor=NEW.actor AND session_id=NEW.session_id AND case_id=NEW.case_id AND scope='patient');
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO visit_reminders(id,case_id,visit,choice,due,state)
 SELECT NEW.id,v.case_id,v.id,d.id,max(unixepoch(),v.instant-172800),'pending'
 FROM upcoming_visits v JOIN active_delivery d ON d.actor=v.patient
 WHERE NEW.kind='remind' AND v.id=NEW.input->>'visit' AND v.patient=NEW.actor AND v.case_id=NEW.case_id;
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='remind' AND changes()<>1;
 UPDATE visit_reminders SET state='suppressed',cancelled=NEW.id
 WHERE NEW.kind='cancelReminder' AND state='pending' AND case_id=NEW.case_id AND id=NEW.input->>'reminder';
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='cancelReminder' AND changes()<>1;
END;
--> statement-breakpoint
CREATE TRIGGER rescheduled_visit AFTER INSERT ON plan_entries WHEN NEW.replaces IS NOT NULL
BEGIN
 UPDATE visit_reminders SET state='suppressed' WHERE state='pending' AND visit=NEW.replaces;
END;
--> statement-breakpoint
CREATE TRIGGER stop_visit_alerts AFTER INSERT ON delivery_choices
BEGIN
 UPDATE visit_reminders SET state='suppressed' WHERE state='pending'
 AND choice IN(SELECT id FROM delivery_choices WHERE actor=NEW.actor AND id<>NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER stop_visit_address AFTER UPDATE OF email,emailVerified ON user WHEN NEW.email<>OLD.email OR NEW.emailVerified=0
BEGIN
 UPDATE visit_reminders SET state='suppressed' WHERE state='pending' AND choice IN(SELECT id FROM delivery_choices WHERE actor=NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER archive_visit_alerts AFTER INSERT ON care_events WHEN NEW.kind='archive'
BEGIN
 UPDATE visit_reminders SET state='suppressed' WHERE state='pending' AND case_id=NEW.case_id;
END;
--> statement-breakpoint
CREATE TRIGGER wake_visit AFTER UPDATE OF state ON visit_reminders WHEN NEW.state='sent'
BEGIN
 INSERT INTO room_intents(case_id,id,due) VALUES(NEW.case_id,'room-'||lower(hex(randomblob(16))),unixepoch())
 ON CONFLICT(case_id) DO UPDATE SET id=excluded.id;
END;
