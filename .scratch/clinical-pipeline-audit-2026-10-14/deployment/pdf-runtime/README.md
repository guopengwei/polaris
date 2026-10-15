# PDF Worker runtime startup regression evidence

The pre-fix actual PDF Worker failed locally with the same `Invalid URL string`
module-startup error as staging. `@react-pdf/font` imports pdfkit 0.20.1, whose
eager PDF/A ICC `import.meta.url` has no valid Worker URL base. The production
font loader now uses the existing renderer PDFKit engine and a standard-font
metrics adapter, eliminating that runtime import.

`../pdf-startup-before.log` records failure; `../pdf-startup-after.log` records
actual Worker startup plus `/health` success. The bundled harness imports the
real Worker and the shared renderer used by direct app exports, provisions the
full six production fonts into local Miniflare R2, and renders mixed-script
fixtures in six locales. `runtime.log` records every response. All resulting
PDFs have clean extracted Unicode and the expected HTTPS annotation.

The installed workerd binary supports dates through 2026-08-27, so that date was
used only for this local reproduction. Production configuration remains
2026-09-03. This proves actual runtime execution rather than packaging alone.
Root independently rebuilt the staging app; no remote deployment was performed
by this harness.

Restore `entry.ts.txt`, `run.mjs.txt`, and `wrangler.json.txt` to their original suffixes to reproduce,
then use an absolute `--outdir` for Wrangler's dry-run bundle and run the module.
Sources are archived to avoid application lint/typechecking. Bundle output is
ignored. The maintained existing real-PDF regression suites passed 37 tests
after the fix; the typecheck passed.
