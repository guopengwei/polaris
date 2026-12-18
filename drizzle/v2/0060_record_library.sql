ALTER TABLE `care_documents` ADD `filename` text;--> statement-breakpoint
ALTER TABLE `care_documents` ADD `byte_size` integer;--> statement-breakpoint
ALTER TABLE `care_documents` ADD `photo_index` text;--> statement-breakpoint
ALTER TABLE `care_documents` ADD `ocr_started` integer;--> statement-breakpoint
ALTER TABLE `care_documents` ADD `ocr_token` text;
--> statement-breakpoint
-- Keep the immutable publication guard. Permit a single additional path
-- for a patient-requested extraction of an already stored photograph.
DROP TRIGGER extraction_pointer;
--> statement-breakpoint
CREATE TRIGGER extraction_pointer BEFORE UPDATE OF extraction_key,extraction_digest,extracted,status,photo_index ON care_documents
WHEN NEW.extraction_key IS NOT OLD.extraction_key OR NEW.extraction_digest IS NOT OLD.extraction_digest
 OR NEW.photo_index IS NOT OLD.photo_index
 OR (OLD.status IN ('pending','original') AND NEW.status='review')
BEGIN
 SELECT RAISE(ABORT,'invalid_extraction') WHERE NOT (
  (OLD.status='pending' AND OLD.revision=0 AND NEW.revision=1 AND NEW.photo_index IS NULL)
  OR (OLD.status='original' AND OLD.revision=1 AND NEW.revision=2
   AND OLD.mime IN ('image/jpeg','image/png') AND OLD.ocr_token IS NOT NULL
   AND OLD.extracted IS NULL AND OLD.extraction_key IS NULL AND NEW.ocr_token IS NULL
   AND NEW.photo_index IS NOT NULL AND json_valid(NEW.photo_index)))
 OR NEW.status<>'review' OR NEW.extracted IS NULL OR NEW.digest<>OLD.digest
 OR length(NEW.extraction_digest) IS NOT 64 OR NEW.extraction_digest GLOB '*[^0-9a-f]*'
 OR NEW.extraction_key IS NOT ('cases/'||OLD.case_id||'/documents/'||OLD.id||'/'||OLD.digest||'/'||NEW.extraction_digest||'/extraction');
END;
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
 INSERT INTO care_documents(id,case_id,object_key,digest,mime,status,revision,filename,byte_size)
 SELECT NEW.id,NEW.case_id,NEW.input->>'objectKey',NEW.input->>'digest',NEW.input->>'mime','pending',0,NEW.input->>'filename',NEW.input->>'byteSize' WHERE NEW.kind='upload';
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
--> statement-breakpoint
DROP TRIGGER consume_link;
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
 INSERT INTO care_documents(id,case_id,object_key,digest,mime,status,revision,filename,byte_size)
 VALUES(NEW.id,NEW.case_id,NEW.input->>'objectKey',NEW.digest,NEW.input->>'mime','pending',0,NEW.input->>'filename',NEW.input->>'byteSize');
 UPDATE upload_links SET document=NEW.id WHERE id=NEW.request_key;
END;
