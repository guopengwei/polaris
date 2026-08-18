# Prototype the unified ranked results experience

Type: prototype
Status: resolved
Blocked by: 01, 02

## Question

What concrete desktop and mobile interface best presents one full-width ranked
list with a prominent Relevance Score, concise patient-specific reasoning,
inline inclusion and exclusion findings, unknowns and Verified Conflicts,
filters, shortlist actions, and a focused secondary trial-details surface?

## Answer

The accepted interface is the implemented full-width ranked card list in
`clinical-trial-results-experience.tsx`: compact page and execution headers,
five focused filters, evidence-first cards, inline criterion disclosures,
session-stable shortlist state, and a focused study/logistics dialog. Staging
evidence covers 320, 375, 768, 1024, and desktop layouts.
