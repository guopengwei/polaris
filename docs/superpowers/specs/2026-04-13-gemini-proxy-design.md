# Gemini Proxy Worker - Design Spec

**Date**: 2026-04-13
**Status**: Approved (brainstorm)
**Approach**: Dedicated raw HTTP passthrough worker

---

## Overview

Add a dedicated Cloudflare Worker that exposes a Gemini-compatible REST
surface to trusted callers while keeping the real Google API key on the
server side. Callers send Gemini REST requests to the worker with
`Authorization: Bearer <PROXY_API_TOKEN>`. The worker validates that token,
forwards the request to Google's Generative Language API, injects
`GEMINI_API_KEY`, and returns the upstream response with minimal changes.

The goal is compatibility, not abstraction. The worker should preserve the
Gemini REST shape closely enough that existing Gemini clients can be pointed at
the worker with minimal request changes beyond the base URL and proxy auth.

## Goals

- Preserve Gemini REST path and payload shape.
- Support broad Generative Language API usage, including model operations,
  content generation, files, batches, and cached content endpoints.
- Keep the worker implementation simple and transport-oriented.
- Keep `GEMINI_API_KEY` secret and never expose it to clients.
- Return upstream Google responses largely unchanged, including streaming
  bodies and Google-native error payloads.

## Non-Goals

- No CORS handling.
- No Polaris-specific request schema or SDK wrapper.
- No prompt caching, model fallback, circuit breaker, or AI abstraction layer.
- No forwarding to arbitrary upstream hosts.
- No endpoint-specific business logic for Gemini resources.

---

## API Contract

### Base Behavior

The worker acts as a transparent proxy for Google's Generative Language REST
API under:

- `/v1/*`
- `/v1beta/*`
- `/upload/v1/*`
- `/upload/v1beta/*`

These paths are forwarded to:

- `https://generativelanguage.googleapis.com/v1/*`
- `https://generativelanguage.googleapis.com/v1beta/*`
- `https://generativelanguage.googleapis.com/upload/v1/*`
- `https://generativelanguage.googleapis.com/upload/v1beta/*`

Any other request path is rejected locally.

### Authentication

Clients must send:

```http
Authorization: Bearer <PROXY_API_TOKEN>
```

The worker validates the bearer token using constant-time comparison.

If the token is missing or invalid, return:

- `401 Unauthorized`

The worker does not accept public unauthenticated access.

### Supported Methods

The worker forwards standard Gemini REST methods without endpoint-specific
branching:

- `GET`
- `POST`
- `PUT`
- `PATCH`
- `DELETE`
- `HEAD`

`OPTIONS` is not handled specially because CORS is explicitly out of scope.

### Query String Handling

The worker preserves the incoming query string except for credential-bearing
parameters that must not be trusted from callers.

Specifically:

- Strip any incoming `key` query parameter before forwarding.
- Preserve all other query parameters exactly.

This prevents callers from overriding the worker's configured Google API key.

### Header Handling

The worker forwards request headers conservatively:

- Remove caller `Authorization`
- Remove caller `x-goog-api-key`
- Remove hop-by-hop headers such as `host`
- Preserve other safe headers, including `x-goog-api-client`,
  `content-type`, and tracing headers where applicable
- Add upstream `x-goog-api-key: <GEMINI_API_KEY>`

The worker must never forward `PROXY_API_TOKEN` to Google.

### Request Body Handling

The worker forwards the original request body as-is.

Requirements:

- Do not parse and reserialize JSON bodies.
- Do not buffer request bodies unnecessarily.
- Support multipart upload bodies for file endpoints.
- Support streaming request/response behavior where the platform allows it.

This keeps compatibility high for Gemini REST endpoints that expect raw upload
or structured JSON payloads.

### Response Handling

The worker returns the upstream Google response with minimal modification:

- Preserve upstream status code
- Preserve upstream response body
- Preserve upstream `content-type`
- Preserve streaming response bodies for streaming Gemini endpoints when
  returned by Google

The proxy should not wrap Google errors in Polaris-specific JSON envelopes.
If Google returns a Gemini-shaped error payload, the caller should receive that
payload directly.

---

## Architecture

### Worker Placement

Create a new dedicated worker:

- `workers/gemini-proxy/index.ts`
- `wrangler.gemini-proxy.jsonc`

This worker is intentionally isolated from the existing `workers/ai` adapter
stack because the AI worker is optimized for Polaris jobs, prompts, caching,
and provider abstraction rather than broad REST-shape passthrough.

### Runtime Shape

The implementation should stay lightweight and follow existing worker patterns
in the repo where they help, but avoid unnecessary middleware layers.

Recommended runtime shape:

- One fetch handler
- Small local helpers for:
  - bearer token parsing
  - constant-time secret comparison
  - path validation
  - upstream URL construction
  - request header sanitization
- Unauthenticated `/health` endpoint for operational checks

### Upstream Restriction

The worker only proxies to:

- `https://generativelanguage.googleapis.com`

No dynamic upstream host selection is allowed. The upstream origin is fixed in
code to prevent misuse as a general-purpose proxy.

### Secrets And Config

Required secrets:

- `GEMINI_API_KEY`
- `PROXY_API_TOKEN`

