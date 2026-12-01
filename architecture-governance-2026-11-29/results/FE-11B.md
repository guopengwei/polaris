# FE-11B • Client locale resource boundary

Completed on `codex/fe-11b` from integration `d1c8973efe0f9f7b0410b8f631c2aefb13e62e73`, commit `dfd36d878d2b99891340d357e23d0567bd164f36`.

## Caller closure and deletion

| Caller or owner | Change and verification |
| --- | --- |
| app/components/admin/{caregivers,patients,users}/*-table-columns.tsx and app/routes/dashboard/research-contribution.tsx | Four type-only consumers now read TranslationDictionary from types.ts. No production caller of loadMergedDictionary remained. Removed app/lib/i18n/dictionaries.ts including its unused async registry and type export. |
| app/components/dashboard/trials/clinical-trial-results-experience.tsx | All three useResultsCopy callers read the active root/provider dictionary. Deleted the feature’s direct English fallback. The server supplies complete dictionaries and each locale retains its existing translations. The v4/v5 clinical artifact notice remains intact. |
| config/architecture.json and tests/client-locale-import-boundary.test.ts | The existing PL-09 browser build guard rejects emitted locale modules in initial and dynamic chunks. Real Vite fixture builds verify a direct value re-export and dynamic import fail while an erased type import passes. Server dictionaries and test fixtures continue to work. |
| tests/trial-candidate-assessment.view.test.tsx | Actual mounted views switch English→Spanish, keep the underlying artifact text and show the translated notice for both v4 and v5. Existing 16-locale copy tests and missing-provider behavior are preserved. |
| vite.config.ts | Co-locate the small shared localization and localized error-presentation modules and the two root display preference modules on the client. This separately recovers the integration route-budget regression. The trial loader and fallback deletion affects the trial feature’s resources. |

## Checks

- Baseline four test files passed 32 cases. Final targeted suite plus pagination passed 36 cases across six files.
- Production build ran the PL-09 generated-bundle guard and passed. The unchanged route-budget command passed, JS gzip bytes: routes/dashboard/assistant 225064, routes/index 194202, routes/dashboard/index 220219, routes/dashboard/support 222766, routes/dashboard/reports 211385, routes/admin/dashboard 224122. CSS gzip 32546 bytes per route. The combined baseline exceeded the Assistant limit by about 400 bytes.
- Chromium evaluated the production route module and its ancestors for each of the six representative chains. The build emitted no circular chunk warnings.
- `pnpm lint` and commit-time checks were run. The type-only research route import was sorted by Biome before committing.
- Independent integrator review approved the real bundle guard, provider switching, and measured shared-client packaging. Reverting the commit restores the former dead module and repeated fallback, with no persisted-data or wire changes.
