# Repaired synthetic PDF corpus

These files contain synthetic/non-patient copy. The original failing audit
corpus remains in `../pdf-fixtures/`. `pdf-inspection.json` records extraction
checks for all 22 repaired files; PNGs and contact sheets record visual checks.

Restore `render.ts.txt` temporarily as `render.ts`, then run the installed
`tsx` from the repository root. It uses full fonts downloaded and checksum-
verified by `scripts/pdf/prepare-fonts.mjs --output
.scratch/clinical-pipeline-audit-2026-10-14/pdf-fonts`. Restore the `.ts.txt`
suffix after execution to keep audit code out of app lint/typechecks.

The trial fixture imports Cloudflare bindings. For local Node reproduction,
restore `trial-v5.ts.txt` and `cloudflare-stub.mjs.txt`, bundle the fixture with
the installed esbuild using `--platform=node --format=esm --bundle
--packages=external` and an alias from `cloudflare:workers` to the local stub,
then run the resulting module. Its R2 stub reads only the synthetic font files;
no remote resource or patient data is used. Generated bundles are disposable.

Run the committed tests for maintained regression coverage; these one-off
scripts preserve this audit's visual evidence and do not define production
behavior.
