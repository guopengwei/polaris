-- A clinician awaiting approval has a membership but no care_access row.
-- Check the same unrevoked grant that would prevent a second acceptance.
CREATE TRIGGER prevent_member_invitation BEFORE INSERT ON care_invitations
WHEN EXISTS (
 SELECT 1 FROM care_grants g JOIN user u ON u.id=g.member
 WHERE g.case_id=NEW.case_id AND u.email=NEW.recipient AND g.revoked IS NULL
)
BEGIN
 SELECT RAISE(ABORT,'invalid_invitation');
END;
--> statement-breakpoint
-- An address may have changed since issue. Close outstanding offers for
-- the member's current address in the same statement that ends access.
CREATE TRIGGER expire_member_invitations AFTER UPDATE OF revoked ON care_grants
WHEN OLD.revoked IS NULL AND NEW.revoked IS NOT NULL
BEGIN
 UPDATE care_invitations SET expires=unixepoch()
 WHERE case_id=NEW.case_id AND recipient=(SELECT email FROM user WHERE id=NEW.member)
 AND accepted IS NULL AND expires>unixepoch();
END;
--> statement-breakpoint
-- Preserve accepted invitations and decisions. A legacy staff removal and
-- issue in the same second cannot reliably be ordered across tables. Require
-- a new invitation in that case too, without acting as either participant.
UPDATE care_invitations SET expires=unixepoch()
WHERE accepted IS NULL AND expires>unixepoch() AND EXISTS (
 SELECT 1 FROM care_grants g JOIN user u ON u.id=g.member
 JOIN care_invitations original ON original.id=g.invitation
 JOIN care_events issued ON issued.id=care_invitations.id
 WHERE g.case_id=care_invitations.case_id AND u.email=care_invitations.recipient
 AND (g.revoked IS NULL OR (original.scope IN ('nurse','physician','navigator')
 AND g.revoked>=issued.recorded))
);
--> statement-breakpoint
-- Changing a dormant clinical membership to View would grant access.
-- Require removal and a separate invitation for that change of audience.
CREATE TRIGGER prevent_inactive_downgrade BEFORE UPDATE OF scope ON care_grants
WHEN NEW.scope='view' AND OLD.scope IN ('nurse','physician','navigator')
 AND NOT EXISTS(SELECT 1 FROM care_access WHERE grant_id=OLD.id AND case_id=OLD.case_id)
BEGIN
 SELECT RAISE(ABORT,'stale_grant');
END;
