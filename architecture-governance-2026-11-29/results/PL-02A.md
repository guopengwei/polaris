# PL-02A — Explicit zero free trial allowance

Author: integration agent. Independent reviewer: logging agent. Base 7e092c51a33f51e2673e4ca8d5f7d23b45a57e14. Implementation and verified integration 4273cf1ee419877c822eb9dbdbac3a74ea17f7c0.

The wallet service now accepts a configured zero. The existing readers for global configuration, process environment and Worker bindings retain their order. Empty strings, whitespace, invalid numbers and negative limits still produce the previous fallback. getCreditBalance and persistCreditReservation both use getFreeTrialCreditsLimit. No consumer needed a new interface. The positive-only predicate was deleted. The PL-02B historical unit conversion and Stripe configuration remain in place.

Baseline Vitest on the atomicity, payments, Stripe and trigger suites passed 19 tests. Running the new service and ledger regressions before the fix failed three cases (zero reported as 200). After the fix, all five suites passed 31 tests, including the real zero-balance rejection, paid reservation and preservation of historical usage. Typecheck exited 0. The integration branch repeated all 31 tests successfully. Independent review checked input precedence, fixture isolation and payment behavior and found no blocking issues.

Revert the implementation commit to restore the old fallback. No migration or data rewrite is involved.
