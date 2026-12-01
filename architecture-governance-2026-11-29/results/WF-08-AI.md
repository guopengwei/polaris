# WF-08-AI implementation result

Author: deps. Independent reviewer: root. Start: c42ec200. Product commit: c03d84b39800dc9e3e6fd83e995310915738589c.

The AI queue handler now calls the shared canonical delivery lifecycle. Shared code performs the claim, checks dispatch generation, renews the lease, distinguishes early and stale deliveries, reschedules or terminalizes, and acknowledges only after the transition and family projection. The family callback hydrates the stored AI job, runs the existing task processor, and classifies AI transport failures, response retryability and HTTP 5xx responses. A retry retains the atomic SQL EXISTS guard on queued status, attempt and terminal intent before clearing owner trace, timestamps and error. Terminalization failures propagate so that a Worker retry or scheduled sweep can finish the durable intent.

The legacy AI envelope is still accepted by its dedicated decoder. Existing schedules, legacy sweep exclusions, task type execution, multilingual output and publication fences remain. The FE-01D exception still accepts previously admitted canonical clinical summaries under a disabled AI runtime flag. No wire, schema, billing or clinical-content changes were made. The AI module's size ceiling decreased from 1,142 lines to 1,026.

Baseline: six files, 33 tests passed. Final: eleven files, 55 tests passed, including the FE-01C/D support contracts. New cases exercise transport retry, early redelivery, synchronized owner state, newer owner takeover during retry projection, permanent failure, duplicate success and recovery after a failed terminal write. The AI worker stale-publication suite exercises losing attempts before output writes. Biome, typecheck, whitespace and commit hooks passed. Rollback is a revert of the ticket commit.
