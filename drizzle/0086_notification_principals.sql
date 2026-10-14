-- Legacy addresses cannot prove account identity; leave their principal unassigned.
ALTER TABLE email_notifications ADD COLUMN recipient_user_id TEXT REFERENCES user(id) ON DELETE CASCADE;
--> statement-breakpoint
CREATE INDEX email_notifications_recipient_idx ON email_notifications(recipient_user_id);
--> statement-breakpoint
CREATE TRIGGER erase_account_notifications BEFORE DELETE ON user BEGIN
  DELETE FROM email_notifications WHERE recipient_user_id = OLD.id
    OR (recipient_user_id IS NULL AND "to" = OLD.email)
    OR (json_valid(data) AND (json_extract(data, '$.patientId') = OLD.id
      OR json_extract(data, '$.requestedBy') = OLD.id
      OR json_extract(data, '$.patientEmail') = OLD.email
      OR json_extract(data, '$.caregiverEmail') = OLD.email
      OR json_extract(data, '$.todoId') IN (SELECT id FROM todo WHERE patient_id = OLD.id)));
END;
--> statement-breakpoint
ALTER TABLE email_notifications ADD COLUMN lease_token TEXT;
