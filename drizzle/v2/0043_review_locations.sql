-- Only infer an omitted location for an exact, unique occurrence.
-- Searching again one character past the first start catches overlaps.
-- Older decisions keep their recorded offsets without claiming selection.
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
 AND (NEW.input->>'dateStart' IS NULL OR (NEW.kind='review'
 AND NEW.input->>'dateStart'>=0 AND substr(extracted,1+(NEW.input->>'dateStart'),length(NEW.input->>'originalDate'))=NEW.input->>'originalDate'))
 AND ((NEW.kind='review' AND status IN ('review','accepted','withdrawn','disputed') AND (
  (NEW.input->>'quoteStart' IS NOT NULL AND NEW.input->>'quoteStart'>=0
   AND substr(extracted,1+(NEW.input->>'quoteStart'),length(NEW.input->>'quote'))=NEW.input->>'quote')
  OR (NEW.input->>'quoteStart' IS NULL AND instr(extracted,NEW.input->>'quote')>0
   AND instr(substr(extracted,1+instr(extracted,NEW.input->>'quote')),NEW.input->>'quote')=0)
 ))
 OR (NEW.kind IN ('withdraw','dispute') AND status='accepted'));
 SELECT RAISE(ABORT,'stale_case') WHERE NEW.kind<>'upload' AND changes()<>1;
 INSERT INTO record_decisions(id,case_id,document,revision,report_date,quote,details)
 SELECT NEW.id,NEW.case_id,NEW.input->>'document',(NEW.input->>'revision')+1,NEW.input->>'date',NEW.input->>'quote',
 iif(NEW.kind='review',json_object('locator',iif(NEW.input->>'quoteStart' IS NULL,'unique','selected'),
 'start',coalesce(NEW.input->>'quoteStart',instr(d.extracted,NEW.input->>'quote')-1),
 'end',coalesce(NEW.input->>'quoteStart',instr(d.extracted,NEW.input->>'quote')-1)+length(NEW.input->>'quote'),
 'originalDate',NEW.input->>'originalDate','calendar',NEW.input->>'calendar',
 'dateStart',NEW.input->>'dateStart','dateEnd',(NEW.input->>'dateStart')+length(NEW.input->>'originalDate'),
 'rows',json(NEW.input->'rows')),NULL)
 FROM care_documents d WHERE d.id=NEW.input->>'document' AND d.case_id=NEW.case_id AND NEW.kind<>'upload';
END;
