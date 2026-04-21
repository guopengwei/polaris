CREATE TABLE `request_rate_limits` (
  `bucket` text PRIMARY KEY NOT NULL,
  `request_count` integer NOT NULL,
  `reset_at` integer NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);

CREATE INDEX `request_rate_limits_reset_idx`
ON `request_rate_limits` (`reset_at`);
