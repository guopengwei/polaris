-- Ended grants retain their original foreign keys. Only a live grant occupies the pair.
UPDATE patient_caregivers
SET status = 'revoked', revoked_at = coalesce(revoked_at, deleted_at, updated_at),
    role = 'view', access_level = 'view', manage_confirmed_at = NULL, manage_confirmed_by = NULL
WHERE revoked_at IS NOT NULL OR deleted_at IS NOT NULL OR status = 'revoked';
--> statement-breakpoint
DROP INDEX patient_caregivers_unique;
--> statement-breakpoint
CREATE UNIQUE INDEX patient_caregivers_unique ON patient_caregivers(patient_id,caregiver_id)
 WHERE deleted_at IS NULL AND status <> 'revoked';
--> statement-breakpoint
-- The audit event is the command. Any failed projection rolls back its insert.
CREATE TRIGGER apply_caregiver_access_decision
AFTER INSERT ON support_audit_entries
WHEN NEW.resource_type='caregiver_access'
  AND NEW.action IN ('approve_manage_access','deny_manage_access')
  AND json_extract(CASE WHEN json_valid(NEW.metadata) THEN NEW.metadata ELSE '{}' END,'$.decisionVersion')=1
BEGIN
  UPDATE patient_caregivers
  SET role=CASE NEW.action WHEN 'approve_manage_access' THEN 'manage' ELSE 'view' END,
      access_level=CASE NEW.action WHEN 'approve_manage_access' THEN 'edit' ELSE 'view' END,
      manage_confirmed_at=CASE WHEN NEW.action='approve_manage_access' THEN NEW.created_at END,
      manage_confirmed_by=CASE WHEN NEW.action='approve_manage_access' THEN NEW.actor_id END,
      updated_at=NEW.created_at
  WHERE id=NEW.resource_id AND patient_id=NEW.patient_id AND patient_id=NEW.actor_id
      AND caregiver_id=json_extract(NEW.metadata,'$.caregiverId')
      AND status='accepted' AND revoked_at IS NULL AND deleted_at IS NULL;
  SELECT CASE WHEN changes() <> 1 THEN RAISE(ABORT,'manage-access-request-resolved') END;
END;
