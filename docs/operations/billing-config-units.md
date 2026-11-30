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
