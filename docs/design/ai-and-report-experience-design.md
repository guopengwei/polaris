# AI And Report Experience Design

Polaris contains multiple AI-driven features, but they are intentionally
designed as a family rather than as isolated experiments.

## Shared Design Pattern

Almost every high-value AI feature follows the same experience pattern:

1. validate patient access and required context
2. reserve or verify credits/payment eligibility when needed
3. create a durable job or report record
4. enqueue async work
5. expose polling or status views in the app
6. store a durable artifact
7. optionally render a PDF or deliver via email

This shared pattern makes the platform operable and auditable.

## Feature Matrix

| Feature | Primary inputs | User-facing output | Async? | PDF? |
| --- | --- | --- | --- | --- |
| Assistant | user prompt + patient context | conversational messages | partially | no |
| Guideline analysis | patient snapshot + selected guideline | structured analysis tabs/report | yes | yes |
| Second opinion | patient context + questions | structured second opinion | yes | yes |
| Deep search | patient context + user query | multi-round cited report | yes | yes |
| Trial matching | patient context | trial list and report/PDF | yes | yes |
| Molecular tumor board | pathology + genomics context | MTB report | yes | yes |
| Pro reports | completed report data/context | HIS export or patient education artifact | yes | yes |

## Document Extraction As The Base Layer

The document pipeline is the most important AI-adjacent experience because it
turns uploaded binaries into reusable patient context.

Design implications:

- upload UX must clearly represent processing states
- extraction review and annotations matter
- failures need visible recovery paths
- downstream report quality depends on upstream extraction fidelity

## Assistant Design

The assistant is the most conversational feature in the platform, but it still
inherits role awareness, language selection, and usage/rate tracking.

Key design traits:

- role-aware prompts and welcome messages
- durable session and message history
- support for multilingual prompting
- styling conventions for assistant content

## Guideline And Second Opinion Design

These two features share a "clinically structured report" model:

- clearly named sections/tabs
- patient-specific framing
- staged background execution
- markdown and PDF rendering paths
- ability to surface translated/support-friendly versions

This is stronger than a chat transcript because it supports review and handoff.

## Deep Search Design

Deep search is designed as iterative research rather than single-shot text
generation.

Distinctive traits:

- multi-round progression
- round-level objectives
- citation directories
- final synthesized report
- awareness of patient snapshot freshness

This is one of the most sophisticated product patterns in the repo because it
connects research depth to patient-specific context.

## Trial Matching Design

Trial matching combines:

- patient clinical context
- worker-driven matching jobs
- progress and checkpoint state
- single-trial assessment capability
- printable/shareable outputs

It behaves more like decision support than like chat.

## Molecular Tumor Board Design

MTB is the highest-signal specialist workflow in the repo. The design assumes:

- higher evidence threshold
- domain-specific source selection
- long-running generation
- cleaner report formatting requirements
- importance of markdown cleanup and fallback handling

## PDF And Distribution Design

PDF generation is not an afterthought. It is a product capability that turns
AI output into an operational artifact.

The shared PDF system supports:

- feature-specific templates
- shared report shell pieces
- metadata blocks
- disclaimers and footers
- rich-text rendering from markdown-derived content

## Design Strengths

- consistent async contract across features
- patient context reused rather than rebuilt ad hoc
- durable report outputs
- explicit billing/payment gates for costly work
- multiple worker boundaries reduce single-runtime overload

## Design Risks

- each new AI feature adds another job lifecycle and polling contract
- feature flags for runtime v2 paths increase mental overhead
- if document quality is poor, many downstream experiences degrade together
- PDF/report complexity makes feature additions cross-cutting by default

## Design Rules For New AI Features

- start with the durable output and recovery model before designing the prompt
- define the patient-access and billing rules first
- provide explicit run state that a loader or polling endpoint can expose
- define whether the feature needs translation, PDF output, or email delivery
- keep raw model responses behind structured presentation wherever possible
