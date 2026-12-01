# WF-10-SO

47 cases passed in six suites, including eager SDK abort, late result, success, reject, expiry and unmodified Trial duration. All queued Second Opinion calls share the original queued-at plus ten-minute latency ceiling. The synchronous path uses the same finite maximum.

Authored by integrator and reviewed by metadata. Integrated at `94ac7cf73a241f8fb3bd1f1d514869a0958bb1fd`.

Follow-up `6743d35b` also binds the initial provider call and any strict-language retry to the actual canonical claim expiry. A local queue fixture issued a two-second D1 claim with ten minutes of job-age budget remaining, observed a two-second SDK timeout and abort, and verified the execution requeued without publishing a result. All eight ticket suites passed 61 tests. TypeScript, Biome and repository hygiene passed.
