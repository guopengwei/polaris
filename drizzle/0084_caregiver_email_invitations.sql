CREATE TABLE caregiver_email_invitations (
 id TEXT PRIMARY KEY, patient_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 email TEXT NOT NULL, relationship TEXT, invited_by TEXT REFERENCES user(id) ON DELETE SET NULL,
 invited_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, legacy_user_id TEXT
);
--> statement-breakpoint
CREATE UNIQUE INDEX caregiver_email_invitation_unique ON caregiver_email_invitations(patient_id,email);
--> statement-breakpoint
-- Release email addresses reserved by the old invitation-only identities.
-- Accounts with credentials, sessions, accepted relationships or proxy ownership
-- are excluded. Keep an inactive opaque principal for any audit references.
INSERT INTO caregiver_email_invitations
 SELECT pc.id,pc.patient_id,lower(u.email),pc.relationship,pc.invited_by,pc.invited_at,
 coalesce(pc.invitation_expires_at,pc.invited_at+1209600),'pending',pc.created_at,pc.updated_at,u.id
 FROM patient_caregivers pc JOIN user u ON u.id=pc.caregiver_id
 WHERE u.emailVerified=0 AND u.role='caregiver_support' AND u.is_proxy=0
 AND pc.status='pending' AND pc.deleted_at IS NULL
 AND NOT EXISTS (SELECT 1 FROM patient_profiles WHERE patient_id=u.id)
 AND NOT EXISTS (SELECT 1 FROM documents WHERE patient_id=u.id)
 AND NOT EXISTS (SELECT 1 FROM messages WHERE sender_id=u.id)
 AND NOT EXISTS (SELECT 1 FROM account WHERE userId=u.id)
 AND NOT EXISTS (SELECT 1 FROM session WHERE userId=u.id)
 AND NOT EXISTS (SELECT 1 FROM patient_caregivers other WHERE other.caregiver_id=u.id AND other.status<>'pending')
 AND NOT EXISTS (SELECT 1 FROM user proxy WHERE proxy.proxy_owner_id=u.id);
--> statement-breakpoint
DELETE FROM patient_caregivers WHERE id IN (SELECT id FROM caregiver_email_invitations WHERE legacy_user_id IS NOT NULL);
--> statement-breakpoint
UPDATE user SET email='retired-invitation-' || id || '@polaris.invalid',name='Retired invitation',banned=1,banReason='invitation_identity_retired'
 WHERE id IN (SELECT legacy_user_id FROM caregiver_email_invitations);
--> statement-breakpoint
CREATE TRIGGER bind_verified_caregiver_invites AFTER UPDATE OF emailVerified ON user WHEN NEW.emailVerified=1 BEGIN
 INSERT OR IGNORE INTO patient_caregivers (id,patient_id,caregiver_id,status,relationship,access_level,role,invited_by,invited_at,invitation_expires_at,created_at,updated_at)
 SELECT id,patient_id,NEW.id,'pending',relationship,'view','view',invited_by,invited_at,expires_at,created_at,unixepoch()
 FROM caregiver_email_invitations WHERE email=lower(NEW.email) AND status='pending' AND expires_at>unixepoch();
 DELETE FROM caregiver_email_invitations WHERE email=lower(NEW.email) AND status='pending' AND expires_at>unixepoch();
END;
--> statement-breakpoint
CREATE TRIGGER bind_new_verified_caregiver_invites AFTER INSERT ON user WHEN NEW.emailVerified=1 BEGIN
 INSERT OR IGNORE INTO patient_caregivers (id,patient_id,caregiver_id,status,relationship,access_level,role,invited_by,invited_at,invitation_expires_at,created_at,updated_at)
 SELECT id,patient_id,NEW.id,'pending',relationship,'view','view',invited_by,invited_at,expires_at,created_at,unixepoch()
 FROM caregiver_email_invitations WHERE email=lower(NEW.email) AND status='pending' AND expires_at>unixepoch();
 DELETE FROM caregiver_email_invitations WHERE email=lower(NEW.email) AND status='pending' AND expires_at>unixepoch();
END;

--> statement-breakpoint
-- Close the race where verification finishes between the inviter's read/write.
CREATE TRIGGER bind_invite_to_verified_caregiver AFTER INSERT ON caregiver_email_invitations WHEN NEW.status='pending' AND NEW.expires_at>unixepoch() BEGIN
 INSERT OR IGNORE INTO patient_caregivers (id,patient_id,caregiver_id,status,relationship,access_level,role,invited_by,invited_at,invitation_expires_at,created_at,updated_at)
 SELECT NEW.id,NEW.patient_id,u.id,'pending',NEW.relationship,'view','view',NEW.invited_by,NEW.invited_at,NEW.expires_at,NEW.created_at,unixepoch()
 FROM user u WHERE lower(u.email)=NEW.email AND u.emailVerified=1 AND coalesce(u.banned,0)=0;
 DELETE FROM caregiver_email_invitations WHERE id=NEW.id AND EXISTS (SELECT 1 FROM patient_caregivers WHERE id=NEW.id);
END;

--> statement-breakpoint
CREATE TRIGGER bind_renewed_invite_to_verified_caregiver AFTER UPDATE OF expires_at,status ON caregiver_email_invitations WHEN NEW.status='pending' AND NEW.expires_at>unixepoch() BEGIN
 INSERT OR IGNORE INTO patient_caregivers (id,patient_id,caregiver_id,status,relationship,access_level,role,invited_by,invited_at,invitation_expires_at,created_at,updated_at)
 SELECT NEW.id,NEW.patient_id,u.id,'pending',NEW.relationship,'view','view',NEW.invited_by,NEW.invited_at,NEW.expires_at,NEW.created_at,unixepoch()
 FROM user u WHERE lower(u.email)=NEW.email AND u.emailVerified=1 AND coalesce(u.banned,0)=0;
 DELETE FROM caregiver_email_invitations WHERE id=NEW.id AND EXISTS (SELECT 1 FROM patient_caregivers WHERE id=NEW.id);
END;
