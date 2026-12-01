# FE-01D implementation result

Author: deps. Independent reviewer: root. Start: 8ba08586. Product commit: 878c61b55206947ef5332bc0c0c47867bdb7f47e.

## Command and observation contracts

Summary's authorized display loader still ensures the latest snapshot and admits work for an uncached clinical summary. The shared request service now admits all new attempts using the existing transactional outbox. The two-second command revalidation loop was removed. The new status GET reads the snapshot head and the scoped clinical variant and task, returning a token that includes patient, language, snapshot hash, prompt version, attempt, status and cached result. A dirty source head signals revalidation. A periodic check neither dispatches nor writes to the fixture database.

Support Second Opinion uses an authorized GET that derives the token from the same patient-language jobs, candid reports and selected guideline as its loader. Its ordinary patient poll resource retains its previous contract. Unlinked caregivers are denied. Candid-only updates change the support token while the returned polling response contains only the token. Both views pause observation in hidden and offline tabs, ignore late completions and revalidate on an observable change or permission failure.

## Recovery and compatibility

The Worker accepts the existing canonical clinical-summary envelope under either flag. A flag-off sweep is restricted to that canonical job type. Legacy owner-only rows use their original bounded sweep and request language. All four producer/worker flag combinations recovered a failed initial transport send without a browser, invoked the synthetic provider once across duplicate delivery, settled the canonical job, and reopened the persisted translated result. Historical terminal attempts stay immutable. No database, queue or payment migration was introduced.

## Verification

The FE-01C baseline matrix passed 45 tests. The migration's 13 targeted test suites passed 57 tests, including the AI worker stale-write interleavings, scheduled recovery, real route authorization, zero-write polling, snapshot changes, delayed client responses, and panel/route contracts. Lint, build, typecheck, repository hygiene, staged whitespace verification and commit hooks passed. Separate live staging and deployment were outside this local implementation.

## Rollout and rollback

Use the ordered instructions in docs/architecture/adrs/foreground-command-observation.md. Deploy compatible readers and schedulers everywhere before the new producer. Keep both runtime flags enabled through any mixed-old-binary rollout. Roll back the web producer first and drain pending/retry/dead-letter canonical work before downgrading readers. No production configuration was changed.

The first full suite passed 3,370 tests, skipped three and failed one existing reminder recovery fixture during the 08:00 UTC schedule boundary. A fixed-clock reproduction at 08:03 yielded two valid deliveries while that fixture expected only the old pending one. Separate test-only commit 7f6ee361fad3f4d9fbafcad6becf35158f8cea1f sets the pending delivery at 08:00 and recovery at 08:05, with the next genuine schedule in the future. All nine reminder tests and commit hooks then passed.
