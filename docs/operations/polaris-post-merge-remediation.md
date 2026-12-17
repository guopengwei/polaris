# Polaris post-merge remediation

This patch responds to the review against 10c34f644fe23806d9d19603bca451875bf469bd. A passing source check or a successful Worker deploy does not establish clinical qualification.

## Before rollout

- Keep Deep Search disabled unless the separate external-research approval and staging qualification are current. Assistant inference does not enable a search tool on patient context.
- Run the first-pass synthetic staging suite on the exact intended graph. Include corrected and undated evidence, renal versus oncology markers, conditional trial criteria, stale message and worker generations, delayed payment acknowledgements, and administrator review dismissal.
- Apply pending staging migrations through the release workflow with writers running. Use the signed, held-writer cutover for production migrations. Production-direct is a code-only route and refuses pending SQL. After any later rollout, extend the immutable watermark to the new applied revision in a separate reviewed change.
- Reconcile unresolved payment and artifact cases by operation, not by replaying every historical item. Historical trial owner-only rows and already discarded source flags are not silently reconstructed or deleted. A formerly incorrect result may need re-extraction and clinician review.
- Preserve the version inventory and verify the staged graph receipt before forward clinical activation. Do not infer a deployment or activation from a PR check.

All new test fixtures are synthetic. No test here requires production credentials, patient data, live search, a payment provider or executing a production migration.
