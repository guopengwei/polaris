# Cloudflare Email Service Migration - Design Spec

**Date**: 2026-04-20
**Status**: Approved (brainstorm)
**Approach**: In-place transport swap with shared Cloudflare adapter

---

## Overview

Replace all outbound Resend usage with Cloudflare Email Service across the
Polaris codebase while preserving current product behavior and queue flow.

The migration covers every outbound mail path currently using Resend:

- auth verification emails
- auth password reset emails
- templated caregiver and support notifications
- report PDF delivery from the notification worker
- internal alert emails emitted by workers

The chosen approach is a direct transport replacement, not a mail-system
redesign. Existing call sites, templates, queue contracts, and retry behavior
remain in place unless the transport change requires a narrow compatibility
adjustment.

## Goals

- Remove the `resend` dependency from all runtime code paths.
- Move all outbound email delivery to Cloudflare Email Service.
- Preserve current sender defaults from `EMAIL_SENDER_NAME` and
  `EMAIL_SENDER_ADDRESS`.
- Preserve current app-side behavior for auth and notification emails.
- Preserve current queue-driven PDF report email delivery behavior.
- Preserve current worker alert delivery behavior, including safe no-op
  behavior when email is not configured.
- Keep the migration testable with focused TDD around each mail path.

## Non-Goals

- No redesign of email templates or user-facing copy.
- No centralization of all email generation into a new queue or service.
- No changes to reminder scheduling or notification business rules.
- No change to who receives alert emails.
- No new email analytics, tracking pixels, or delivery dashboards.

---

## Current State

Outbound email currently flows through four Resend-backed implementations:

1. `app/lib/services/email-sender.server.ts`
   Used for auth verification and password reset email delivery.

2. `app/lib/services/email-notifications.server.ts`
   Used for templated caregiver and support notification delivery.

3. `workers/notifications/index.ts`
   Used for report PDF delivery with an attachment fetched from R2.

4. `workers/shared/alerts.ts`
   Used by multiple workers to send operational alert emails.

Config currently assumes `RESEND_API_KEY` is the transport credential and the
repo still documents and types that secret accordingly.

---

## Recommended Approach

Use a shared Cloudflare email transport adapter and swap all Resend calls to
that adapter in place.

This approach is preferred because:

- it keeps behavior stable
- it avoids a broad queue or architecture refactor
- it minimizes changes to business logic
- it gives one transport surface for all current and future outbound mail

The migration should be implemented so the rest of the codebase depends on a
repo-local email transport API rather than vendor SDK shapes.

---

## Architecture

### Shared Transport Adapter

Add one shared adapter responsible for sending outbound mail through
Cloudflare Email Service.

Recommended responsibilities:

- accept normalized message input:
  - `to`
  - `subject`
  - `html`
  - `text`
  - optional attachments
- resolve sender display name and sender address from env
- validate required email binding presence
- delegate to the Cloudflare send-email binding
- return a normalized result shape for app-side callers

The transport adapter should isolate the concrete Cloudflare payload format so
call sites do not know whether the runtime uses a structured message builder
or a raw MIME-backed implementation.

### Binding Contract

Use one binding name consistently across workers:

- `EMAIL`

That binding should be added to every worker that can emit mail directly.

Because local generated Worker types may lag behind the currently documented
Cloudflare send-email API, define a small repo-local type for the binding
surface used by the adapter instead of depending on generated typings alone.

### Attachments

The adapter must support PDF attachments for report email delivery.

The notification worker will continue to:

- fetch the PDF object from R2
- derive the filename
- pass the attachment payload to the shared email adapter

No change is needed to the report email queue schema.

### Sender Behavior

Continue to use:

- `EMAIL_SENDER_NAME`
- `EMAIL_SENDER_ADDRESS`

Fallback defaults remain:

- sender name: `Polaris Health`
- sender address: `support@dpath.ai`

The adapter is authoritative for constructing the sender identity.

---

## Call-Site Design

### Auth Email Path

`app/lib/services/email-sender.server.ts` remains the app-facing API for:

- `sendEmail`
- `sendVerificationEmail`
- `sendPasswordResetEmail`

Its implementation changes from Resend to the shared Cloudflare transport, but
its external behavior and result shape remain stable for existing auth flows.

### Templated Notification Path

`app/lib/services/email-notifications.server.ts` continues to render template
content and call a low-level sender. The low-level sender becomes the shared
Cloudflare transport.

This preserves current database writes, template resolution, and localized
content generation.

### Report PDF Path

`workers/notifications/index.ts` keeps the existing queue consumer and retry
logic:

- dequeue `report_email`
- fetch PDF from R2
- build report subject and body
- send through shared Cloudflare transport

If PDF retrieval fails or transport delivery fails, the worker continues to
retry the queue message as it does today.

### Worker Alert Path

