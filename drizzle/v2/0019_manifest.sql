ALTER TABLE `record_decisions` ADD `details` text;--> statement-breakpoint
ALTER TABLE `patient_snapshots` ADD `manifest` text;
--> statement-breakpoint
DROP TRIGGER records_command;
--> statement-breakpoint
CREATE TRIGGER records_command INSTEAD OF INSERT ON care_command
WHEN NEW.kind IN ('upload','review','withdraw','dispute')
BEGIN
 SELECT RAISE(ABORT,'access_lost') WHERE NOT EXISTS (
 SELECT 1 FROM verified_case_sessions a WHERE a.session_id=NEW.session_id AND a.actor=NEW.actor AND a.case_id=NEW.case_id
 AND (a.scope='patient' OR (a.scope='manage' AND a.grant_id=NEW.input->>'authority'
 AND (NEW.kind='upload' OR (NEW.kind='review' AND EXISTS(SELECT 1 FROM current_delegations d
 WHERE d.grant_id=a.grant_id AND d.target=NEW.input->>'document' AND d.revision=NEW.input->>'revision' AND d.kind='assignReview')))))
 );
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest) VALUES(NEW.id,NEW.case_id,NEW.actor,NEW.request_key,NEW.kind,NEW.digest);
 INSERT INTO care_documents(id,case_id,object_key,digest,mime,status,revision)
 SELECT NEW.id,NEW.case_id,NEW.input->>'objectKey',NEW.input->>'digest',NEW.input->>'mime','pending',0 WHERE NEW.kind='upload';
 UPDATE care_documents SET revision=revision+1,status=iif(NEW.kind='review','accepted',iif(NEW.kind='dispute','disputed','withdrawn'))
 WHERE id=NEW.input->>'document' AND case_id=NEW.case_id AND revision=NEW.input->>'revision'
 AND ((NEW.kind='review' AND status IN ('review','accepted','withdrawn','disputed') AND instr(extracted,NEW.input->>'quote')>0)
 OR (NEW.kind IN ('withdraw','dispute') AND status='accepted'));
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind<>'upload' AND changes()<>1;
 INSERT INTO record_decisions(id,case_id,document,revision,report_date,quote,details)
 SELECT NEW.id,NEW.case_id,NEW.input->>'document',(NEW.input->>'revision')+1,NEW.input->>'date',NEW.input->>'quote',
 iif(NEW.kind='review',json_object('start',instr(d.extracted,NEW.input->>'quote')-1,
 'end',instr(d.extracted,NEW.input->>'quote')-1+length(NEW.input->>'quote'),
 'originalDate',NEW.input->>'originalDate','rows',json(NEW.input->'rows')),NULL)
 FROM care_documents d WHERE d.id=NEW.input->>'document' AND d.case_id=NEW.case_id AND NEW.kind<>'upload';
END;
--> statement-breakpoint
DROP TRIGGER snapshot_after_review;
--> statement-breakpoint
CREATE TRIGGER snapshot_after_review AFTER INSERT ON record_decisions
BEGIN
 INSERT INTO patient_snapshots(id,case_id,revision,sources,manifest)
 SELECT NEW.id,NEW.case_id,1+COALESCE((SELECT max(revision) FROM patient_snapshots WHERE case_id=NEW.case_id),0),
 (SELECT json_group_array(id) FROM (
 SELECT r.id FROM record_decisions r JOIN care_documents d ON d.id=r.document AND r.revision=d.revision
 WHERE d.case_id=NEW.case_id AND d.status='accepted' ORDER BY d.id)),
 json_object('condition','unknown','accepted',json((
 SELECT json_group_array(json_object('document',d.id,'revision',d.revision,'digest',d.digest,
 'decision',r.id,'date',r.report_date,'authority',iif(h.id IS NULL,'patient','helper'),'details',json(r.details)))
 FROM care_documents d JOIN record_decisions r ON d.id=r.document AND d.revision=r.revision
 LEFT JOIN helper_events h ON h.id=r.id WHERE d.case_id=NEW.case_id AND d.status='accepted')),
 'omissions',json((SELECT json_group_array(json_object('document',id,'revision',revision,'status',status))
 FROM care_documents WHERE case_id=NEW.case_id AND status<>'accepted')));
END;
