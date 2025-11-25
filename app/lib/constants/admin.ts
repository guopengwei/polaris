/**
 * Admin campaign status values.
 * Used in both server-side services and client-side UI components.
 */
export const ADMIN_CAMPAIGN_STATUSES = [
  "draft",
  "active",
  "paused",
  "archived",
  "completed",
] as const;

export type AdminCampaignStatus = (typeof ADMIN_CAMPAIGN_STATUSES)[number];
