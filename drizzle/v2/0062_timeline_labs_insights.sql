CREATE TABLE `record_assistant_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`created` integer DEFAULT (unixepoch()) NOT NULL,
	`request_key` text,
	`digest` text,
	`thread` text NOT NULL,
	`ordinal` integer NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`language` text NOT NULL,
	`citations` text NOT NULL,
	`questions` text NOT NULL,
	`acute_risk` integer NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`thread`) REFERENCES `record_assistant_threads`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "turn_request" CHECK((request_key IS NULL AND digest IS NULL) OR (request_key IS NOT NULL AND length(request_key) BETWEEN 1 AND 80 AND digest IS NOT NULL AND length(digest)=64)),
	CONSTRAINT "turn_payload" CHECK(ordinal>=0 AND ((role='user' AND ordinal%2=0 AND request_key IS NOT NULL AND length(content)<=1500) OR (role='assistant' AND ordinal%2=1 AND request_key IS NULL)) AND length(content) BETWEEN 1 AND 4000 AND language IN ('en','zh','ar') AND json_type(citations)='array' AND json_array_length(citations)<=8 AND json_type(questions)='array' AND json_array_length(questions)<=3 AND acute_risk IN (0,1))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `turn_key` ON `record_assistant_messages` (`case_id`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `turn_order` ON `record_assistant_messages` (`thread`,`ordinal`);--> statement-breakpoint
CREATE TABLE `record_assistant_threads` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`created` integer DEFAULT (unixepoch()) NOT NULL,
	`request_key` text,
	`digest` text,
	`snapshot` text NOT NULL,
	`decisions` text NOT NULL,
	`title` text,
	`language` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`updated` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`snapshot`) REFERENCES `patient_snapshots`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "assistant_request" CHECK((request_key IS NULL AND digest IS NULL) OR (request_key IS NOT NULL AND length(request_key) BETWEEN 1 AND 80 AND digest IS NOT NULL AND length(digest)=64)),
	CONSTRAINT "assistant_create" CHECK(request_key IS NOT NULL),
	CONSTRAINT "thread_selection" CHECK(json_type(decisions)='array' AND json_array_length(decisions) BETWEEN 1 AND 8 AND (title IS NULL OR length(title) BETWEEN 1 AND 120) AND language IN ('en','zh','ar') AND revision>=0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `assistant_key` ON `record_assistant_threads` (`case_id`,`request_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `assistant_case` ON `record_assistant_threads` (`case_id`,`id`);--> statement-breakpoint
