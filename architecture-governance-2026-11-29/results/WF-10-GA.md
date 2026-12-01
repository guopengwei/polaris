# WF-10-GA

Author logging. Independent reviewer integrator. Baseline `6121585c`, author commit `821d8758`. Typecheck, Biome and repository hygiene passed the commit hooks.

## Implementation and callers

The guideline queue passes the earlier of the canonical lease expiry and the guideline job age limit into recommendation and analysis. Legacy queue deliveries use the same job age limit. Recommendation requests, analysis requests and structured-output repairs all call the shared Gemini deadline helper with that deadline. The recommendation call retains grounded search and its schema. Analysis retains its existing single repair for invalid output. A provider timeout follows the existing failure and retry rules.

## Verification

The baseline four suites passed 29 tests. Final verification passed 60 tests in seven suites, including the real queue entry, local D1 state, provider deadlines, recommendation and analysis contracts, retry timing and payment. The queue regression delivered a canonical job with one second left in its job-age budget, observed a one-second SDK timeout and abort, then verified that both the owner and canonical row recorded failure without a report. The analysis repair fixture spent 30 ms of its 50 ms original budget and observed a 20 ms SDK timeout. The expired-budget fixture made zero SDK calls. The independent reviewer approved the implementation and requested the real queue verification, which passed.

## Rollback

Revert the guideline commit as a unit. No schema, wire contract or configuration migration.
