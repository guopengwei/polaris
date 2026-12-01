# PL-08B implementation result

Author: deps. Independent reviewer: root. Baseline: 048f6a43. Product commit: c612ad83e29dd81bc1037753bf37d171d2b4b8e3.

The test helper now caches one unseeded database image per process using a digest of the ordered migration names, unmodified SQL, runner implementation, sql.js package version and actual SQLite WebAssembly binary. The PL-11 runner still owns ordering and execution. Concurrent callers share the in-flight image build. A rejected export is evicted and can be retried. Each caller gets a copy of the bytes, an independent connection and FK enforcement. Every context still runs optional seed data and creates its own default administrator credential. Closing a context releases only that connection. The real D1 and structural gates still replay every historical migration cold.

The focused suite passed 16 cases with two existing skips. New regression tests exercised actual fresh credentials, seeded/unseeded behavior, independent D1/queues/R2/KV/metrics, parameter limits and forbidden batches, structural equality with a cold replay, key changes, failed export and retry. Typecheck passed. The first full run had local timeout failures across unrelated forks and bundles during a host clock gap. The unchanged full command, under a temporary sleep inhibitor, passed all 3,439 runnable cases, with three existing skips across two files (546 discovered files), in 724.67s.

Three same-machine samples each created four contexts with seed true/false/true/false. The timing probe instrumented the existing initialization around migration, per-context seed/administrator and total time. Each row starts with a new Node process.

| Mode | Run | Migration per context, ms | Seed/admin per context, ms | Total per context, ms | Process wall seconds | Process max RSS bytes |
| --- | ---: | --- | --- | --- | ---: | ---: |
| before | 1 | 392/332/334/332 | 53/45/47/44 | 448/377/381/376 | 2.04 | 387940352 |
| before | 2 | 423/344/337/371 | 53/47/49/53 | 479/391/387/424 | 2.01 | 377372672 |
| before | 3 | 477/412/380/367 | 63/54/52/47 | 543/466/433/414 | 2.26 | 378454016 |
| after | 1 | 1082/98/40/35 | 112/98/95/84 | 1245/196/134/119 | 2.45 | 375275520 |
| after | 2 | 791/16/34/11 | 74/59/68/57 | 874/76/103/68 | 1.92 | 368541696 |
| after | 3 | 492/14/12/12 | 72/56/62/60 | 567/70/74/72 | 1.28 | 374112256 |

Warm contexts reuse the image and still pay the measured per-context seed/credential cost. The first context always builds a fresh image. The process-local cache is bounded to the current digest. Revert the commit to restore always-cold setup. This change has no effects on application data, migrations or deployments.
