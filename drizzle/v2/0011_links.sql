CREATE TABLE `upload_links` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`digest` text NOT NULL,
	`expires` integer NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`revoked` integer,
	`document` text,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`document`) REFERENCES `care_documents`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `upload_links_digest_unique` ON `upload_links` (`digest`);--> statement-breakpoint
CREATE INDEX `active_uploads` ON `upload_links` (`case_id`,`expires`);
--> statement-breakpoint
CREATE TRIGGER link_command INSTEAD OF INSERT ON care_command WHEN NEW.kind IN ('issueLink','cancelLink')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS (
 SELECT 1 FROM session s JOIN user u ON s.userId=u.id JOIN care_cases c ON c.patient=u.id
 WHERE s.id=NEW.session_id AND u.id=NEW.actor AND u.emailVerified=1 AND s.expiresAt>unixepoch() AND c.id=NEW.case_id);
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO upload_links(id,case_id,digest,expires) SELECT NEW.id,NEW.case_id,NEW.input->>'digest',unixepoch()+900 WHERE NEW.kind='issueLink';
 UPDATE upload_links SET revoked=unixepoch() WHERE NEW.kind='cancelLink' AND id=NEW.input->>'link' AND case_id=NEW.case_id AND document IS NULL AND revoked IS NULL;
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='cancelLink' AND changes()<>1;
END;
--> statement-breakpoint
CREATE TRIGGER archive_links AFTER INSERT ON care_events WHEN NEW.kind='archive'
BEGIN
 UPDATE upload_links SET revoked=unixepoch() WHERE case_id=NEW.case_id AND document IS NULL AND revoked IS NULL;
END;
--> statement-breakpoint
CREATE TRIGGER consume_link INSTEAD OF INSERT ON care_command WHEN NEW.kind='external_upload'
BEGIN
 SELECT RAISE(ABORT,'stale_link') WHERE NOT EXISTS(
 SELECT 1 FROM upload_links WHERE case_id=NEW.case_id AND id=NEW.request_key AND digest=NEW.actor AND revoked IS NULL
 AND document IS NULL AND attempts BETWEEN 1 AND 3 AND expires>unixepoch());
 INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt)
 VALUES('upload-'||NEW.request_key,'External uploader',NEW.request_key||'@upload.invalid',0,unixepoch(),unixepoch());
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,'upload-'||NEW.request_key,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO care_documents(id,case_id,object_key,digest,mime,status,revision)
 VALUES(NEW.id,NEW.case_id,NEW.input->>'objectKey',NEW.digest,NEW.input->>'mime','pending',0);
 UPDATE upload_links SET document=NEW.id WHERE id=NEW.request_key;
END;
