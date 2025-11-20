CREATE TABLE `external_api_rate_limits` (
  `name` text PRIMARY KEY NOT NULL,
  `next_available_at` integer NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