CREATE INDEX `assistant_history` ON `record_assistant_threads` (`case_id`,`updated`,`id`);--> statement-breakpoint
CREATE TABLE `clinical_lab_readings` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`created` integer DEFAULT (unixepoch()) NOT NULL,
	`request_key` text,
	`digest` text,
	`origin` text NOT NULL,
	`date` text,
	`document` text,
	`decision` text,
	`revision` integer,
	`quote` text,
	`start` integer,
	`end` integer,
	`version` text,
	`removed_at` integer,
	`name` text NOT NULL,
	`normalized` text NOT NULL,
	`panel` text,
	`kind` text NOT NULL,
	`token` text NOT NULL,
	`value` real,
	`comparator` text,
	`unit` text,
	`flag` text,
	`low` real,
	`high` real,
	`uncertain` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`document`) REFERENCES `care_documents`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`decision`) REFERENCES `record_decisions`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "reading_request" CHECK((request_key IS NULL AND digest IS NULL) OR (request_key IS NOT NULL AND length(request_key) BETWEEN 1 AND 80 AND digest IS NOT NULL AND length(digest)=64)),
	CONSTRAINT "reading_day" CHECK(date IS NULL OR (length(date)=10 AND date(date,'+0 days') IS date)),
	CONSTRAINT "reading_source" CHECK((origin='manual' AND date IS NOT NULL AND request_key IS NOT NULL AND document IS NULL AND decision IS NULL AND revision IS NULL AND quote IS NULL AND start IS NULL AND end IS NULL AND version IS NULL)
 OR (origin='gemini' AND removed_at IS NULL AND request_key IS NULL AND document IS NOT NULL AND decision IS NOT NULL AND revision IS NOT NULL AND revision>0 AND quote IS NOT NULL AND length(quote) BETWEEN 1 AND 2000 AND start IS NOT NULL AND start>=0 AND end IS NOT NULL AND end=start+length(quote) AND version IS NOT NULL)),
	CONSTRAINT "printed_lab" CHECK(length(name) BETWEEN 1 AND 120 AND length(normalized)>0 AND length(token) BETWEEN 1 AND 240 AND uncertain IN (0,1) AND (panel IS NULL OR length(panel)<=120) AND (flag IS NULL OR length(flag)<=20) AND (low IS NULL OR high IS NULL OR low<=high)
 AND ((kind='qualitative' AND value IS NULL AND unit IS NULL AND comparator IS NULL AND low IS NULL AND high IS NULL)
 OR (typeof(value) IN ('integer','real') AND unit IS NOT NULL AND length(unit) BETWEEN 1 AND 60 AND ((kind='numeric' AND comparator IS NULL) OR (kind='bound' AND comparator IS NOT NULL AND comparator IN ('<','>','<=','>=','≤','≥'))))))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reading_key` ON `clinical_lab_readings` (`case_id`,`request_key`);--> statement-breakpoint
CREATE INDEX `reading_date` ON `clinical_lab_readings` (`case_id`,`date`);--> statement-breakpoint
CREATE INDEX `reading_decision` ON `clinical_lab_readings` (`case_id`,`decision`);--> statement-breakpoint
CREATE TABLE `clinical_trial_searches` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`created` integer DEFAULT (unixepoch()) NOT NULL,
	`request_key` text,
	`digest` text,
	`snapshot` text,
	`query` text NOT NULL,
	`studies` text NOT NULL,
	`returned` integer NOT NULL,
	`more` integer NOT NULL,
	`assessments` text DEFAULT '{}' NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`snapshot`) REFERENCES `patient_snapshots`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "search_request" CHECK((request_key IS NULL AND digest IS NULL) OR (request_key IS NOT NULL AND length(request_key) BETWEEN 1 AND 80 AND digest IS NOT NULL AND length(digest)=64)),
	CONSTRAINT "search_create" CHECK(request_key IS NOT NULL),
	CONSTRAINT "registry_page" CHECK(json_type(query)='object' AND json_type(studies)='array' AND returned BETWEEN 0 AND 12 AND json_array_length(studies)=returned AND more IN (0,1) AND length(cast(studies AS blob))<=524288 AND json_type(assessments)='object' AND length(cast(assessments AS blob))<=262144)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `search_key` ON `clinical_trial_searches` (`case_id`,`request_key`);--> statement-breakpoint
CREATE INDEX `search_history` ON `clinical_trial_searches` (`case_id`,`created`,`id`);--> statement-breakpoint
CREATE TABLE `clinical_timeline_events` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`created` integer DEFAULT (unixepoch()) NOT NULL,
	`request_key` text,
	`digest` text,
	`origin` text NOT NULL,
	`date` text,
	`document` text,
	`decision` text,
	`revision` integer,
	`quote` text,
	`start` integer,
	`end` integer,
	`version` text,
	`removed_at` integer,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `care_cases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`case_id`,`document`) REFERENCES `care_documents`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`case_id`,`decision`) REFERENCES `record_decisions`(`case_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "timeline_request" CHECK((request_key IS NULL AND digest IS NULL) OR (request_key IS NOT NULL AND length(request_key) BETWEEN 1 AND 80 AND digest IS NOT NULL AND length(digest)=64)),
	CONSTRAINT "timeline_day" CHECK(date IS NULL OR (length(date)=10 AND date(date,'+0 days') IS date)),
	CONSTRAINT "timeline_source" CHECK((origin='manual' AND date IS NOT NULL AND request_key IS NOT NULL AND document IS NULL AND decision IS NULL AND revision IS NULL AND quote IS NULL AND start IS NULL AND end IS NULL AND version IS NULL)
 OR (origin='gemini' AND removed_at IS NULL AND request_key IS NULL AND document IS NOT NULL AND decision IS NOT NULL AND revision IS NOT NULL AND revision>0 AND quote IS NOT NULL AND length(quote) BETWEEN 1 AND 2000 AND start IS NOT NULL AND start>=0 AND end IS NOT NULL AND end=start+length(quote) AND version IS NOT NULL)),
	CONSTRAINT "milestone" CHECK(type IN ('milestone','diagnosis','surgery','treatment','imaging','pathology','consultation','lab') AND length(title) BETWEEN 1 AND 180 AND length(description)<=1200)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `timeline_key` ON `clinical_timeline_events` (`case_id`,`request_key`);--> statement-breakpoint
CREATE INDEX `timeline_date` ON `clinical_timeline_events` (`case_id`,`date`);--> statement-breakpoint
CREATE INDEX `timeline_decision` ON `clinical_timeline_events` (`case_id`,`decision`);--> statement-breakpoint
ALTER TABLE `care_documents` ADD `insight_run` text;
--> statement-breakpoint
CREATE VIEW insight_sessions AS
 SELECT s.case_id,s.session_id,s.actor,
 (SELECT p.id FROM patient_snapshots p WHERE p.case_id=s.case_id ORDER BY revision DESC LIMIT 1) snapshot
 FROM verified_case_sessions s WHERE s.scope='patient'
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=s.case_id AND archived=1)
 AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=s.case_id);
--> statement-breakpoint
-- Legacy excerpts can only be positioned if the entire selection is unique.
CREATE VIEW insight_sources AS
 SELECT g.case_id,g.snapshot,r.document,r.id decision,r.revision,d.filename,d.insight_run,
 CASE WHEN r.details IS NOT NULL THEN r.details->>'start'
 WHEN instr(substr(d.extracted,instr(d.extracted,r.quote)+1),r.quote)=0
 THEN instr(d.extracted,r.quote)-1 END start
 FROM guide_inputs g,json_each(g.citations) c
 JOIN record_decisions r ON r.id=c.value->>'decision' AND r.case_id=g.case_id
 JOIN care_documents d ON d.id=r.document AND d.case_id=g.case_id
 WHERE g.is_current AND g.expected=json_array_length(g.citations);
--> statement-breakpoint
CREATE VIEW replace_findings(case_id,document,decision,revision,prior,run,labs,events) AS
 SELECT NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL WHERE 0;
--> statement-breakpoint
CREATE TRIGGER publish_findings INSTEAD OF INSERT ON replace_findings
BEGIN
 UPDATE care_documents SET insight_run=NEW.run
 WHERE id=NEW.document AND case_id=NEW.case_id AND status='accepted' AND revision=NEW.revision
 AND (CASE WHEN insight_run->>'decision'=NEW.decision THEN insight_run->>'version' END) IS NEW.prior
 AND NEW.run->>'decision'=NEW.decision AND NEW.run->>'version' IS NOT NULL
 AND json_type(NEW.labs)='array' AND json_array_length(NEW.labs)<=24
 AND json_type(NEW.events)='array' AND json_array_length(NEW.events)<=12;
 SELECT RAISE(ABORT,'stale_case') WHERE changes()<>1;
 SELECT RAISE(ABORT,'invalid_span') WHERE EXISTS(
 SELECT 1 FROM (SELECT value FROM json_each(NEW.labs) UNION ALL SELECT value FROM json_each(NEW.events)) f
 WHERE NOT EXISTS(SELECT 1 FROM insight_sources s JOIN record_decisions r ON r.id=s.decision
 WHERE s.case_id=NEW.case_id AND s.decision=NEW.decision AND s.document=NEW.document AND s.revision=NEW.revision
 AND f.value->>'start'>=s.start AND substr(r.quote,1+(f.value->>'start')-s.start,length(f.value->>'quote'))=f.value->>'quote'));
 DELETE FROM clinical_lab_readings WHERE case_id=NEW.case_id AND decision=NEW.decision;
 DELETE FROM clinical_timeline_events WHERE case_id=NEW.case_id AND decision=NEW.decision;
 INSERT INTO clinical_lab_readings(id,case_id,origin,document,decision,revision,version,quote,start,end,date,
 name,normalized,panel,kind,token,value,comparator,unit,flag,low,high,uncertain)
 SELECT value->>'id',NEW.case_id,'gemini',NEW.document,NEW.decision,NEW.revision,NEW.run->>'version',
 value->>'quote',value->>'start',value->>'end',value->>'date',value->>'name',value->>'normalized',value->>'panel',
 value->>'kind',value->>'token',value->>'value',value->>'comparator',value->>'unit',value->>'flag',
 value->>'low',value->>'high',value->>'uncertain' FROM json_each(NEW.labs);
 INSERT INTO clinical_timeline_events(id,case_id,origin,document,decision,revision,version,quote,start,end,date,type,title,description)
 SELECT value->>'id',NEW.case_id,'gemini',NEW.document,NEW.decision,NEW.revision,NEW.run->>'version',
 value->>'quote',value->>'start',value->>'end',value->>'date',value->>'type',value->>'title',value->>'description'
 FROM json_each(NEW.events);
END;
--> statement-breakpoint
CREATE VIEW assistant_turn(case_id,thread,revision,request_key,digest,language,acute,prompt,reply,citations,questions) AS
 SELECT NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL WHERE 0;
--> statement-breakpoint
CREATE TRIGGER publish_turn INSTEAD OF INSERT ON assistant_turn
BEGIN
 UPDATE record_assistant_threads SET revision=revision+1,updated=unixepoch()
 WHERE case_id=NEW.case_id AND id=NEW.thread AND revision=NEW.revision;
 SELECT RAISE(ABORT,'stale_case') WHERE changes()<>1;
 INSERT INTO record_assistant_messages(id,case_id,thread,ordinal,role,request_key,digest,language,acute_risk,content,citations,questions)
 VALUES(lower(hex(randomblob(16))),NEW.case_id,NEW.thread,2*NEW.revision,'user',NEW.request_key,NEW.digest,NEW.language,NEW.acute,NEW.prompt,'[]','[]'),
 (lower(hex(randomblob(16))),NEW.case_id,NEW.thread,2*NEW.revision+1,'assistant',NULL,NULL,NEW.language,NEW.acute,NEW.reply,NEW.citations,NEW.questions);
END;
--> statement-breakpoint
CREATE TRIGGER erase_insight_content AFTER UPDATE OF state ON case_erasure WHEN NEW.state='verified'
BEGIN
 DELETE FROM record_assistant_messages WHERE case_id=NEW.case_id;
 DELETE FROM record_assistant_threads WHERE case_id=NEW.case_id;
 DELETE FROM clinical_trial_searches WHERE case_id=NEW.case_id;
 DELETE FROM clinical_lab_readings WHERE case_id=NEW.case_id;
 DELETE FROM clinical_timeline_events WHERE case_id=NEW.case_id;
END;
--> statement-breakpoint
DROP VIEW erased_case_residue;
--> statement-breakpoint
CREATE VIEW erased_case_residue AS
 SELECT c.id case_id FROM care_cases c WHERE
 EXISTS(SELECT 1 FROM session WHERE userId=c.patient)
 OR EXISTS(SELECT 1 FROM user WHERE id=c.patient AND emailVerified<>0)
 OR NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=c.id AND archived=1)
 OR EXISTS(SELECT 1 FROM care_grants WHERE case_id=c.id AND revoked IS NULL)
 OR EXISTS(SELECT 1 FROM care_invitations WHERE case_id=c.id AND accepted IS NULL AND expires>unixepoch())
 OR EXISTS(SELECT 1 FROM case_object_writes WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM room_intents WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM symptom_checkins WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM safety_receipts WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM care_tasks WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM care_escalations WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM plan_entries WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM record_decisions WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM care_documents WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM patient_snapshots WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM ai_runs WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM support_requests WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM care_transfers WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM upload_links WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM source_assignments WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM care_delegations WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM circle_updates WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM proxy_visits WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM keepsake_audience WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM guide_translations WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM visit_reminders WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM companion_turns WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM task_outcomes WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM condition_decisions WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM backup_requests WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM visit_shares WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM visit_tasks WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM trial_dispositions WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM trial_reviews WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM helper_requests WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM support_choices WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM clinical_lab_readings WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM clinical_timeline_events WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM clinical_trial_searches WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM record_assistant_threads WHERE case_id=c.id)
 OR EXISTS(SELECT 1 FROM record_assistant_messages WHERE case_id=c.id);
