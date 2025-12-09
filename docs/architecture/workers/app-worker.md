# App Worker

**Entry Point:** `workers/app.ts`

## Overview
The App Worker is the heart of the Polaris platform. It is a Server-Side Rendered (SSR) application built with React Router 7 and Cloudflare Workers. It handles all user-facing interactions, HTML rendering, and session management.

## Responsibilities
- **Routing:** Handles all URL routing via React Router.
- **SSR:** Renders React components to HTML on the edge.
- **Authentication:** Manages user sessions, OAuth callbacks, and protection logic using `better-auth`.
- **Data Fetching:** Calls D1, KV, and other workers (via Service Bindings) to populate UI data in `loaders`.
- **Form Handling:** Processes form submissions via `actions`.

## Key Bindings
- `DB`: D1 Database for application data.
- `APP_KV`: Session storage and caching.
- `API_SERVICE`: Service binding to the API worker (internal calls).
- `AI_SERVICE`, `DOC_SERVICE`, etc.: Bindings to offload tasks.

## Scaling
This worker scales automatically with traffic. It is stateless, relying on D1/KV for persistence.
