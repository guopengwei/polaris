ALTER TABLE `payment_batches`
ADD COLUMN `submission_lease_expires_at` integer;

CREATE INDEX `payment_batches_submission_lease_idx`
ON `payment_batches` (`status`, `submission_lease_expires_at`);

ALTER TABLE `reminder_deliveries`
ADD COLUMN `delivery_key` text;

ALTER TABLE `reminder_deliveries`
ADD COLUMN `dispatch_lease_expires_at` integer;

ALTER TABLE `reminder_deliveries`
ADD COLUMN `queue_enqueued_at` integer;

CREATE UNIQUE INDEX `reminder_deliveries_key_unique`
ON `reminder_deliveries` (`delivery_key`)
WHERE `delivery_key` IS NOT NULL;

CREATE INDEX `reminder_deliveries_dispatch_idx`
ON `reminder_deliveries` (`status`, `dispatch_lease_expires_at`, `scheduled_for`);

ALTER TABLE `email_notifications`
ADD COLUMN `idempotency_key` text;

ALTER TABLE `email_notifications`
ADD COLUMN `lease_expires_at` integer;

ALTER TABLE `email_notifications`
ADD COLUMN `provider_message_id` text;

ALTER TABLE `email_notifications`
ADD COLUMN `updated_at` integer;

CREATE UNIQUE INDEX `email_notifications_idempotency_unique`
ON `email_notifications` (`idempotency_key`)
WHERE `idempotency_key` IS NOT NULL;

CREATE INDEX `email_notifications_lease_idx`
ON `email_notifications` (`status`, `lease_expires_at`);
