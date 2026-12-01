# PL-02B implementation

Author: deps. Independent review: integration agent, approved. Start `2b399b839a9b5994f094092fb9a1f2656473be07`. Implementation `7e22cfd60fd67ae8704224506e6aa0dd9b829d7a`.

## Decision and closure

The owner-approved decision and four immutable deployment versions are recorded in ADR-005. Both active versions and their rollback versions use 100 US cents per credit and 200 free credits. The implementation commit includes the unit matrix and coordinated rollback procedure in `docs/operations/billing-config-units.md`.

| Consumer | Behavior |
| --- | --- |
| Server validation and public configuration | `env.server.ts` incorporates the canonical billing fields. Public output keeps its explicit allowlist. |
| Wallet and reservation | `credits.server.ts` reads the standard Worker bindings and calls the pure billing parser. It observes zero and the same literal allowance shown to the user. |
| Checkout | Its existing validated environment import now supplies literal cents per credit; the database stores quantity times the same unit price supplied to Stripe. Verified with a fake Stripe client. |

Removed the threshold-based price and trial conversions, their warnings, the wallet's duplicate 200 default and its process/browser/test-global lookup chain. Billing field constraints and defaults come from the generated configuration. The former ledger fallback for missing/blank/malformed/negative allowances now applies consistently. Supplying an invalid price still fails. Existing ledger and refund rows and payment mutation code were untouched.

## Verification

Baseline: six suites and 34 tests, exit 0. Final: ten suites and 80 tests, exit 0, covering env validation and public output, Stripe, wallet atomicity, Run All orchestration/payment, upload atomicity and migration contracts. Synthetic 0, 1, 9, 10, 20 and 200 remain literal allowances. A real local wallet and fake Stripe client verified a 901-cent unit price, ten free credits, a three-credit bill of 2,703 cents and its local checkout record. Typecheck and build passed. No real payment, account, deployment or configuration mutation was performed.

Rollback restores the code and its paired canonical bindings following the recorded procedure. Historical payments retain their stored amount; nothing is recalculated retroactively.

Full suite: 505 files and 3,313 tests passed, with two files and three tests skipped.
