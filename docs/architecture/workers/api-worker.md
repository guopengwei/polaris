# API Worker

**Entry Point:** `workers/api/index.ts` (implied, check `wrangler.api.jsonc` to confirm)

## Overview
The API Worker provides a RESTful interface for external integrations and specific internal clients that require JSON-only responses without the SSR overhead.

## Responsibilities
- **External API:** Endpoints for third-party integrations (e.g., webhook receivers).
- **Authentication:** Token-based auth for API clients.
- **Upload Coordination:** Generates signed URLs for R2 uploads.
- **Webhook Handling:** Processes callbacks from Stripe, etc.

## Key Endpoints
- `POST /api/v1/uploads`: Request upload URL.
- `POST /api/v1/webhooks/stripe`: Stripe event handler.

## Dependencies
- Shares the same `DB` binding as the App Worker.
- Uses `R2` for generating presigned URLs.
