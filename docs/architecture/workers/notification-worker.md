# Notification Worker

**Entry Point:** `workers/notifications/index.ts`

## Overview
Reliably delivers emails and push notifications.

## Features
- **Retry Logic:** Uses Cloudflare Queues exponential backoff for failed deliveries.
- **Templates:** Renders React-email templates for consistent branding.
- **Tracking:** Logs delivery status and opens (if configured).

## Queues
- **Consumer:** `polaris-notifications`
