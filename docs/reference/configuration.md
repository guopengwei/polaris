# Configuration reference

Polaris has three configuration layers. Keep their responsibilities separate.

| Layer | Source | Contains |
| --- | --- | --- |
| Inventory | `config/env.manifest.json` | raw variables, app field parsers and defaults, local requirements, Worker secret targets |
| Deployment | `wrangler*.jsonc` | Worker names, resources, schedules, non-secret vars, environment overrides |
| Generated runtime contract | `app/lib/config/env-schema.generated.ts` | App field validation and Worker raw scalar types |

Generated types in `worker-configuration.d.ts` describe the resulting main-app
binding surface. Regenerate them with `pnpm typegen` after configuration
changes.

## Local values

```bash
pnpm env:generate
cp .dev.vars.example .dev.vars
pnpm env:check
```

The manifest generator writes placeholders for credentials. Quote values containing whitespace followed by a hash to preserve the hash. Validation
rejects missing required values, placeholders and invalid typed inputs. Unknown local names produce warnings. An optional descriptor may be absent. App parser defaults apply only to the fields marked `useDefault`. Worker bindings stay raw strings. `.dev.vars` is used both for
local development and as the explicit input to secret-push scripts; review its
target before a remote push.

Run `pnpm env:check-generated` to compare the generated example, JSON Schema and runtime declarations with the manifest. CI runs this read-only check through lint. Run `node scripts/env/generate.mjs --coverage` to list all target/environment variable names and secret recipients. The inventory check rejects unknown Wrangler variable names and target drift.

## Remote environments

The default/top-level Wrangler configuration is production. Staging is a named
`env.staging` block in every deployment target and uses isolated Worker names,
D1, KV, R2, queues, and Analytics Engine datasets. Do not assume inherited
bindings: Wrangler environment blocks must contain the bindings needed by that
target.

Production secrets:

```bash
pnpm env:push:production
```

Staging normally uses `pnpm staging:bootstrap-secrets` to create scoped auth and
internal tokens, then `pnpm staging:enable-gemini` only when provider-backed
testing is approved. A broad `pnpm env:push:staging` copies all mapped secrets
from `.dev.vars` and should be used only when that is the intended staging
policy.

## Binding roles

- `DB`: D1 relational state.
- `R2`: documents and generated artifacts.
- `APP_KV`: small shared values and operational state.
- `METRICS`: Analytics Engine dataset where configured.
- `EMAIL`: Cloudflare email-sending binding on approved production targets.
- `*_QUEUE`: queue producers; consumers are configured by queue name.
- `*_SERVICE`: synchronous Worker service bindings from the main app.
- `ASSETS`: Vite-built static assets on the main app.

Workers that own canonical LLM jobs also bind their own queue as a producer so
their scheduled handler can recover a dispatch without an open browser. AI,
guideline, second opinion, trial matcher, Molecular Tumor Board, Deep Search,
and Pro Reports run every minute. Campaign exports use the same self-producer
pattern. These schedules recover delivery state; provider and execution retry
budgets remain separate.

Durable dispatch does not add a secret or environment variable. Its source of
truth is D1 (`dispatch_generation`, `dispatch_pending_at`,
`queue_enqueued_at`, `dispatch_attempts`, and `last_dispatch_error`), with the
queue bindings and cron triggers defined in the owning `wrangler*.jsonc` file.

Consult the target Wrangler file for the exact binding set. Not every Worker
has every resource.

## Variables, secrets, and release gates

Use a Wrangler `vars` entry for non-sensitive operational configuration. Use a
Wrangler secret for credentials, tokens, signing/encryption material, and
provider keys. Never put a secret value in the manifest default or a Wrangler
config.

Flag parsing is not globally uniform. Patient Assistant, Molecular Tumor Board,
report-schema, grounded-evidence, and Trial Candidate Assessment paths include
exact `"true"` checks. PHI processing, research export, and the shared LLM job
runtime normalize case and whitespace. Always write the canonical lowercase
value and read the consuming code before changing a flag; superficially similar
flags often protect independent concerns.

Patient-workspace rollout uses these exact-string flags:

| Variable | Effect when `"true"` | Checked-in production | Checked-in staging |
| --- | --- | --- | --- |
| `CAREGIVER_MANAGE_CAPABILITIES_V1` | confirmed Manage relationships resolve to the Manage capability set | `false` | `true` |
| `PROFESSIONAL_GRANTED_PATIENT_WORKFLOWS` | eligible confirmed-Manage clinicians and proxy owners gain `professional-report.run` | `false` | `true` |
| `TRIAL_CANDIDATE_ASSESSMENT_ASYNC_V1` | schedules current assessments on the trial-matcher queue; false fails closed | `true` | `true` |

The professional flag does not bypass the Manage flag for ordinary caregiver
relationships. Proxy ownership is independently authoritative but still
requires verified professional membership and the professional flag. Changing
either production value requires the sequence in
[Caregiver Manage rollout](../operations/caregiver-manage-rollout.md).

Billing inputs use US cents per credit and a literal credit allowance. See the [billing units and rollback inventory](../operations/billing-config-units.md).

Run-all v2 uses two app variables. `RUN_ALL_ORCHESTRATION_V2` is the immediate
exact-`"true"` kill switch. `RUN_ALL_ORCHESTRATION_V2_PERCENT` is an integer
from `0` through `100`; enabled patients are assigned deterministically from
their patient ID so retries stay on one version. Checked-in production is `5`
and staging is `100`.

After Case Refresh activation these run-all values are compatibility controls
for already-persisted legacy work; new requests select the runtime from the D1
release pointer.

The Case Refresh Worker has four non-secret weighted-capacity values:

