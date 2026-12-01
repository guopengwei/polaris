# WF-01-B bounded snapshot publication

Author: integrator. Reviewer: logging. Base adde03ad22faba31f97ea90f2dc22223adf486f9. Implementation cd4e78e25fcbe51cb759743c375dbd42523cd8b4, integrated 027f9a77.

The shared publisher retries after a failed compare-and-swap, including when publishing an empty head. It reloads the revision and rebuilds from current evidence each time. Three failed publications raise SnapshotPublicationConflict. Both public entry points use this loop. The existing reader propagates the conflict and the reconciler continues its ordered sweep with each patient's dirty bit preserved. The former unbounded retry was removed.

Baseline four suites passed 19 tests. Final five suites passed 20. The new test uses a real synthetic database trigger that changes the source and invalidates publication, verifies three revision increments and the preserved dirty state, proves another patient still publishes and proves a later sweep publishes the corrected summary. An initial test used an untyped SQLite convenience API; using the project's Drizzle test database resolved TypeScript. Commit checks passed. The two integrated publication suites passed three tests. Independent review approved both empty and nonempty CAS behavior and sweep isolation.

Revert the code commit to restore unbounded retries. No schema, source eligibility or locale contract changed.
