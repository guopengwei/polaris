# FE-04A implementation result

Author: metadata  
Independent reviewer: integrator (/root), approved after partial-root review  
Start: 7e092c51a33f51e2673e4ca8d5f7d23b45a57e14  
Implementation: 76cc89fc67ec018054c7d41219b1252d8c23ce1c  
Integration SHA: recorded separately by the integrator in execution-state.json

## Changes and callers

The 67 production route modules in the issue caller inventory still use the single root metadata lookup. It returns a deeply partial dictionary or null. The old empty-object assertion and the tests that treated it as a complete dictionary were removed. Route titles use the application name when localized text is unavailable. The lightweight emergency brand string has a test against AppInfo.name. The shared pageTitle helper also preserves the two existing suffix formats without importing provider icons or a locale registry.

| Caller group | Behavior and evidence |
| --- | --- |
| Public pages and landing | Validate optional copy before string substitution. The features/contact tests exercise English, Chinese and Arabic titles, descriptions, social tags, canonical links and ordering. Landing metadata is covered in the existing landing-page suite. |
| Admin, auth, dashboard, settings and managed-upload routes | Each handles the nullable lookup. Routes with child loader titles retain their existing priority. The managed biomarkers test exercises loader precedence both with and without a root dictionary. |
| Patient workspace navigation | The shared tab label reader safely handles partial dictionaries. Breadcrumbs already suppress unavailable labels. Scope amendment registered before editing the shared helper. |
| Root error shell | Real React Router Meta, data-router hydration errors, route error lookup and recovery links participate in the fixture. Its HTML includes the emergency title, original 503, main landmark and recovery action. |

Caller check: both baseline and final scans of app/routes returned 67 files. The precise path manifest is available via `git diff --name-only 7e092c51 76cc89fc -- app/routes`. No old or parallel dictionary entry point remains. The full change contains 67 routes, 2 shared modules, and 3 test files.

## Verification

| Check | Exit | Observed result |
| --- | --- | --- |
| pnpm install --frozen-lockfile | 0 | Installed isolated dependencies. |
| pnpm exec vitest run tests/i18n-meta.test.ts tests/root-error-fallback.test.tsx tests/error-boundary.test.tsx (baseline) | 0 | 7 tests passed. |
| New contact/features reproduction against baseline | 1 | All four missing/invalid cases threw TypeError. Six normal locale cases passed. |
| pnpm exec vitest run tests/i18n-meta.test.ts tests/root-error-fallback.test.tsx tests/error-boundary.test.tsx tests/route-meta-fallback.test.ts tests/landing-page-features.test.tsx | 0 | 42 tests passed in five files. Includes malformed nested objects and non-string titles. |
| pnpm lint | 0 | Biome, localization, D1 writes, module-size and TypeScript checks passed. |
| pnpm build | 0 | Client and SSR builds passed. |
| pnpm perf:route-budgets | 1 | Same five baseline violations. Public JS 202729 bytes, patient 227384, caregiver 230768, admin 232764, assistant 227.7 KiB. The original baseline measured 202596, 227275, 230654, 232661 bytes and 227.6 KiB respectively. JS file counts matched the baseline except report decreased from 68 to 67. CSS 31.8 KiB for all six. FE-11A tracks the limits. |
| Commit hooks | 0 | Hygiene, Biome, typecheck and commit lint passed. |

One intermediate implementation imported auth provider configuration for the brand fallback; the resulting extra route chunk was eliminated before approval. Independent review requested coverage for malformed nested copy. The implementation now expresses missing nested fields in its type, guards string formatting and exercises malformed page metadata. The changes affect page presentation only. Roll back by reverting the implementation commit. No data or wire migrations are involved.
