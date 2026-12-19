# Local verification of patient insights, December 19, 2026

This covers the working tree on `codex/polaris-v2` based on `4c21f64f`,
using Node 24.19.0, pnpm 10.17.1 and synthetic cases. No remote database
or Worker changed. No live provider requests were made.

## Test scope

- `pnpm v2:check` passed 379 tests across 48 files. The tests exercise the
  production migration, direct loaders, access changes, erasure, quote
  positions, delayed provider replies and concurrent saves.
- `pnpm lint`, `pnpm d1:writes:check`, type generation and the deployment
  dry run passed. Existing nonblocking Biome diagnostics remain.
- The [local rehearsal](../operations/care-space-local.md#check-patient-insights-after-migration-0062)
  describes how to reproduce the browser checks and screenshot set.
- Provider tests used injected transports. The fixture requires manual
  acceptance after upload. Native automatic selection and photo acceptance
  were tested separately in the local suite. Production credentials,
  registry field compatibility, model behavior and network latency remain
  unverified. A source match alone cannot verify clinical interpretation.

## Repeated parsing

Each pass parsed 100 accepted excerpts containing 84 copies of
`PSA 5.40 ng/mL H (0-4)` followed by a newline. Each excerpt contained
1,932 characters. Three local Node runs over 8,400 results took 20, 16
and 13 ms after skipping calendar parsing for ordinary decimal values.
The same fixture previously took 383, 261 and 247 ms. This measures the
parser only. It excludes database access, rendering and network time.
No cache was added.

## Evidence limits

The optional extraction flow identifies complete source lines. The server
parses printed values from the line and keeps verbatim event wording.
Unrecognized formats can be missed. Directional trial comparison labels
require an explicit section heading and matching record and criterion
lines. Other comparisons must stay unclear. Clinical Trials and Record
Assistant remain unmonitored, sample-only tools.

## Local build evidence

Development, staging and production builds passed. Each build reported
the offline clinical review exclusion for the client, Web, Ops and
Workflows. These checksums describe local outputs only.

| Build | Output | Files | Gzip bytes | SHA-256 |
| --- | --- | ---: | ---: | --- |
| staging | client | 22 | 253,704 | `f6dc6579fa2508d79be74984236f8a8d84e54f3ce35d6695e46858348cc7e3e8` |
| staging | ops | 2 | 33,745 | `71c922c54b4d6c5a0e58990d6173e4fc0081512accf058dc2796ab161918eb56` |
| staging | server | 11 | 1,042,459 | `e6061d35b5358a62e98ac4960e358c3091cb412da52a8f5c808d0fcbf43de972` |
| staging | workflows | 4 | 941,907 | `53decaf4fc41bd1d6cfa12e9c9ce6de1b88ab7d16e56b46294959664f0ed7483` |
| production | client | 22 | 253,704 | `f6dc6579fa2508d79be74984236f8a8d84e54f3ce35d6695e46858348cc7e3e8` |
| production | ops | 2 | 33,745 | `2345530706993e87cd7595b553986d3d10763c8ca8e03f3d773ba8a742b13aba` |
| production | server | 11 | 1,042,459 | `cfc3ab68ed7a3825d0480b9695322692789564b49b698fa1a590eabb63f56f88` |
| production | workflows | 4 | 941,907 | `fc741bd1998ff3438cafb48606a599ede9b474a8663cc95ac658d664668b0472` |
| development | client | 22 | 253,704 | `f6dc6579fa2508d79be74984236f8a8d84e54f3ce35d6695e46858348cc7e3e8` |
| development | ops | 2 | 33,745 | `519b5a601a4ac34b97271f16ca7645aee254ed26c47b48efbea121196926b298` |
| development | server | 11 | 1,042,459 | `e2ec48eaba8a4f907a31bbdd04b229a7dde68f878fe8a63cfb47ccb6bc1e0c16` |
| development | workflows | 4 | 941,907 | `f1f4cc1666202d7907de255648395ceda596d3c81310c2b7912137d45b80e6d4` |

## Browser and restore checks

The clean rehearsal applied migrations through 0062. The full browser
smoke passed, including 101 accessibility screens. The four development
build checksums matched before and after the run. The offline restore
check verified 452 schema definitions, exercised concurrent writes and
erasure, and confirmed the offline trial review still worked. PDF.js
warned about its standard font path during sample PDF inspection. Text
readback and original-byte comparisons passed.

After restore, the separate patient walkthrough passed with two profiles
and a second patient tab. It exercised the Records and Care Plan links,
cross-tab withdrawal, a delayed response during an account switch,
same-day conflict removal, keyboard graph controls, urgent help, stale
thread deletion, filtered print and CSV formula protection. Accessibility
and overflow checks passed for all four tools at 390 and 1280 pixels in
English, Chinese and Arabic, at normal and doubled font size. Arabic used
dark mode and right-to-left layout. These checks do not replace a manual
screen reader review.

The local output directory `test-results/v2-insights/` contains
24 screenshots named by tool, language and width, plus `timeline.pdf`.
The [walkthrough](../../scripts/v2/insights-demo.mjs) regenerates these
ignored artifacts. The local fixture server was stopped after the run.
