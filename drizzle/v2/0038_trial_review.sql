CREATE TABLE `trial_dispositions` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`review` text NOT NULL,
	`prior` text,
	`ordinal` integer NOT NULL,
	`code` text NOT NULL,
	`reason` text NOT NULL,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`review`) REFERENCES `trial_reviews`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`review`,`prior`) REFERENCES `trial_dispositions`(`case_id`,`review`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trial_decision_case` ON `trial_dispositions` (`case_id`,`review`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `trial_decision_order` ON `trial_dispositions` (`review`,`ordinal`);--> statement-breakpoint
CREATE UNIQUE INDEX `trial_decision_successor` ON `trial_dispositions` (`review`,`prior`);--> statement-breakpoint
CREATE TABLE `trial_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`snapshot` text NOT NULL,
	`grant_id` text NOT NULL,
	`registry` text NOT NULL,
	`assignments` text NOT NULL,
	`digest` text NOT NULL,
	`object_key` text NOT NULL,
	FOREIGN KEY (`case_id`,`id`) REFERENCES `care_events`(`case_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`snapshot`) REFERENCES `patient_snapshots`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`grant_id`) REFERENCES `care_grants`(`case_id`,`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trial_review_case` ON `trial_reviews` (`case_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `trial_review_package` ON `trial_reviews` (`case_id`,`grant_id`,`digest`);
--> statement-breakpoint
-- A snapshot alone never authorizes the physician to see its other rows.
-- Check every selected revision against the original grant and credential.
CREATE VIEW permitted_trial_reviews AS
 SELECT r.*,a.member actor,e.recorded FROM trial_reviews r
 JOIN assigned_physicians a ON a.case_id=r.case_id AND a.grant_id=r.grant_id
 JOIN care_events e ON e.id=r.id AND e.kind='trialReview' AND e.actor=a.member AND e.digest=r.digest
 JOIN patient_snapshots s ON s.case_id=r.case_id AND s.id=r.snapshot
 WHERE json_type(r.assignments)='array' AND json_array_length(r.assignments) BETWEEN 1 AND 12
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=r.case_id AND archived=1)
 AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=r.case_id)
 AND json_array_length(r.assignments)=(
  SELECT count(DISTINCT x.id) FROM json_each(r.assignments) j
  JOIN current_assignments x ON x.id=j.value AND x.case_id=r.case_id AND x.grant_id=r.grant_id
  JOIN json_each(s.sources) f ON f.value=x.decision
  WHERE x.inspected IS NOT NULL AND x.attested IS NOT NULL AND x.credential=a.credential);
--> statement-breakpoint
CREATE VIEW trial_review_command(id,case_id,actor,session_id,request_key,kind,digest,input)
 AS SELECT NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL WHERE 0;
--> statement-breakpoint
CREATE TRIGGER trial_review_insert INSTEAD OF INSERT ON trial_review_command
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NEW.kind NOT IN ('trialReview','trialDisposition')
 OR NOT EXISTS(SELECT 1 FROM verified_case_sessions WHERE case_id=NEW.case_id AND actor=NEW.actor
 AND session_id=NEW.session_id AND scope='physician');
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO trial_reviews(id,case_id,snapshot,grant_id,registry,assignments,digest,object_key)
 SELECT NEW.id,NEW.case_id,NEW.input->>'snapshot',grant_id,NEW.input->>'registry',
 NEW.input->>'assignments',NEW.digest,'cases/'||NEW.case_id||'/trial-reviews/'||NEW.digest||'/payload.json'
 FROM assigned_physicians WHERE NEW.kind='trialReview' AND member=NEW.actor AND case_id=NEW.case_id;
 SELECT RAISE(ABORT,'stale_case') WHERE NOT EXISTS(
  SELECT 1 FROM permitted_trial_reviews r WHERE r.case_id=NEW.case_id AND r.actor=NEW.actor AND
  r.id=iif(NEW.kind='trialReview',NEW.id,NEW.input->>'review')
  AND r.snapshot=(SELECT id FROM patient_snapshots WHERE case_id=NEW.case_id ORDER BY revision DESC LIMIT 1));
 INSERT INTO trial_dispositions(id,case_id,review,prior,ordinal,code,reason)
 SELECT NEW.id,NEW.case_id,r.id,NEW.input->>'prior',
 (SELECT coalesce(max(ordinal),0)+1 FROM trial_dispositions WHERE review=r.id),
 NEW.input->>'code',NEW.input->>'reason'
 FROM trial_reviews r WHERE NEW.kind='trialDisposition' AND r.id=NEW.input->>'review' AND r.case_id=NEW.case_id
 AND NEW.input->>'code' IN ('discuss','defer','request-evidence')
 AND NEW.input->>'reason' IN ('site-unconfirmed','missing-evidence','review-needed')
 AND (NEW.input->>'prior') IS (SELECT id FROM trial_dispositions WHERE review=r.id ORDER BY ordinal DESC LIMIT 1);
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind='trialDisposition' AND changes()<>1;
END;
--> statement-breakpoint
CREATE TRIGGER trial_reviews_immutable BEFORE UPDATE ON trial_reviews
BEGIN
 SELECT RAISE(ABORT,'immutable_review');
END;
--> statement-breakpoint
CREATE TRIGGER trial_reviews_retention BEFORE DELETE ON trial_reviews
WHEN NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=OLD.case_id AND state='cleared')
BEGIN
 SELECT RAISE(ABORT,'immutable_review');
END;
--> statement-breakpoint
CREATE TRIGGER trial_dispositions_immutable BEFORE UPDATE ON trial_dispositions
BEGIN
 SELECT RAISE(ABORT,'immutable_review');
END;
--> statement-breakpoint
CREATE TRIGGER trial_dispositions_retention BEFORE DELETE ON trial_dispositions
WHEN NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=OLD.case_id AND state='cleared')
BEGIN
 SELECT RAISE(ABORT,'immutable_review');
END;
