-- The immutable snapshot is also the provenance for the guide payload.
-- Keep the old payload bytes and use decision IDs, never array positions,
-- to find details in the independently ordered evidence manifest.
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
    AND a.value->>'date'=f.report_date AND a.value->>'authority'=iif(h.id IS NULL,'patient','helper')
    AND json(a.value->>'details') IS json(f.details)))) citations,
 json_array_length(p.sources) expected,head.id=p.id is_current
 FROM patient_snapshots p JOIN patient_snapshots head ON head.case_id=p.case_id
 AND head.revision=(SELECT max(revision) FROM patient_snapshots WHERE case_id=p.case_id)
 WHERE json_array_length(p.sources)>0
 AND (p.manifest IS NULL OR (json_type(p.manifest,'$.omissions')='array'
 AND json_array_length(p.manifest,'$.accepted')=json_array_length(p.sources)))
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=p.case_id AND archived=1);
--> statement-breakpoint
-- Retain the independent contract, distinct decision and payload guards.
CREATE TRIGGER guide_location_guard BEFORE INSERT ON ai_artifacts
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE NOT EXISTS(
 SELECT 1 FROM ai_runs r JOIN guide_inputs g ON g.snapshot=r.snapshot AND g.case_id=r.case_id
 WHERE r.id=NEW.run AND g.is_current AND g.expected=json_array_length(g.citations)
 AND NEW.citations=g.citations);
END;
--> statement-breakpoint
CREATE VIEW readable_guides AS
 SELECT a.id,a.run,a.citations,r.case_id,r.payer,r.language,g.accepted,g.omitted,g.is_current
 FROM ai_artifacts a JOIN ai_runs r ON r.id=a.run JOIN care_cases c ON c.id=r.case_id AND c.patient=r.payer
 JOIN guide_inputs g ON g.snapshot=r.snapshot AND g.case_id=r.case_id
 WHERE r.state='published' AND r.audience='private_patient' AND r.contract='fixture-guide-v1'
 AND r.release='fixture-v1' AND g.expected=json_array_length(g.citations)
 AND (a.citations=g.citations OR (g.accepted IS NULL AND a.payload_key IS NULL
 AND json_array_length(a.citations)=g.expected AND NOT EXISTS(
 SELECT 1 FROM json_each(g.citations) x LEFT JOIN json_each(a.citations) y ON y.key=x.key
 WHERE x.value->>'helper'<>0 OR json_remove(x.value,'$.helper') IS NOT y.value)));
--> statement-breakpoint
DROP VIEW current_guides;
--> statement-breakpoint
CREATE VIEW current_guides AS
 SELECT id,run,citations,case_id,payer,language,accepted,omitted FROM readable_guides WHERE is_current;
--> statement-breakpoint
-- Reject a damaged source before charging. Automatic refresh still records
-- a terminal failure without blocking a patient correction or withdrawal.
CREATE TRIGGER guide_reservation_guard BEFORE INSERT ON ai_runs WHEN NEW.price>0
BEGIN
 SELECT RAISE(ABORT,'stale_case') WHERE NOT EXISTS(
 SELECT 1 FROM guide_inputs g WHERE g.snapshot=NEW.snapshot AND g.case_id=NEW.case_id
 AND g.is_current AND g.expected=json_array_length(g.citations));
END;
