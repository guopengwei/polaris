# WF-04-PUB

The trial Worker and phase runner send provisional and final records to the publication owner. Ranking and persistence retain their result-set identity, source order and write-ownership checks. The former engine methods were removed. The integration fixture interrupts final publication and verifies the provisional rows remain available until a writer owns the final operation. Later WF-04-DISC removed the remaining trial engine after the assessment and discovery callers migrated.

80 phase cases and 30 integrated publication cases passed.

Reviewed by metadata. Integrated at `75e357035af32f32405fdebffe4320c10131106b`.

```text
refactor: publish provisional and final trial matches through one phase

 tests/trial-match-phase-modules.test.ts        |   5 +-
 tests/trial-matcher.engine.test.ts             |  33 +--
 tests/trial-matcher.worker.test.ts             |  14 --
 tests/trial-publication-phase-contract.test.ts |  84 +++++++
 workers/trial-matcher/engine.ts                | 317 ++-----------------------
 workers/trial-matcher/index.ts                 |  12 +-
 workers/trial-matcher/ranking-publication.ts   | 254 +++++++++++++++++++-
 workers/trial-matcher/runner.ts                |   4 +-
 8 files changed, 365 insertions(+), 358 deletions(-)

```
