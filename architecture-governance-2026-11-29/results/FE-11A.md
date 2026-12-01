# FE-11A • Initial route assets

- Status: completed, independent integration review approved.
- Branch: `codex/fe-11a`; baseline `baf04d6f074e5d20ca94ac34fa19d4a898dc9650`; commit `dfd44d1983ed1da8890946ca1baa678648b52cca`.

## Caller closure and deletion

| Previous consumer | Change | Verification |
| --- | --- | --- |
| Global root TooltipProvider | Only the signed-in user layout and the separate admin layout provide Radix tooltips. Sidebar, assistant and messaging actions, and the settings avatar slider still descend from a provider. | Shell, sidebar, SSR hydration and keyboard tests. Root manifest no longer imports shell-overlays. |
| Date formatting mixed into class name and miscellaneous utilities | Isolate date formatting and its locale imports in date-format.ts. Existing consumers retain the utils exports. | Real route closure measurements, typecheck. |
| Theme trigger separately switched on each scheme | Reuse the same scheme icons used in menu choices, including the system fallback. | SSR markup, keyboard selection, POST payload, focus restoration. |
| Build output | Group React/router, common menu/tooltip dependencies and dialogs in client output. Keep Slot independent for lightweight consumers. Include shared control icons in the existing icon chunk. | Production Chromium evaluated all six route module chains. No new package, runtime fetch or alternate counting method. |
| Route gate | Optional JSON output lists manifest, per-route chain/unique assets, individual compressed sizes, intersection, and failures. Default gate retains its limits and whole-build CSS accounting. | Real gate and synthetic shared-asset fixture. |

Discarded coarser auto-merging and overlay-wrapper grouping because they increased transfer. Reduced icon set increased requests. A temporary Terser experiment added build time and missed the budgets; it was removed.

## Production measurements

| Route | Before JS files | After JS files | Before JS gzip bytes | After JS gzip bytes |
| --- | ---: | ---: | ---: | ---: |
| public | 56 | 40 | 202729 | 194041 |
| assistant | 73 | 59 | 233847 | 225130 |
| patient | 80 | 66 | 228091 | 219883 |
| caregiver | 81 | 67 | 231475 | 222470 |
| reports | 68 | 55 | 218223 | 211125 |
| admin | 74 | 58 | 232764 | 223893 |

All six report 32546 CSS gzip bytes. Assistant has 150 bytes of headroom in this checkout. Report already passed before this change. Budget formulas and thresholds were preserved.

## Verification

- Ticket's eight-file Vitest command passed 19 tests. Hydration coverage checks original theme trigger identity, language and theme keyboard choices, POST destinations and values, focus restoration, and accessible tooltip dismissal.
- `pnpm lint`, `pnpm build`, `pnpm perf:route-budgets`, `node scripts/perf/check-route-budgets.mjs --json`, `git diff --check`, and Git commit hooks passed.
- Chromium directly navigated a local production Workers build to the public home, features, sign-in, each representative protected path, and a missing path. All rendered an h1 without browser errors. Anonymous protected requests correctly reached sign-in. The browser also imported each protected route module and its ancestors from the built manifest. No authenticated account fixture was used.
- The installed workerd binary supports through 2026-08-27. The local SSR smoke used Wrangler’s CLI compatibility-date override for that date, example settings, and synthetic credentials. The production build used repository configuration.

## Review and rollback

The integrator independently reviewed client-only chunk grouping, root dependency removal, tooltip consumers and gate invariants. Revert the commit to restore prior behavior and the five original budget failures. No persistent data or wire contract changed.
