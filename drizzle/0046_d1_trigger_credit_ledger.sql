ALTER TABLE `credit_transactions` ADD `mutation_mode` text DEFAULT 'legacy' NOT NULL;--> statement-breakpoint
ALTER TABLE `credit_transactions` ADD `source_transaction_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `credit_transactions_source_type_unique` ON `credit_transactions` (`source_transaction_id`,`type`) WHERE "credit_transactions"."source_transaction_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX `payment_batch_items_ledger_unique` ON `payment_batch_items` (`ledger_entry_id`);--> statement-breakpoint

CREATE TRIGGER `credit_transactions_trigger_v1_validate`
BEFORE INSERT ON `credit_transactions`
WHEN NEW.`mutation_mode` = 'trigger_v1'
BEGIN
  SELECT (CASE
    WHEN NOT EXISTS (
      SELECT 1 FROM `credit_balances` WHERE `user_id` = NEW.`user_id`
    ) THEN RAISE(ABORT, 'credit_wallet_missing')
    WHEN NEW.`type` NOT IN (
      'purchase', 'free_trial', 'usage', 'refund', 'adjustment',
      'reservation', 'release'
    ) THEN RAISE(ABORT, 'credit_mutation_type_invalid')
    WHEN NEW.`type` IN ('purchase', 'adjustment', 'reservation', 'free_trial')
      AND NEW.`source_transaction_id` IS NOT NULL
      THEN RAISE(ABORT, 'credit_source_forbidden')
    WHEN NEW.`type` IN ('usage', 'refund', 'release')
      AND NOT EXISTS (
        SELECT 1 FROM `credit_transactions` AS source
        WHERE source.`id` = NEW.`source_transaction_id`
          AND source.`user_id` = NEW.`user_id`
          AND source.`type` IN ('reservation', 'free_trial')
          AND (NEW.`type` = 'release' OR abs(source.`amount`) = abs(NEW.`amount`))
      ) THEN RAISE(ABORT, 'credit_source_invalid')
    WHEN NEW.`type` = 'usage' AND EXISTS (
      SELECT 1 FROM `credit_transactions`
      WHERE `source_transaction_id` = NEW.`source_transaction_id`
        AND `type` = 'refund'
    ) THEN RAISE(ABORT, 'credit_source_already_refunded')
    WHEN NEW.`type` = 'refund' AND EXISTS (
      SELECT 1 FROM `credit_transactions`
      WHERE `source_transaction_id` = NEW.`source_transaction_id`
        AND `type` = 'usage'
    ) THEN RAISE(ABORT, 'credit_source_already_used')
    WHEN NEW.`type` = 'release' AND NOT EXISTS (
      SELECT 1 FROM `credit_transactions`
      WHERE `source_transaction_id` = NEW.`source_transaction_id`
        AND `type` = 'usage'
    ) THEN RAISE(ABORT, 'credit_usage_missing')
    WHEN NEW.`type` IN ('purchase', 'refund') AND NEW.`amount` <= 0
      THEN RAISE(ABORT, 'credit_amount_invalid')
    WHEN NEW.`type` IN ('reservation', 'free_trial', 'usage')
      AND NEW.`amount` >= 0 THEN RAISE(ABORT, 'credit_amount_invalid')
    WHEN NEW.`type` = 'release' AND NEW.`amount` <> 0
      THEN RAISE(ABORT, 'credit_amount_invalid')
    WHEN NEW.`type` = 'adjustment' AND NEW.`amount` = 0
      THEN RAISE(ABORT, 'credit_amount_invalid')
    WHEN NEW.`type` = 'free_trial' AND (
      json_valid(NEW.`metadata`) = 0
      OR json_extract(NEW.`metadata`, '$.freeTrialLimit') IS NULL
      OR (SELECT `free_trial_used` FROM `credit_balances`
          WHERE `user_id` = NEW.`user_id`) + abs(NEW.`amount`)
        > json_extract(NEW.`metadata`, '$.freeTrialLimit')
    ) THEN RAISE(ABORT, 'credit_free_trial_balance_insufficient')
    WHEN NEW.`type` IN ('reservation', 'usage', 'refund')
      AND (SELECT `type` FROM `credit_transactions`
           WHERE `id` = NEW.`source_transaction_id`) = 'reservation'
      AND (SELECT `reserved_balance` FROM `credit_balances`
           WHERE `user_id` = NEW.`user_id`) < abs(NEW.`amount`)
      AND NEW.`type` IN ('usage', 'refund')
      THEN RAISE(ABORT, 'credit_reserved_balance_insufficient')
    WHEN NEW.`type` = 'reservation'
      AND (SELECT `balance` FROM `credit_balances`
           WHERE `user_id` = NEW.`user_id`) < abs(NEW.`amount`)
      THEN RAISE(ABORT, 'credit_balance_insufficient')
    WHEN NEW.`type` = 'adjustment' AND NEW.`amount` < 0
      AND (SELECT `balance` FROM `credit_balances`
           WHERE `user_id` = NEW.`user_id`) < abs(NEW.`amount`)
      THEN RAISE(ABORT, 'credit_balance_insufficient')
    WHEN NEW.`type` = 'refund'
      AND (SELECT `type` FROM `credit_transactions`
           WHERE `id` = NEW.`source_transaction_id`) = 'free_trial'
      AND (SELECT `free_trial_used` FROM `credit_balances`
           WHERE `user_id` = NEW.`user_id`) < NEW.`amount`
      THEN RAISE(ABORT, 'credit_free_trial_balance_insufficient')
    WHEN NEW.`balance_after` <> (
      SELECT `balance` + CASE
        WHEN NEW.`type` IN ('purchase', 'adjustment') THEN NEW.`amount`
        WHEN NEW.`type` = 'reservation' THEN NEW.`amount`
        WHEN NEW.`type` = 'refund' AND (
          SELECT `type` FROM `credit_transactions`
          WHERE `id` = NEW.`source_transaction_id`
        ) = 'reservation' THEN NEW.`amount`
        ELSE 0
      END
      FROM `credit_balances` WHERE `user_id` = NEW.`user_id`
    ) THEN RAISE(ABORT, 'credit_balance_after_inconsistent')
  END);
END;--> statement-breakpoint

CREATE TRIGGER `credit_transactions_trigger_v1_apply`
AFTER INSERT ON `credit_transactions`
WHEN NEW.`mutation_mode` = 'trigger_v1'
BEGIN
  UPDATE `credit_balances`
  SET
    `balance` = `balance` + iif(
      NEW.`type` IN ('purchase', 'adjustment', 'reservation'),
      NEW.`amount`,
      iif(
        NEW.`type` = 'refund' AND (
          SELECT `type` FROM `credit_transactions`
          WHERE `id` = NEW.`source_transaction_id`
        ) = 'reservation',
        NEW.`amount`,
        0
      )
    ),
    `reserved_balance` = `reserved_balance` + iif(
      NEW.`type` = 'reservation',
      abs(NEW.`amount`),
      iif(
        NEW.`type` IN ('usage', 'refund') AND (
          SELECT `type` FROM `credit_transactions`
          WHERE `id` = NEW.`source_transaction_id`
        ) = 'reservation',
        -abs(NEW.`amount`),
        0
      )
    ),
    `lifetime_purchased` = `lifetime_purchased` + iif(
      NEW.`type` = 'purchase',
      NEW.`amount`,
      0
    ),
    `lifetime_used` = `lifetime_used` + iif(
      NEW.`type` = 'usage',
      abs(NEW.`amount`),
      0
    ),
    `free_trial_used` = `free_trial_used` + iif(
      NEW.`type` = 'free_trial',
      abs(NEW.`amount`),
      iif(
        NEW.`type` = 'refund' AND (
          SELECT `type` FROM `credit_transactions`
          WHERE `id` = NEW.`source_transaction_id`
        ) = 'free_trial',
        -NEW.`amount`,
        0
      )
    ),
    `updated_at` = NEW.`created_at`
  WHERE `user_id` = NEW.`user_id`;
END;
