# Billing configuration units

`CREDIT_PRICE_CENTS` is the price of **one credit** in US cents.
`FREE_TRIAL_CREDITS` is a **number of credits**. An explicit zero disables
the free allowance. The November 29, 2026 decision approves 100 cents per
credit and 200 free credits for staging and production.

The read-only November 29 Wrangler version inventory included the active
version and its immediate rollback candidate in each environment. Both
bindings were plain-text configuration.

| Environment | Deployed (UTC) | Worker version | Cents per credit | Free credits |
| --- | --- | --- | ---: | ---: |
| Production | 2026-11-19 14:25 | 6da2e7c2-802e-4564-9817-aadce958434d | 100 | 200 |
| Production rollback | 2026-11-14 03:07 | bc52770f-ab2e-46f4-9959-90091c489d70 | 100 | 200 |
| Staging | 2026-10-19 05:46 | fedeb682-65cb-459f-980c-d2a526bf99d0 | 100 | 200 |
| Staging rollback | 2026-10-16 07:17 | dfe234ff-9176-4697-9346-1fede1914d4c | 100 | 200 |

All four versions already used the approved units. Their effective price and
allowance stay the same under the new reader. The public display, wallet
allowance and checkout now use the manifest-derived billing fields.

## Interpreting old configurations

For another deployment, establish the historical units before carrying over
its values. If a documented value of 900 meant cents **per nine-credit
analysis**, explicitly set 100 cents per credit. If a documented value of 10
meant **nine-credit analyses**, explicitly set 90 credits. A price already
denominated in cents per credit, including 900, stays 900. Allowances already
denominated in credits, including 1, 9, 10 and 20, stay literal. No runtime
threshold selects a conversion.

The manifest defines the local defaults. Prices must be positive integers.
Credit allowances are nonnegative integers. The existing ledger fallback for
an absent, blank, malformed or negative allowance now applies consistently
to all consumers. The environment checker reports supplied invalid values.

## Release and rollback

Before release, read the two bindings on the currently active version and the
intended rollback version. Confirm their units against the inventory. Release
to staging first and verify public unit price, a synthetic checkout total and
the displayed allowance under the release procedure. Promote the same binding
values with the application. To revert, restore the recorded Worker version
and its paired bindings together. Previously recorded checkout amounts,
ledger entries and refunds are read from their existing records.

## Admission and reconciliation (0107 and 0109)

Apply the export publication and billing migrations before enabling the
corresponding writers. Drain old writers first. Verify the new triggers in
staging, including a deliberately rejected audit and a lost queue response.
A rollback must stop new admissions and drain or reconcile pending jobs before
reverting workers. Do not undo the triggers or replay a provider submission.

- A wallet reservation is identified by payment ID, user, service, job,
  transaction and exact amount. Unknown writes stay recoverable. Check the
  scheduled payment reconciler for unresolved claims. A queued report or a
  committed recovery receipt is admitted even if the queue did not reply.
  Retry delivery from the stored job. Never delete committed page keys or
  issue a second debit to fix a delivery problem.
- For an interrupted administrative adjustment, retry in the same browser
  tab with the original fields. Only the operation identifier persists in
  session storage. After a lost tab, inspect the ledger and its matching
  support audit before initiating another adjustment.
- Payout admission requires the export-bound consent revision, receipt hash,
  reward type, amount and currency; only gift_card and tango_amazon_gift_card
  are mapped. Missing terms, conflicting members and incomplete audits need
  manual reconciliation. Do not substitute current campaign terms. Before
  rollout, confirm the processor accepts the ordered paymentId, rewardType,
  amountCents and currency contract and deduplicates by payment-batch ID.
- Configure the signed Stripe endpoint for checkout completion, expiry,
  charge.refunded, refund events and charge dispute lifecycle events. Route
  pending integration_dead_letters in queue stripe-wallet-review to the
  billing owner. Confirm delivery and alerts with synthetic events first.
  Unverified checkout evidence and open reviews for a known payment intent
  block new fulfillment. Missing customer or payment identifiers require
  manual matching. A 2xx for a review means stored, not resolved.
- Group reviews by payment intent and original charge. Check the current
  provider outcome, original session and purchase, refunds, disputes,
  reservations, usage and earlier corrections. A charge's refunded total is
  cumulative; do not add it to individual refunds. Resolve duplicates once.
  There is no automated debit, forced negative balance, restriction on
  previously credited funds or processor refund here. For unused credits,
  obtain approval for any exact unused adjustment before recording it against
  the review. Escalate consumed, reserved, partially refunded, disputed or
  ambiguous amounts for a separate decision. Record the reviewer, decision,
  linked adjustment ID if applicable and acknowledgement time. Mark related
  reviews resolved only after verifying the ledger and provider outcome.

## Direct paid analyses and unsettled checkout closure (0114)

Apply 0114 before activating the direct payment writers. It adds an unsettled
request index, fences late owner insertion against wallet compensation, and
blocks account closure while an order is pending. It does not backfill or
reinterpret historical direct holds. Rollback requires stopping new direct
admission and reconciling unsettled operations before restoring older writers;
leave the migration in place.

- Direct Guideline and Second Opinion retries reuse the unfinished receipt for
  the same wallet, patient, snapshot and request scope. A worker exception is
  not a refund. The scheduler settles aged holds without an owner, and repairs
  a matching durable owner missing its canonical receipt when the corresponding
  runtime is enabled. A later operation after settlement may legitimately use
  a new receipt; do not blindly resubmit a completed paid request.
- A checkout can remain pending after someone leaves Stripe. Use a verified
  completion or expiry, or route an unresolved order to the billing operator
  before closure. Do not infer expiry from the displayed timer or set the
  order to expired to bypass review. A verified paid event without a local
  order is stored once in Stripe wallet review, without creating a wallet.
- Payout setup problems leave the original member list and submission key
  intact, use no provider attempt, and alert on the first local block per batch.
  Fix the configured endpoint or key and let existing recovery dispatch the
  batch. Use manual reconciliation for any unknown provider outcome.
- A queued document with three confirmed missing-source observations is
  marked failed with `document_source_missing_reupload_required`. Its unused
  reservation is settled once. A storage lookup error is tracked independently,
  and does not count as missing evidence.
