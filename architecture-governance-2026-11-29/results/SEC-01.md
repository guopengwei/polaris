# SEC-01 partial implementation

Author: deps. Baseline: `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`. Compatible patch: `ef231db8d4be89a0f54ee51692c8601e6966cf97`. Initial status: **blocked-decision**. The integrator independently reviewed the compatible patch and local rehearsal.

## Changes and consumer closure

`package.json` and `pnpm-lock.yaml` advance the Vite and Vitest patch floors. Better Auth's Vitest peer resolves to the same toolchain. The scope amendment for `pnpm-workspace.yaml` replaces the two obsolete Undici override floors. The AI SDK, OpenAI peer, jsdom and local Miniflare now resolve patched copies. The previous Vite, Vitest/mocker and Undici versions are gone from the lockfile. Application code, published interfaces and persisted data require no edits for this partial patch.

`tests/auth-advisory-regression.test.ts` covers disabled plugin configuration and actual session invalidation with a previously valid cookie. `docs/operations/dependency-security-triage.md` covers every baseline GHSA, maintainer source, exposure condition, lockfile path and disposition. Source scans, actual server output and focused tests distinguish development tooling from the Worker and active auth configuration.

## Verification

Node 24.19.0, pnpm 10.17.1, independent local worktree. Logs and reports are in [the evidence directory](sec-01-evidence/).

| Command | Baseline | Compatible patch |
| --- | --- | --- |
| `corepack pnpm install --frozen-lockfile` | 0 | 0 |
| `corepack pnpm audit --prod --audit-level high --json` | 1, 29 matches, raw output identical to [frozen evidence](../evidence/dependency-audit.json) | 1, six matches, including one critical and one high |
| Ticket's focused Vitest command | 0, 23 passed, two existing skips, before adding the regression | 0, 24 passed, two existing skips |
| `corepack pnpm typecheck` | Prior baseline in package | 0 |
| `corepack pnpm build` | 0 | 0 |
| `corepack pnpm perf:route-budgets` | 1 | 1, identical measured output across all six route groups |
| `corepack pnpm exec biome check tests/auth-advisory-regression.test.ts` | New file | 0 |

## Decision and rollback

The intermediate Better Auth 1.7.7 candidate returned zero from the audit (two moderate matches), but failed seven focused tests, including ordinary authentication. Drizzle and migration 0053 require account.issuer. The candidate uses a different account identity and refuses the schema. The original 1.7.1 pin was restored. A deployed account inventory and coordinated cutover are prerequisites for activating the new version. The two moderate glob/minimatch advisories require newer parent-supported majors and remain visible. A code revert of the compatible patch restores the prior dependencies, including their security issues. No deployment or migration ran.

The owner approved local migration design and testing. Integrated rehearsal 174385a1 exercised both the pinned version and the patched 1.7.7 candidate. The release still requires a deployed account inventory and coordinated rollout. See docs/operations/auth-account-identity-migration.md.

## Closure

The owner approved live migration. The integrated auth upgrade reached `main` at `2bcd10f0`. The registry reported zero production dependency findings. The real staging database retained its seven accounts and both unique indexes, and synthetic patient, caregiver and admin sign-in and revocation passed. The release receipt records the independent hosted checks and environment outcomes. [Release verification](../../docs/validation/architecture-governance-release-2026-11-30.md)
