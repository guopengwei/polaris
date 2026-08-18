# Audit the production-to-current presentation regression

Type: task
Status: resolved

## Question

Which concrete production-era trial-result behaviors make score, reasoning,
and inclusion and exclusion criteria clearer, which current generic report
workspace behaviors caused the regression, and which production behaviors are
still compatible with the approved current clinical language and design
system?

## Answer

The useful production behaviors were a single ranked list, a visible persisted
score, patient-specific reasoning, and criteria next to each trial. The generic
report shell introduced unrelated overview, question, evidence, and view-mode
sections that obscured that hierarchy. The redesign restores the useful
behaviors while relabeling the score as heuristic, separating inclusion from
exclusion, and preserving the screening-only boundary.
