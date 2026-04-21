# Billing, Payouts, And Exports Runbook

Use this runbook for credits, checkout flows, job payments, campaign payouts,
and data export operations.

## Main Billing Surface

Polaris uses credits as the primary user-facing billing unit.

Relevant code:

- `app/lib/services/credits.server.ts`
- `app/lib/services/payment-gate.server.ts`
- `app/lib/services/stripe.server.ts`
- `app/routes/api/stripe.checkout.ts`
- `app/routes/api/stripe.webhook.ts`
- `workers/payments/index.ts`

## Standard Billing Checks

When a user reports billing trouble:

1. confirm the user's credit balance
2. inspect recent credit transactions
3. inspect checkout session status
4. inspect job payment state for the affected AI/report job
5. verify webhook delivery if Stripe is involved

## Checkout / Credit Purchase Flow

Expected shape:

1. user initiates Stripe checkout
2. checkout session is created and stored
3. webhook confirms completion
4. purchase is fulfilled into credit balance

If credits are missing after payment:

1. inspect the Stripe checkout session row
2. inspect webhook handling outcome
3. confirm fulfillment did not fail after payment success
4. repair credit state carefully to avoid double-granting

## Job-Level Payment Flow

Premium AI/report features may reserve and later confirm or refund value.

Before replaying a failed job:

- inspect `job_payment_records`
- confirm whether credits were only reserved or fully confirmed
- determine whether a refund already ran

## Admin Adjustments

Use admin-facing flows or service functions for balance adjustments rather than
direct SQL when possible.

Relevant service:

- `app/lib/services/credits.server.ts`

## Payout Batch Operations

Relevant code:

- `app/lib/services/payment-batches.server.ts`
- `workers/payouts/index.ts`
- `workers/payments/index.ts`
- `app/lib/services/admin-rnd-contribution.server.ts`
- admin dashboard and admin R&D contribution API routes

Typical operator tasks:

- queue payout for a campaign
- confirm payment batch creation
- inspect batch items and statuses
- verify downstream payment worker execution

## Data Marketplace And Consent

Relevant code:

- `app/lib/services/data-marketplace.server.ts`
- consent receipt routes
- campaign and consent tables

Operational rules:

- do not export or pay out without confirmed consent state
- verify consent receipts and consent event history for disputes

## Export Operations

Relevant code:

- `app/lib/services/patient-data-export.server.ts`
- `workers/exports/index.ts`
- `app/lib/services/admin-rnd-contribution.server.ts`

Common flow:

1. admin requests an export
2. export job row is created
3. export worker builds the artifact
4. result is stored and exposed for downstream use

If an export fails:

1. inspect the export job/result rows
2. confirm required document/context data exists
3. inspect the export worker logs
4. retry only after understanding whether partial output was already created

## Verification Checklist

After any billing/payout/export intervention:

1. verify user-visible balances or statuses
2. verify no duplicate charge, credit, payout, or export was produced
3. confirm audit history or consent history remains accurate
4. note whether a follow-up reconciliation task is required
