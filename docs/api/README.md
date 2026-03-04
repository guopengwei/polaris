# API Reference

Documentation for the Polaris API.

## Endpoints

The API is split into internal (React Router) and external (Worker) endpoints.

*   **Internal**: `app/routes/api/*` - Used by the frontend.
    *   **Polling**: `/api/poll/*` - Lightweight status endpoints for targeted polling (Documents, Guidelines, Explore, Second Opinion, Trials, Report PDFs).
    *   **Reports**: `/api/reports/:type/:id/pdf` - Authenticated PDF download.
    *   **Reports**: `/api/reports/:type/:id/email` - Send report PDF via email.
*   **External**: `workers/api/*` - Used by 3rd party integrations.

*(TODO: Add Swagger/OpenAPI spec link here)*
