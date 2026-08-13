# Establish oncology terminology and structured registry fields

Type: research
Status: resolved
Blocked by: none

## Question

Which authoritative terminologies and registry fields can represent oncology
disease, subtype, biomarker, intervention, mechanism, phase, recruiting site,
remote participation, contacts, and protocol freshness without inferring those
concepts from free-form rationales?

## Research context

- Branch: `research/oncology-trial-terminologies`
- Findings: `docs/research/oncology-trial-terminologies-and-fields.md`

## Answer

NCIt is the canonical oncology terminology, while every raw registry string,
source code, and source field remains an immutable higher-authority assertion.
MeSH and NCI CTRP/CTS enrichment may aid discovery and normalization but never
turn absence into evidence. Biomarkers are criterion-bound requirements;
intervention identity, modality, mechanism, and target are separate
multi-valued annotations; phase remains an array; sites remain per-site;
remote participation is `yes`, `no`, or `unknown`; and published contacts are
not treated as reachable without an independent check. Assessments bind to a
content-addressed source snapshot with separate retrieval, dataset, posting,
verification, and contact-freshness clocks.

Research artifact: `research/oncology-trial-terminologies` at
`80d89bd7eefeb1da43c8bc85810063d12b68930d`.
