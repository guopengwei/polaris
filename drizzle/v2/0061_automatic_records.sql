-- Internal publication path. Never accept a quote, date or decision from
-- an automatic-resolution HTTP request. Both source spans must still match.
CREATE VIEW automatic_record AS
 SELECT id,case_id,document,revision,report_date,quote,details FROM record_decisions WHERE 0;
--> statement-breakpoint
CREATE TRIGGER resolve_record INSTEAD OF INSERT ON automatic_record
BEGIN
 UPDATE care_documents SET revision=revision+1,status='accepted'
 WHERE id=NEW.document AND case_id=NEW.case_id AND status='review'
 AND revision=NEW.revision-1 AND extraction_key IS NOT NULL
 AND length(NEW.quote) BETWEEN 1 AND 2000
 AND NEW.details->>'automatic'=1 AND NEW.details->>'start'>=0
 AND NEW.details->>'end'=(NEW.details->>'start')+length(NEW.quote)
 AND substr(extracted,1+(NEW.details->>'start'),length(NEW.quote))=NEW.quote
 AND NEW.details->>'dateStart'>=0 AND length(NEW.details->>'originalDate')>0
 AND substr(extracted,1+(NEW.details->>'dateStart'),length(NEW.details->>'originalDate'))=NEW.details->>'originalDate'
 AND NEW.report_date IS NOT NULL;
 SELECT RAISE(ABORT,'stale_case') WHERE changes()<>1;
 -- As with a guide refresh, the owner scopes the event. Its kind records
 -- automation separately from any patient or delegated review.
 INSERT INTO care_events(id,case_id,actor,request_key,kind,digest)
 SELECT NEW.id,c.id,c.patient,'automatic:'||NEW.document,'automatic',d.extraction_digest
 FROM care_cases c JOIN care_documents d ON d.case_id=c.id AND d.id=NEW.document WHERE c.id=NEW.case_id;
 INSERT INTO record_decisions(id,case_id,document,revision,report_date,quote,details)
 VALUES(NEW.id,NEW.case_id,NEW.document,NEW.revision,NEW.report_date,NEW.quote,NEW.details);
END;
--> statement-breakpoint
DROP TRIGGER publish_snapshot;
--> statement-breakpoint
CREATE TRIGGER publish_snapshot INSTEAD OF INSERT ON snapshot_request
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE NOT EXISTS(
 SELECT 1 FROM record_decisions WHERE case_id=NEW.case_id AND id=NEW.id
 UNION ALL SELECT 1 FROM condition_decisions WHERE case_id=NEW.case_id AND id=NEW.id);
 INSERT INTO patient_snapshots(id,case_id,revision,sources,manifest)
 SELECT NEW.id,NEW.case_id,1+COALESCE((SELECT max(revision) FROM patient_snapshots WHERE case_id=NEW.case_id),0),
 (SELECT json_group_array(id) FROM (
 SELECT r.id FROM record_decisions r JOIN care_documents d ON d.id=r.document AND r.revision=d.revision
 WHERE d.case_id=NEW.case_id AND d.status='accepted' ORDER BY d.id)),
 json_object('condition',json(coalesce((
 SELECT json_object('id',q.id,'prior',q.prior,'label',q.label,'provenance',q.provenance,
 'actor',q.actor,'authority','patient','recorded',q.recorded,'source',q.source,
 'document',q.document,'sourceRevision',q.source_revision)
 FROM latest_condition q WHERE q.case_id=NEW.case_id AND q.active=1),'"unknown"')),
 'conditionDecision',(SELECT id FROM latest_condition WHERE case_id=NEW.case_id),
 'accepted',json((
 SELECT json_group_array(json_object('document',d.id,'revision',d.revision,'digest',d.digest,
 'decision',r.id,'date',r.report_date,'authority',iif(r.details->>'automatic'=1,'automatic',iif(h.id IS NULL,'patient','helper')),'details',json(r.details)))
 FROM care_documents d JOIN record_decisions r ON d.id=r.document AND d.revision=r.revision
 LEFT JOIN helper_events h ON h.id=r.id WHERE d.case_id=NEW.case_id AND d.status='accepted')),
 'omissions',json((SELECT json_group_array(json_object('document',id,'revision',revision,'status',status))
 FROM care_documents WHERE case_id=NEW.case_id AND status<>'accepted')));
END;

--> statement-breakpoint
DROP VIEW guide_inputs;
--> statement-breakpoint
CREATE VIEW guide_inputs AS
 SELECT p.id snapshot,p.case_id,p.revision,p.manifest->'accepted' accepted,
 json_array_length(p.manifest,'$.omissions') omitted,
 (SELECT json_group_array(json_object('document',d.id,'decision',f.id,'date',f.report_date,
    'quote',f.quote,'helper',h.id IS NOT NULL) ORDER BY s.key)
  FROM json_each(p.sources) s JOIN record_decisions f ON f.id=s.value AND f.case_id=p.case_id
  JOIN care_documents d ON d.id=f.document AND d.case_id=p.case_id
  LEFT JOIN helper_events h ON h.id=f.id AND h.case_id=p.case_id
  WHERE d.status='accepted' AND d.revision=f.revision AND length(f.quote)>0 AND f.report_date IS NOT NULL
  AND EXISTS(SELECT 1 FROM json_each(head.sources) latest WHERE latest.value=f.id)
  AND ((f.details IS NULL AND instr(d.extracted,f.quote)>0) OR (
    json_type(f.details,'$.start')='integer' AND f.details->>'start'>=0
    AND f.details->>'end'=(f.details->>'start')+length(f.quote)
    AND substr(d.extracted,1+(f.details->>'start'),length(f.quote))=f.quote
    AND (f.details->>'dateStart' IS NULL OR (
      f.details->>'dateStart'>=0 AND substr(d.extracted,1+(f.details->>'dateStart'),
      length(f.details->>'originalDate'))=f.details->>'originalDate'))))
  AND ((p.manifest IS NULL AND f.details IS NULL) OR EXISTS(
    SELECT 1 FROM json_each(p.manifest,'$.accepted') a WHERE a.value->>'decision'=f.id
    AND a.value->>'revision'=f.revision AND a.value->>'document'=d.id AND a.value->>'digest'=d.digest
    AND a.value->>'date'=f.report_date AND a.value->>'authority'=iif(f.details->>'automatic'=1,'automatic',iif(h.id IS NULL,'patient','helper'))
    AND json(a.value->>'details') IS json(f.details)))) citations,
 json_array_length(p.sources) expected,head.id=p.id is_current
 FROM patient_snapshots p JOIN patient_snapshots head ON head.case_id=p.case_id
 AND head.revision=(SELECT max(revision) FROM patient_snapshots WHERE case_id=p.case_id)
 WHERE json_array_length(p.sources)>0
 AND (p.manifest IS NULL OR (json_type(p.manifest,'$.omissions')='array'
 AND json_array_length(p.manifest,'$.accepted')=json_array_length(p.sources)))
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=p.case_id AND archived=1);
