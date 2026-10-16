# Remote branch integration — October 15, 2026

## Scope

Reconciled the 15 non-main remote branches against main at `b4829b36`.
Changes were applied directly to current files without merging branch history.
This change does not deploy Workers, apply migrations, or activate a release.

## Dependency and workflow branches

Integrated the compatible production minor/patch updates (PR #83),
Biome 2.5.11 (#68), Cloudflare Vite plugin 1.53.1 (#70), commitlint conventional
config 21.2.2 (#69), Lefthook (#63), Testing Library React 16.3.3 (#64),
jsdom types 30 (#66), and Tailwind CSS 4.3.3 (#71). Vitest 4.1.11 (#67) was
already present on main. Regenerated the lockfile with the repository's
pnpm 10.17.1; compatible range updates are captured in that lockfile.
The Cloudflare plugin resolves to 1.53.1, whose Wrangler peer range accepts
4.125.0, rather than the newer plugin resolution requiring Wrangler 4.151.0.
The existing Workers types peer warning remains unchanged.

Excluded two incompatible updates after reproducing failures and reverting
one package at a time:

- Better Auth 1.7.7 rejects the existing required `account.issuer` column.
  Restoring 1.7.1 makes all 9 auth configuration/security tests pass. A future
  upgrade requires a dedicated schema/data migration, outside branch cleanup.
- PDFKit 6.0.1 (#65) produces PDF streams the current parser cannot extract
  (`Bad FCHECK in flate stream`), losing required report text in recovery and
  trial-assessment tests. Restoring 4.1.0 makes all 20 tests pass. Retain that
  pin until an independently verified PDF engine migration is available.

The original proposals are preserved in the recovery bundle.

Integrated checkout v7 (#73), setup-node v7 (#74), upload-artifact v7 (#76),
and pnpm/action-setup v6 (#75) in the release workflow. Their action metadata
uses Node 24; the workflow uses GitHub-hosted ubuntu-latest and continues to
select Node 22 for project commands. No release workflow was dispatched.

## MTB branch

`mtb-v8-report-repair` at `bd722d15` predates the current clinical pipeline.
Retained its source-classifier fix and three regression cases: clinician
signatures and boilerplate mutation headings do not supply source roles;
negative genomic assay findings remain eligible. Also retained the release
workflow's 4 GiB Node heap setting for production builds.

Per the cleanup decision, archived the pathway-image and v8 report replacement
feature work rather than introducing its old schema, cohort machinery, or
report generation flow. The partial-discovery citation change depends on that
older flow; current strict grounded-evidence validation remains in place.
The idle-cohort resume change likewise belongs to the archived replacement flow.

## Recovery archive

Before removing remote references, created and verified a complete local Git
bundle containing all 16 remote refs (including main):
`.scratch/branch-archives/remote-branches-2026-10-15.bundle`.
The bundle is a local recovery artifact, not a committed repository asset.
To inspect or recover it:

```bash
git bundle verify .scratch/branch-archives/remote-branches-2026-10-15.bundle
git bundle list-heads .scratch/branch-archives/remote-branches-2026-10-15.bundle
git fetch .scratch/branch-archives/remote-branches-2026-10-15.bundle \
  refs/remotes/origin/mtb-v8-report-repair:refs/heads/recovered-mtb-v8
```

## Verification

- Full lint gate, including localization, D1 writes, module sizes and TypeScript: passed.
- Production build with 4 GiB Node heap: passed.
- Focused MTB source-classifier, PDF Worker and PDF rendering suites: 31 tests passed.
- Frozen-lockfile installation: passed.
- Full Vitest suite after excluding incompatible upgrades: 480 files passed,
  2 skipped, and 1 failed (3,203 tests passed, 3 skipped, 1 failed).
  The failure was a 10-second `beforeEach` hook timeout in document-attempts;
  the affected suite passed in full on the isolated rerun below.
- Document-attempt concurrency suite: 12/12 passed on isolated rerun in 6.16s
  after one anomalous full-run failure whose single test elapsed about 11 minutes.
  No implementation change was needed for the rerun.
