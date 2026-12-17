-- Urgent symptom submissions write the clinical row and safety receipt as one
-- D1 statement. The app sets actor and safety classification after authorization.
CREATE TRIGGER self_report_urgent_audit
AFTER INSERT ON patient_self_reports
WHEN json_type(CASE WHEN json_valid(NEW.metadata) THEN NEW.metadata END, '$.acuteRiskAudit') = 'object'
BEGIN
  INSERT INTO support_audit_entries (
    id, actor_id, patient_id, action, resource_type, resource_id, metadata, created_at
  ) VALUES (
    'acute-self-report:' || NEW.id,
    json_extract(NEW.metadata, '$.acuteRiskAudit.actorId'),
    NEW.patient_id,
    'acute_risk_detected',
    'self_report',
    NEW.id,
    json_object(
      'category', json_extract(NEW.metadata, '$.acuteRiskAudit.category'),
      'ruleId', json_extract(NEW.metadata, '$.acuteRiskAudit.ruleId'),
      'responseType', 'fixed_emergency_escalation'
    ),
    NEW.created_at
  );
END;
