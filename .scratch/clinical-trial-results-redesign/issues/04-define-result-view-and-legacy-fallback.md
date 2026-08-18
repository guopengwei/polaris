# Define the unified result-view and legacy fallback contract

Type: grilling
Status: resolved
Blocked by: 02, 03

## Question

What normalized presentation contract should render canonical Trial Candidate
Assessments as the main ranked result, how should missing or unsupported fields
degrade without fabrication, and when and how may a visibly non-comparable
Legacy Assessment appear as the fallback without a separate assessment card?

## Answer

One `AssessmentPresentation` boundary carries identity, lifecycle, snapshot,
candidate order, findings, evidence visibility, details, and capabilities.
Loaders prefer the latest accessible canonical result. Only when none exists
may persisted matches become a visibly historical, non-comparable Legacy
Assessment; canonical and legacy content are never merged.
