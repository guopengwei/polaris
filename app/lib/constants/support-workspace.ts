/**
 * Constants for Support Workspace
 */

// Pagination
export const DEFAULT_QUEUE_PAGE_SIZE = 25;
export const MAX_QUEUE_PAGE_SIZE = 100;

// Invitation expiry
export const INVITATION_EXPIRY_DAYS = 14;
export const INVITATION_EXPIRY_MS =
  INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

// Rate limiting
export const QUEUE_REFRESH_RATE_LIMIT_MS = 5000; // 5 seconds between refreshes
export const NOTIFICATION_RATE_LIMIT_PER_HOUR = 10;
export const INVITATION_RESEND_RATE_LIMIT_HOURS = 24;

// Real-time updates
export const QUEUE_STREAM_HEARTBEAT_INTERVAL_MS = 30000; // 30 seconds
export const QUEUE_STREAM_POLL_INTERVAL_MS = 5000; // 5 seconds
export const QUEUE_STREAM_MAX_RECONNECT_ATTEMPTS = 5;

// Attention event expiry
export const ATTENTION_EVENT_AUTO_CLEAR_DAYS = 30;

// Audit log retention
export const AUDIT_LOG_RETENTION_YEARS = 7; // HIPAA requirement: 6+ years

// Cache TTL
export const ATTENTION_EVENTS_CACHE_TTL_SECONDS = 60; // 1 minute
export const PATIENT_QUEUE_CACHE_TTL_SECONDS = 30; // 30 seconds
