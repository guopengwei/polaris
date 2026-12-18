CREATE TABLE `staff_grant_closures` (
	`grant_id` text PRIMARY KEY NOT NULL,
	`review` text,
	`reason` text NOT NULL,
	`recorded` integer NOT NULL,
	FOREIGN KEY (`grant_id`) REFERENCES `care_grants`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`review`) REFERENCES `credential_reviews`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "staff_end_reason" CHECK(("staff_grant_closures"."reason"='identity' AND "staff_grant_closures"."review" IS NULL) OR ("staff_grant_closures"."reason" IN ('withdrawn','expired') AND "staff_grant_closures"."review" IS NOT NULL))
);

--> statement-breakpoint
-- A pending invitation and professional standing are independent. A grant
-- accepted after an approval expired has never relied on that approval.
CREATE VIEW expired_staff_grants AS
 SELECT g.id AS grant_id,r.id AS review,r.expires
 FROM care_grants g JOIN care_invitations i ON i.id=g.invitation
 JOIN credential_reviews r ON r.subject=g.member AND r.scope=g.scope
 WHERE g.revoked IS NULL AND g.scope IN ('nurse','physician','navigator')
 AND r.approved=1 AND r.expires<=unixepoch() AND i.accepted<r.expires
 AND NOT EXISTS (SELECT 1 FROM credential_reviews n WHERE n.subject=g.member AND n.scope=g.scope AND n.rowid>r.rowid);
--> statement-breakpoint
-- Use the ordinary grant removal path to release tasks, move unresolved
-- handoffs to backup and suppress their unsent notifications atomically.
CREATE TRIGGER close_staff_grant AFTER INSERT ON staff_grant_closures
BEGIN
 UPDATE care_grants SET revoked=NEW.recorded,confirmed=NULL
 WHERE id=NEW.grant_id AND revoked IS NULL AND scope IN ('nurse','physician','navigator');
 SELECT RAISE(ABORT,'stale_grant') WHERE changes()<>1;
 INSERT INTO room_intents(case_id,id,due)
 SELECT case_id,'room-'||lower(hex(randomblob(16))),unixepoch()
 FROM care_grants g WHERE id=NEW.grant_id AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=g.case_id)
 ON CONFLICT(case_id) DO UPDATE SET id=excluded.id,due=excluded.due;
END;
--> statement-breakpoint
CREATE TRIGGER retain_staff_closure BEFORE DELETE ON staff_grant_closures
BEGIN
 SELECT RAISE(ABORT,'immutable_decision');
END;
--> statement-breakpoint
CREATE TRIGGER keep_staff_closure BEFORE UPDATE ON staff_grant_closures
BEGIN
 SELECT RAISE(ABORT,'immutable_decision');
END;
--> statement-breakpoint
CREATE TRIGGER keep_staff_closed BEFORE UPDATE OF revoked ON care_grants
WHEN NEW.revoked IS NOT OLD.revoked AND EXISTS(SELECT 1 FROM staff_grant_closures WHERE grant_id=OLD.id)
 AND OLD.revoked IS NOT NULL
BEGIN
 SELECT RAISE(ABORT,'immutable_decision');
END;
--> statement-breakpoint
DROP TRIGGER end_unverified_nurse;
--> statement-breakpoint
CREATE TRIGGER end_unverified_staff AFTER UPDATE OF emailVerified ON user
WHEN OLD.emailVerified=1 AND NEW.emailVerified=0
BEGIN
 INSERT INTO staff_grant_closures(grant_id,review,reason,recorded)
 SELECT id,NULL,'identity',unixepoch() FROM care_grants WHERE revoked IS NULL
 AND member=NEW.id AND scope IN ('nurse','physician','navigator');
 UPDATE care_invitations SET expires=unixepoch()
 WHERE recipient=OLD.email AND scope IN ('nurse','physician','navigator') AND accepted IS NULL AND expires>unixepoch();
END;
--> statement-breakpoint
-- A new approval may race scheduled expiry repair. Resolve the previous
-- decision by insertion order, even when both were recorded in one second.
CREATE TRIGGER refresh_staff_standing AFTER INSERT ON credential_reviews
BEGIN
 INSERT INTO staff_grant_closures(grant_id,review,reason,recorded)
 SELECT g.id,CASE WHEN prior.expires<=NEW.recorded THEN prior.id ELSE NEW.id END,
 CASE WHEN prior.expires<=NEW.recorded THEN 'expired' ELSE 'withdrawn' END,NEW.recorded
 FROM care_grants g JOIN care_invitations i ON i.id=g.invitation
 JOIN credential_reviews prior ON prior.rowid=(SELECT max(r.rowid) FROM credential_reviews r
 WHERE r.subject=NEW.subject AND r.scope=NEW.scope AND r.rowid<NEW.rowid)
 WHERE g.member=NEW.subject AND g.scope=NEW.scope AND g.revoked IS NULL
 AND prior.approved=1 AND i.accepted<prior.expires AND (NEW.approved=0 OR prior.expires<=NEW.recorded);
 INSERT INTO room_intents(case_id,id,due)
 SELECT case_id,'room-'||lower(hex(randomblob(16))),unixepoch()
 FROM care_grants g WHERE member=NEW.subject AND scope=NEW.scope AND revoked IS NULL
 AND NEW.approved=1 AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=g.case_id)
 ON CONFLICT(case_id) DO UPDATE SET id=excluded.id,due=excluded.due;
END;
--> statement-breakpoint
INSERT INTO staff_grant_closures(grant_id,review,reason,recorded)
 SELECT id,NULL,'identity',unixepoch() FROM care_grants
 WHERE scope IN ('nurse','physician','navigator') AND revoked IS NULL AND member IN(SELECT id FROM user WHERE emailVerified=0);
--> statement-breakpoint
UPDATE care_invitations SET expires=unixepoch()
 WHERE scope IN ('nurse','physician','navigator') AND accepted IS NULL AND expires>unixepoch()
 AND recipient IN(SELECT email FROM user WHERE emailVerified=0);
--> statement-breakpoint
-- Before this migration, an intervening withdrawal or lapse could leave
-- an old assignment usable again. Keep the earliest break for each grant.
-- On a same-second withdrawal and acceptance we require a new invitation.
INSERT INTO staff_grant_closures(grant_id,review,reason,recorded)
 SELECT grant_id,review,reason,unixepoch() FROM (
 SELECT g.id AS grant_id,CASE WHEN r.expires<=n.recorded THEN r.id ELSE n.id END AS review,
 CASE WHEN r.expires<=n.recorded THEN 'expired' ELSE 'withdrawn' END AS reason,
 row_number() OVER (PARTITION BY g.id ORDER BY n.rowid) AS position
 FROM care_grants g JOIN care_invitations i ON i.id=g.invitation
 JOIN credential_reviews r ON r.subject=g.member AND r.scope=g.scope
 JOIN credential_reviews n ON n.rowid=(SELECT min(q.rowid) FROM credential_reviews q
 WHERE q.subject=r.subject AND q.scope=r.scope AND q.rowid>r.rowid)
 WHERE g.revoked IS NULL AND g.scope IN ('nurse','physician','navigator')
 AND r.approved=1 AND i.accepted<r.expires AND i.accepted<=n.recorded
 AND (n.approved=0 OR r.expires<=n.recorded)
 ) WHERE position=1;
--> statement-breakpoint
INSERT INTO staff_grant_closures(grant_id,review,reason,recorded)
 SELECT grant_id,review,'expired',unixepoch() FROM expired_staff_grants;