`workers/shared/alerts.ts` changes to use the shared Cloudflare transport.

Current semantics remain:

- if email is not configured, alert delivery becomes a debug/no-op path rather
  than crashing workers
- if sending fails, emit a warning and continue

This is important because alert email is operationally useful but should not
take down the workload that raised the alert.

---

## Configuration Design

### Wrangler Bindings

Add `send_email` bindings named `EMAIL` to every worker that can send email:

- `wrangler.jsonc`
- `wrangler.notifications.jsonc`
- `wrangler.payments.jsonc`
- `wrangler.payouts.jsonc`
- `wrangler.cohorts.jsonc`
- `wrangler.guideline.jsonc`
- `wrangler.second-opinion.jsonc`
- `wrangler.exports.jsonc`
- `wrangler.analytics-cost.jsonc`
- `wrangler.analytics-doc-ingestion.jsonc`
- `wrangler.analytics-queue.jsonc`
- `wrangler.analytics-smoke.jsonc`
- `wrangler.analytics-stream.jsonc`

Destination addresses should not be restricted in config because user-facing
mail is sent to dynamic recipients. If Cloudflare account policy requires a
sender allow-list, restrict only sender addresses to the configured
`EMAIL_SENDER_ADDRESS`.

### Environment Types And Manifests

Remove Resend-specific secret assumptions from:

- `types/env.d.ts`
- `workers/shared/bindings.ts`
- `config/env.manifest.json`

Specifically:

- remove `RESEND_API_KEY` from required app and worker env typing
- remove Resend-oriented comments from Wrangler files and docs

The migration should preserve existing non-secret sender vars.

### Dependency Cleanup

Remove the `resend` package from `package.json` and lockfile after runtime code
no longer imports it.

---

## Error Handling

### App Sender Behavior

For app-side send helpers:

- missing email binding or misconfiguration returns a failure result rather
  than throwing uncaught transport errors into auth flows
- transport send failures return a normalized error message

This preserves current ergonomics in auth and notification workflows.

### Notification Worker Behavior

For the report email queue consumer:

- missing email binding is treated as a worker misconfiguration and should
  throw
- send failures should throw
- thrown failures keep queue retry behavior intact

### Alert Dispatcher Behavior

For worker alerts:

- missing email binding should behave like current missing-key behavior:
  debug log and no-op dispatcher
- send failures should warn and continue

This preserves the current "alerts are best-effort" contract.

---

## Testing Strategy

Follow TDD for each migrated path.

### Transport Tests

Add focused tests for the shared adapter covering:

- sender resolution
- required binding handling
- normalized success result
- attachment pass-through

### App Email Tests

Add or update tests covering:

- auth verification email send path
- password reset email send path
- failure behavior when the email binding is absent

### Notification Worker Tests

Update the report email worker test to assert:

- PDF bytes are fetched from R2
- Cloudflare email send is called once
- the PDF attachment content is forwarded
- missing PDF still triggers queue retry

### Alert Dispatcher Tests

Add focused tests for:

- missing binding returns a no-op dispatcher
- configured binding triggers email send
- send failure logs warning without throwing through the caller

### Verification Commands

Before claiming completion, run at minimum:

- targeted Vitest coverage for changed email tests
- `pnpm typecheck`

Run broader checks if the migration changes shared types or Wrangler config in
ways that affect unrelated workers.

---

## Repo Changes

Expected file changes include:

- a new shared Cloudflare email transport module
- `app/lib/services/email-sender.server.ts`
- `app/lib/services/email-notifications.server.ts`
- `workers/notifications/index.ts`
- `workers/shared/alerts.ts`
- `workers/shared/bindings.ts`
- `types/env.d.ts`
- relevant `wrangler*.jsonc` files
- tests for app sender, alert dispatcher, and notification worker
- `package.json`
- `pnpm-lock.yaml`
- docs and README references to Resend

The implementation should prefer a single shared adapter rather than repeating
Cloudflare binding logic in each caller.

---

## Deployment Notes

### Platform Prerequisites

Before production rollout, Cloudflare Email Service must already be configured
for the sender domain and available to the target account.

The implementation assumes:

- the sender domain is verified in Cloudflare Email Service
- the configured sender address is allowed by the binding setup

### Rollout Shape

Because this is an in-place transport swap, rollout should occur as one
coherent deploy after all workers and the app have the `EMAIL` binding.

Do not deploy code that expects `EMAIL` before the binding exists in the
target environment.

### Type Generation

If Wrangler type generation does not reflect the send-email API used by the
adapter, keep the local shim type in place and do not block rollout on
generated type parity.

---

## Open Questions Resolved

- Scope includes all outbound email paths: yes
- Centralize email through a new queue: no
- Preserve current queue contracts for report emails: yes
- Preserve current sender env vars: yes
- Preserve alert best-effort semantics: yes
