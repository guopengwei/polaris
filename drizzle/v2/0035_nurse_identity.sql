-- Loss of verified identity ends a nurse's patient-granted assignment.
-- Reuse the normal revocation path for any current responsibility.
CREATE TRIGGER end_unverified_nurse AFTER UPDATE OF emailVerified ON user
WHEN OLD.emailVerified=1 AND NEW.emailVerified=0
BEGIN
 UPDATE care_grants SET revoked=unixepoch(),confirmed=NULL
 WHERE member=NEW.id AND scope='nurse' AND revoked IS NULL;
 UPDATE care_invitations SET expires=unixepoch()
 WHERE recipient=OLD.email AND scope='nurse' AND accepted IS NULL;
END;
--> statement-breakpoint
UPDATE care_grants SET revoked=unixepoch(),confirmed=NULL
 WHERE scope='nurse' AND revoked IS NULL AND member IN(SELECT id FROM user WHERE emailVerified=0);
--> statement-breakpoint
UPDATE care_invitations SET expires=unixepoch()
 WHERE scope='nurse' AND accepted IS NULL AND recipient IN(SELECT email FROM user WHERE emailVerified=0);
