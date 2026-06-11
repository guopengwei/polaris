CREATE INDEX `document_insights_document_updated_idx`
  ON `document_insights` (`document_id`, `updated_at`);
--> statement-breakpoint
DELETE FROM `document_entities`
WHERE `id` NOT IN (
  SELECT MIN(`id`)
  FROM `document_entities`
  GROUP BY `document_id`, `entity_type`, `value`
);
--> statement-breakpoint
CREATE UNIQUE INDEX `document_entities_document_type_value_unique`
  ON `document_entities` (`document_id`, `entity_type`, `value`);
