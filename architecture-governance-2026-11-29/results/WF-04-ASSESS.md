# WF-04-ASSESS

Author commit `be748c3e`, integrated as `ea72a155` after independent review.

TrialAssessmentBatcher now owns eligibility prompts, reference and batch response validation, encrypted cache scope, request budget, timeout recovery and batch retry partitioning. Worker serial/parallel assessment paths use the owner directly. Shared prompt truncation and response normalization retain their original behavior. Removed the test-only candidate SDK/REST fallback and its unused schema and prompt. Real candidate evidence fixtures verify admitted and unknown references.

Baseline passed 133 tests across six suites. Final verification passed 145 tests across nine suites, TypeScript and commit hooks. Worker tests cover phase dispatch and recovery with the real decoder. No deployment or configuration changes.
