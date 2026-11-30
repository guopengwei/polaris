# Foreground refresh for support Summary and Second Opinion

## Decision

Keep the Summary command loader and the Support Second Opinion loader revalidation. A browser can close after the first failed Summary send. The configured v2 scheduler can recover that dispatch, but the legacy path records a terminal failure. The existing Second Opinion polling resource also misses changes to candid content. FE-01D requires a separate decision on legacy recovery and an authorized observation contract before removing either loader's existing responsibilities.

## Summary generation and recovery

The authorized Summary loader checks workspace document access, reads the patient aggregate, ensures the current snapshot and logs the view. A usable snapshot with no clinical summary for its hash, prompt version and request language triggers the request service when AI_QUEUE is bound. The owner identity includes patient, snapshot hash, prompt version and language. A new input identity can request its own generation. The scheduler operates on previously admitted work. It does not discover new snapshots or languages.

| Question | Answer | Executable evidence in tests/support-summary-refresh-contract.test.ts |
| --- | --- | --- |
| Does the first visit admit and send work, and do further visits reuse queued and processing owners? | Yes | “creates one owner per snapshot and language” checks queue count, persisted owners and fresh requests after language and patient input change. |
| Can a matching cached variant survive a revisit with the same snapshot metadata? | Yes | “reads cached metadata” checks the text, persisted metadata and snapshot identity, with no second queue send. |
| Can incidental polling reopen a completed canonical attempt or continually replace a failed owner? | No | “repairs an active owner” checks owner repair, stable ID and terminal outcome. The explicit regeneration and failed-attempt cases are also covered in tests/clinical-summary-request.test.ts. |
| Can the command loader recover a v2 initial send failure? | Yes | “recovers a v2 pending dispatch ... via loader” checks the same canonical ID, two dispatch attempts and the enqueue timestamp. |
| Can an aligned v2 scheduler recover that failure after the browser closes? | Yes | The “via schedule” variant runs the actual AI scheduled handler with a future tick and no intervening loader. The queue accepts the same canonical ID and the database records dispatch. |
| Can a v1 first-send failure recover automatically? | No | “leaves a v1 first-send failure terminal” runs both scheduler flag settings beyond the stale threshold. The loader throws on initial failure, the owner stays failed, there is no canonical outbox row and revisiting returns the same failed owner. |
| Will a v1 scheduler acknowledge a pending v2 canonical send during a mixed release? | No | “a legacy scheduler resends a stale v2 owner” observes a legacy task envelope and a canonical row still pending. |
| Can a production queue be assumed to complete inference after accepting a send, or a legacy envelope to complete a mixed-release canonical attempt? | Unknown | Local transport acceptance is the end of the fixture. Keep these assumptions out of the FE-01D recovery contract unless verified for each supported rollout mode. |

The checked-in web and AI production and staging configurations enable LLM_JOB_RUNTIME_V2_AI and the AI schedule runs every minute. The fixtures control each side independently. They use migrated synthetic D1-compatible storage and a queue that can fail its first send. No release configuration was modified and the fixtures establish no deployed delivery SLA.

## Second Opinion observation and access

Both GET routes evaluate clinical-report.read. The Support route reads patient-language jobs and reports, retains candid results, records a workspace view and returns canManage. The poll resource defaults to the caller if patientId is omitted. For an explicit other patient it resolves that patient's language. Its response contains a signature and a pending flag. The signature includes job ID, status, stage, attempt, start, completion and error.

| Question | Answer | Executable evidence in tests/support-second-opinion-poll-coverage.test.ts |
| --- | --- | --- |
| Does an accepted view-only caregiver observe both ordinary and candid legacy job IDs in both resources? | Yes | “observes both legacy job IDs” uses the same patient and language, excludes the other patient and language, and verifies both reader flag values. A change of job status updates the signature. |
| Does a change to candid result text change the signature? | No | The same fixture updates the stored result while holding status fields fixed. Support returns its new content and polling returns the identical response. |
| Do both routes reject an unlinked caregiver? | Yes | “denies unlinked caregivers” checks the Support 404 and poll 403. Replacing one route's policy or disclosure behavior with the other's would change that response. |
| Are their job sets always equal with a canonical-only job present? | No | “adds canonical-only work” enables the reader flag and observes the additional canonical ID only in the poll signature. |
| Can the existing poll resource replace Support revalidation while preserving all changes observable in the loader? | No | The candid-content fixture is a counterexample. The poll response carries no content revision for that update. |

## FE-01D decision gate

An implementation must identify the command that admits first or changed snapshot/language work, retain explicit regeneration after terminal failure and preserve cached variant selection. Any periodic Summary observation must bind to the authorized patient, request language, snapshot hash, prompt version and attempt ID. Decide which actor handles first-send failure in remaining v1 and mixed-release modes and when those modes may be retired. For Second Opinion, a replacement must preserve existing caregiver capability checks, patient-language and candid visibility, and detect report changes even when job status fields stay fixed. Keep FE-01D in needs-info until these decisions and evidence are recorded.
