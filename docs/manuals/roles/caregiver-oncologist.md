# Caregiver Oncologist Manual

This manual is for the specialist caregiver role represented in code as
`caregiver_oncologist`.

## Primary Goal

Use Polaris as a structured evidence workspace for complex oncology review,
especially when coordinating document review, guideline reasoning, second
opinions, trials, and tumor-board style outputs.

## Highest-Value Surfaces

- patient summary
- document detail and extracted context
- guideline analysis
- second opinion
- deep search
- trials
- molecular tumor board
- report PDFs and citations

## Recommended Review Order

1. Verify the document corpus is adequate.
2. Review the patient summary and recent timeline changes.
3. Inspect biomarker and genomics context.
4. Review guideline and second-opinion outputs.
5. Use deep search for targeted evidence gathering.
6. Use trial matching for treatment-pathway exploration.
7. Use molecular tumor board when multi-source oncology synthesis is needed.

## Oncology-Specific Use Pattern

Polaris is particularly strong when the question depends on integrating:

- pathology
- genomics
- treatment history
- current disease state
- cited evidence

That makes MTB, deep search, and trial matching especially relevant to this
role.

## Interpreting AI Outputs Safely

- treat outputs as structured decision support
- check whether the latest patient snapshot is current
- inspect citations when using deep search conclusions
- confirm that pathology and genomics source documents are the right ones
- use PDFs for review and handoff, not as unquestioned truth

## Collaboration Responsibilities

You may need to:

- explain complex findings to patients or support caregivers
- leave follow-up tasks or messages
- request additional evidence when the record is incomplete
- identify when the current data is insufficient for a high-confidence view

## Common Pitfalls

- running advanced workflows before enough context exists
- assuming report completion means the underlying evidence was complete
- overlooking document freshness or missing recent treatment data
- repeating expensive AI runs without determining why the prior run was weak

## Best Practices

- keep the patient's longitudinal story in view, not just the latest report
- use the more specialized workflows selectively
- document next actions clearly for the rest of the care team