Optional variables:

- `ENVIRONMENT`

If either required secret is missing, the worker returns:

- `500 Internal Server Error`

This is an operator misconfiguration, not a client error.

---

## Request Routing Rules

### Allowed Paths

The worker accepts only paths that begin with one of:

- `/v1/`
- `/v1beta/`
- `/upload/v1/`
- `/upload/v1beta/`

Examples of compatible resource paths:

- `/v1beta/models`
- `/v1beta/models/gemini-2.5-pro:generateContent`
- `/v1beta/models/gemini-2.5-flash:streamGenerateContent`
- `/upload/v1beta/files`
- `/v1beta/files`
- `/v1beta/batches`
- `/v1beta/cachedContents`

Any path outside the allowed prefixes returns:

- `404 Not Found`

This keeps the worker narrowly scoped to Gemini REST behavior.

### Health Endpoint

Add a local health route:

- `GET /health`

Response:

```json
{ "status": "ok" }
```

This route is for operational visibility and does not proxy upstream traffic.

This route is intentionally unauthenticated, matching other repo worker health
checks.

---

## Security Model

### Proxy Auth

The worker enforces a separate caller credential from the Google API key:

- Caller secret: `PROXY_API_TOKEN`
- Upstream secret: `GEMINI_API_KEY`

This separation allows the proxy token to be rotated or revoked without
changing the real Google credential.

### Credential Scrubbing

Before forwarding upstream:

- remove caller `Authorization`
- remove `x-goog-api-key`
- remove query param `key`

Then inject:

- `x-goog-api-key: <GEMINI_API_KEY>`

This ensures the worker is always authoritative for upstream authentication.

### Logging

Do not log request bodies or credential values.

If request logging is added, it should be limited to:

- method
- path
- status
- duration
- request ID or trace ID

This keeps logs useful without leaking prompts, uploads, or secrets.

### Abuse Boundaries

This worker is not intended to be a generic proxy. Abuse boundaries are:

- fixed upstream host
- auth required on proxy requests
- restricted Gemini path prefixes only

Rate limiting is not required for the first version.

---

## Error Model

The worker should emit local errors only for proxy-level failures:

### Local Errors

- `401` when proxy auth is missing or invalid
- `404` when the path is outside the allowed Gemini prefixes
- `500` when required worker secrets are missing
- `502` when the upstream fetch fails before an HTTP response is received

### Upstream Errors

If Google returns any HTTP response, including `4xx` and `5xx`, return it to
the caller unchanged as much as possible.

Examples:

- invalid model name -> Google `400`
- malformed multipart request -> Google `400`
- quota exceeded -> Google `429`
- internal Google failure -> Google `500`

The proxy should not reinterpret these into Polaris error shapes.

---

## Testing Strategy

### Unit Tests

Add focused tests for:

- bearer token extraction from `Authorization`
- constant-time token comparison behavior
- path prefix validation
- upstream URL construction
- query string sanitization that removes `key`
- header sanitization that removes caller auth and Google auth headers

### Worker Fetch Tests

Mock upstream `fetch` and verify:

- allowed Gemini paths are proxied
- disallowed paths return `404`
- missing or invalid proxy token returns `401`
- missing `GEMINI_API_KEY` or `PROXY_API_TOKEN` returns `500`
- request method is preserved
- request body is forwarded unchanged
- upstream response status/body/headers are preserved

### Streaming Regression Test

Add a test for a streaming-style upstream response to verify the worker does
not eagerly parse or wrap the body before returning it.

### Upload Regression Test

Add a test for multipart or binary upload-style requests to verify the worker
does not parse and reconstruct the body.

---

## Repo Changes

Expected files to add or update:

- `workers/gemini-proxy/index.ts`
- `wrangler.gemini-proxy.jsonc`
- worker tests for the proxy
- `scripts/deploy-all-workers.mjs`
- `scripts/env/push-secrets.mjs`

If generated worker typings depend on Wrangler config discovery, run the
project's type generation step so the new worker config is reflected in local
types.

---

## Deployment Notes

### Wrangler Config

The worker should have its own Wrangler config with:

- unique worker name
- `main` pointing at `workers/gemini-proxy/index.ts`
- standard compatibility date used by current workers
- observability enabled

No D1, R2, KV, queue, or CORS configuration is required for the first
version.

### Secrets Push

Update the secret push script so `wrangler.gemini-proxy.jsonc` receives:

- `GEMINI_API_KEY`
- `PROXY_API_TOKEN`

### Deploy Ordering

Update the multi-worker deploy script so the new worker is included in normal
deployment runs.

Because this worker has no service bindings from other workers, it can be
deployed alongside other independent service workers.

---

## Open Questions Resolved

- Preserve Gemini REST shape: yes
- Require proxy bearer auth: yes
- Support broad Gemini REST resources: yes
- Restrict upstream to Google's Generative Language API only: yes
- Add CORS handling: no

---

## Recommendation

Implement the proxy as a dedicated raw HTTP passthrough worker rather than
building on top of the existing Polaris AI abstractions. That keeps the code
small, the behavior predictable, and Gemini API compatibility high while still
meeting the core security goal of hiding the real Google API key behind a
server-side bearer-protected edge service.
