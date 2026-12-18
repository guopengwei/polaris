-- Serialize delivery across the queue and cron. An uncertain submission
-- remains claimed and requires reconciliation by the operator.
CREATE TABLE visit_mail_attempts (
 reminder TEXT PRIMARY KEY NOT NULL REFERENCES visit_reminders(id) ON DELETE CASCADE,
 started INTEGER NOT NULL
);
