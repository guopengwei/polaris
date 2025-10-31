# Code Review Status

_Last verified: 2025-10-31_

The previously documented issues were re-validated against the current Polaris codebase. Most findings have already been addressed or were false positives. The sections below capture the current state.

## Outstanding Issues

### Medium · Static admin allowlist
- **File:** `app/lib/auth/auth.server.ts:17`
- **Summary:** The Better Auth `admin` plugin is configured with a hard-coded `adminUserIds` array (`["F9CgW4v5USKvUNTIGBiafa6xrgDjaOhS"]`). This works for the seeded demo user but is brittle in real deployments—rotating the initial admin or onboarding additional administrators requires a code change.
- **Recommendation:** Load admin identifiers from configuration (e.g., environment variable or database flag) so privileges can be managed operationally without redeploying the worker.

## Resolved / Not an Issue

- **Content-Security-Policy:** `app/entry.server.tsx` sets a nonce per request and combines it with `script-src 'strict-dynamic'`. This is an accepted pattern endorsed by React 18 server rendering guidance; no action required.
- **`documentId` validation:** `app/routes/dashboard/documents.$documentId.tsx` delegates to Drizzle queries with parameter binding on `documents.id` and `documents.patientId`. Attempts to fetch an unknown ID return `404`, so no injection risk was observed.
- **`dangerouslySetInnerHTML` usage:** `app/root.tsx` serializes `ENV` with `JSON.stringify` before embedding. Because the payload is JSON and not executable markup, the risk of XSS is mitigated. A switch to a data attribute is optional rather than required.
- **Rate limiting on auth flows:** Better Auth is configured with `rateLimit` (`window: 60`, `max: 10`) which applies to sign-in/sign-up endpoints, so brute-force protection is present.
- **Password change session handling:** Better Auth’s session store invalidates prior sessions when `storeSessionInDatabase` is enabled (as is the case here). No additional work is needed.
- **`isbot` usage:** React Router’s server entry follows the React docs recommendation to await streaming completion for bots; this is not considered a vulnerability.
- **`getPatientDocumentDetail` null handling:** The service returns `null` when a document is missing, and the loader responds with `404`. There is no unchecked null dereference.
- **Production `console.log`:** Logging is gated behind `isDevelopment`, so no sensitive data is written in production builds.
- **Style/Comments:** Biome formatting and linting are enforced via `pnpm lint`; style consistency and documentation are considered adequate.

No additional high or critical issues were identified during this review.
