CREATE TABLE `credit_balances` (
	`user_id` text PRIMARY KEY NOT NULL,
	`balance` integer DEFAULT 0 NOT NULL,
	`reserved_balance` integer DEFAULT 0 NOT NULL,
	`lifetime_purchased` integer DEFAULT 0 NOT NULL,
	`lifetime_used` integer DEFAULT 0 NOT NULL,
	`free_trial_used` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `credit_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`balance_after` integer NOT NULL,
	`service_type` text,
	`job_id` text,
	`stripe_session_id` text,
	`stripe_payment_intent_id` text,
	`description` text,
	`metadata` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `credit_transactions_user_idx` ON `credit_transactions` (`user_id`);--> statement-breakpoint
CREATE INDEX `credit_transactions_type_idx` ON `credit_transactions` (`type`);--> statement-breakpoint
CREATE INDEX `credit_transactions_job_idx` ON `credit_transactions` (`job_id`);--> statement-breakpoint
CREATE INDEX `credit_transactions_created_idx` ON `credit_transactions` (`created_at`);--> statement-breakpoint
CREATE TABLE `job_payment_records` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`service_type` text NOT NULL,
	`job_id` text NOT NULL,
	`payment_status` text NOT NULL,
	`reservation_transaction_id` text,
	`credits_charged` integer DEFAULT 0 NOT NULL,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `job_payment_records_user_idx` ON `job_payment_records` (`user_id`);--> statement-breakpoint
CREATE INDEX `job_payment_records_job_idx` ON `job_payment_records` (`job_id`);--> statement-breakpoint
CREATE INDEX `job_payment_records_service_idx` ON `job_payment_records` (`service_type`);--> statement-breakpoint
CREATE UNIQUE INDEX `job_payment_records_unique` ON `job_payment_records` (`service_type`,`job_id`);--> statement-breakpoint
CREATE TABLE `stripe_checkout_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`stripe_customer_id` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`credits_purchased` integer NOT NULL,
	`amount_cents` integer NOT NULL,
	`currency` text DEFAULT 'usd' NOT NULL,
	`payment_intent_id` text,
	`metadata` text,
	`expires_at` integer NOT NULL,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `stripe_checkout_sessions_user_idx` ON `stripe_checkout_sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `stripe_checkout_sessions_status_idx` ON `stripe_checkout_sessions` (`status`);--> statement-breakpoint
CREATE TABLE `stripe_customers` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`stripe_customer_id` text NOT NULL,
	`email` text NOT NULL,
	`metadata` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stripe_customers_user_id_unique` ON `stripe_customers` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `stripe_customers_stripe_customer_id_unique` ON `stripe_customers` (`stripe_customer_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `stripe_customers_user_idx` ON `stripe_customers` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `stripe_customers_stripe_idx` ON `stripe_customers` (`stripe_customer_id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `documents_patient_checksum_unique` ON `documents` (`patient_id`,`checksum`);