| Variable | Worker | Checked-in value |
| --- | --- | ---: |
| `CASE_REFRESH_CAPACITY_GUIDELINE` | guideline | 10 |
| `CASE_REFRESH_CAPACITY_SECOND_OPINION` | second opinion | 6 |
| `CASE_REFRESH_CAPACITY_TRIAL_MATCHER` | trial matcher | 10 |
| `CASE_REFRESH_CAPACITY_MTB` | Molecular Tumor Board | 8 |

Each limit is global across release sets and counts only unexpired active
leases. Changing a value requires a full release and Worker-wide capacity
verification; it is not a per-release allowance.

Provider selection and model names are operational configuration. The checked
in defaults may change independently for general generation, report stages,
grounding, and Gemini Live. Do not expose internal model identifiers as product
provenance unless the relevant artifact contract requires it.

V1 uses [Gemini Helium](https://aistudio.google.com/docs/models/gemini-helium)
(`gemini-helium`) for generation, including PDF and image transcription,
structured extraction, chat, transcript drafting and all eight
[clinical release families](../../config/release-contracts.json). Keep the
[shared model default](../../app/lib/gemini/model.ts), environment manifest
and Worker bindings aligned. Explicit model overrides still take precedence.
Gemini Live dictation uses its separate `GEMINI_LIVE_MODEL` setting because
Helium does not support the Live API.

Helium reads rendered PDF pages by default. See
[Google's migration guide](https://aistudio.google.com/docs/whats-new-gemini-helium)
for PDF processing details. In the [document benchmark](../../scripts/perf/document-quality.mjs),
`low-thinking` lowers thinking effort for transcription and `faster-facts`
lowers it for structured extraction. Both stages use Helium.

See the [V1 rollout procedure](../operations/deployment.md#v1-gemini-helium-rollout)
for migration 0117 and clinical contract activation.

## Clinical generation and PDF assets

Report schema and external-grounding switches are independent. The checked-in
Guideline, Second Opinion, Deep Search and Molecular Tumor Board Worker
configurations enable their respective `ANALYSIS_REPORT_V2_*` contracts in
production and staging. The [main app](../../wrangler.jsonc) and the Workers
below read the following flags as strings. Only `"true"` enables a flag.

| Variable | Consumers | Production | Staging |
| --- | --- | --- | --- |
| `GROUNDED_EVIDENCE_V1_DEEP_SEARCH` | main app and [Deep Search Worker](../../wrangler.deep-search.jsonc) | `false` | `true` |
| `GROUNDED_EVIDENCE_V1_SECOND_OPINION` | main app and [Second Opinion Worker](../../wrangler.second-opinion.jsonc) | `true` | `true` |
| `GROUNDED_EVIDENCE_V1_MTB` | main app and [MTB Worker](../../wrangler.molecular-tumor-board.jsonc) | `true` | `true` |
| `MTB_STRUCTURED_RESULT_V1` | main app and MTB Worker | `true` | `true` |
| `MTB_STRUCTURED_VIEWER_V1` | main app | `true` | `true` |

Keep the app and each consumer aligned. New Deep Search work requires the
flag on both sides. Saved reports remain readable when the flag is off.
The [local manifest](../../config/env.manifest.json) defaults all three
grounding flags to `true` and both structured MTB flags to `false`.
Review the [outbound research rules](../architecture/clinical-analysis-contracts.md#outbound-research-capability)
before enabling external retrieval.

Apply [migration 0093](../../drizzle/0093_mtb_structured_result.sql) before
enabling structured MTB readers and writers. The generation flag participates
in the report identity and selects prompt 8 for direct structured requests.
See [MTB rollout controls](../molecular-tumor-board.md#rollout-controls) and
the [October 16 deployment record](../validation/mtb-structured-result-production-release-2026-10-16.md).

Case Refresh uses the prompt pinned to its clinical release. The
[December 4 deployment](../validation/mtb-gemini-search-2026-12-04.md)
enabled Search and prepared prompt 7 for Case Refresh. Check the activation
pointer to determine which prompt new Case Refresh runs use.

Durable planning and snapshot invalidation rely on migrations 0090–0092 and
existing D1/queue bindings; they do not add an environment secret. Migration
0092 removes the old GA/SO input uniqueness constraints, so its writer cutover
and rollback requirements belong to the
[deployment procedure](../operations/clinical-pipeline-audit-rollout.md), not
to a feature-flag toggle.

`config/pdf-fonts.json` is a separate pinned asset manifest containing the six
full font filenames, immutable upstream URLs and SHA-256 hashes. The PDF Worker
and direct trial exporter load those assets through their environment's `R2`
binding at `system/fonts/<filename>`. No new font secret or runtime variable is
required. Provision each environment explicitly and verify checksums; uploading
test subsets or relying on static browser fonts does not satisfy this contract.
See [Report PDFs](../operations/report-pdf.md).

The [October 14 release record](../validation/clinical-pipeline-audit-production-release-2026-10-14.md)
lists the Worker versions, bindings and font checksums verified at that time.

## Adding or rotating a secret

1. Add or update the secret declaration in `config/env.manifest.json`.
2. Set its manifest `targets` to the intended Wrangler config filenames. An empty list excludes that secret from bulk distribution.
3. Update local `.dev.vars` out of band.
4. Run `pnpm env:generate` and `pnpm env:check`.
5. Push to the explicit target environment.
6. Deploy/restart consumers as required and verify without logging the value.

Staging bootstrap state lives at `.wrangler/staging-bootstrap.json` with
owner-only permissions. It contains a shared QA password and secret values and
must never be copied into docs, issues, CI output, or commits.
