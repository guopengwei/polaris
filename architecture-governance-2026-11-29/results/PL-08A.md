# PL-08A implementation result

Author: deps. Independent reviewer: root. Baseline: 06cb4f1420da3e9f8eb727ceb565b431a645a132. Product commit: 1c080593.

The original `pnpm test` entry now runs four projects from the single root configuration. Each inherits one isolated fork, the same globals, Markdown transform, alias resolution and Workers/email doubles. The manifest identifies confirmed Node domain/service suites and D1 fixtures. Eight D1 suites with browser-dependent imports or APIs stay in jsdom. All other suites, including new unclassified files, enter the UI/jsdom project. Selection followed actual imports, helper dependencies and runtime verification. File extensions do not choose the environment.

| Consumer | Resolution |
| --- | --- |
| Node domain/service | 85 confirmed files |
| D1, Node | 176 files |
| D1, jsdom | 8 files |
| UI and unclassified, jsdom | 270 files |
| Production notifications route and E2E | Kept their previous exclusions |
| Local fixture, admin, database and mocks | Existing implementation and entry points preserved |

Vitest before and after produced identical runnable case-name multisets for all 537 pre-existing files: 3,419 runnable cases. The new discovery and isolation files contribute four additional cases. See [actual discovered file, case and project inventory](PL-08A-discovery.json.gz). The two auth integration cases remain explicitly skipped, and one live Gemini case stays behind its existing opt-in. The focused eight-suite validation passed 33 cases and skipped the two auth cases. The live discovery test compares independent original-configuration discovery against the real projects, asserts no stale explicit paths or duplicate assignments, and checks the route exclusion. The isolation test exercises a fresh D1 context with the default admin under `seed:false`, temporary Worker binding and fake clock. A UI test checks clean globals, a real clock and the DOM. The final full suite passed all 3,423 runnable cases across 537 passing files, with three skips in two files. Duration was 820.31 seconds. Typecheck and commit hooks passed.

Same-machine five-file samples used bounded concurrency, metadata localization, D1 migrations, document upload UI and request-context validation. Each run exercised 29 cases and used `/usr/bin/time -l` with Node v24.19.0 and Vitest 4.1.12. Other local ticket checks shared the host.

| Measurement | First | Second | Third |
| --- | ---: | ---: | ---: |
| Original wall seconds | 7.78 | 6.11 | 6.30 |
| Projects wall seconds | 6.43 | 8.04 | 6.72 |
| Original max RSS bytes | 446,627,840 | 445,235,200 | 446,971,904 |
| Projects max RSS bytes | 307,609,600 | 299,646,976 | 303,202,304 |

The samples showed lower peak RSS for the partitioned configuration and overlapping wall times. This measures environment partitioning alone. No concurrency increase, migration-byte reuse, seed or password behavior change is part of this comparison. Revert the product commit to restore the single-environment runner, without changing runtime or database state.
