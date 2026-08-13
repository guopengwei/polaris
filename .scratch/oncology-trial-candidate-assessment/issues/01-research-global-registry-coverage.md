# Establish authoritative global registry coverage

Type: research
Status: resolved
Blocked by: none

## Question

Which authoritative primary trial registries and first-party APIs must Polaris
cover for credible global oncology discovery, and what facts about jurisdiction,
record scope, identifiers, cross-registration, update latency, site/contact
fields, data access, licensing, and availability should constrain the eventual
source strategy?

## Research context

- Branch: `research/global-registry-coverage`
- Findings: `docs/research/global-oncology-trial-registry-coverage.md`

## Answer

Global discovery must be a governed federation of immutable registry-source
snapshots rather than one flattened global record. ClinicalTrials.gov remains
the immediately usable operational base; CTIS and ISRCTN are the first direct
adapter candidates after automation, reuse, attribution, storage, and
commercial-use review. WHO ICTRP defines the coverage universe and supports
coverage audits and cross-registration evidence, but its currently published
terms do not authorize assuming persistent commercial production use. Every
source therefore requires an explicit source-admission gate, provenance,
source-specific freshness, visible partial-coverage behavior, and registry-ID
based trial clustering.

Research artifact: `research/global-registry-coverage` at
`2e460221798122e45319083df25b056d90ba5f13`.
