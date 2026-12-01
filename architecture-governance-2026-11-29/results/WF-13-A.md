# WF-13-A historical source characterization

Author: integrator. Reviewer: metadata. Base bbd145ef36b903eeb7fe4f32f311fdd651816bc0. Implementation b42a4d32098963bbbb9c6e8264e1e234ff16a81e. Integrated at 6e3a481c.

The synthetic D1 fixture executes recordAnalysisLineage against four stored snapshots and introduces a corrected insight between generation and lineage recording. Missing metadata, missing manifest and an explicit empty manifest all record the later correction. The complete manifest pins the earlier insight. Production prevalence is unknown. The compatibility document inventories four writer families, explicit MTB input, document impact readers and the absence of a direct administrative backfill writer. It includes the aggregate inventory query and decision options.

All three baseline suites passed (33 tests). The characterization passed before and after integration. Independent review caught an inconsistent synthetic upload timestamp and verified its correction and all six SQL inventory buckets. Typecheck passed in the commit hook. This ticket adds a test and compatibility evidence. It leaves production behavior and historical records intact. Revert the implementation to remove the test and documentation.
