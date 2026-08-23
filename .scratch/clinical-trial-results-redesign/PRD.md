# Product Design Specification: Clinical Trial Results Redesign

Status: completed

Superseded for future product decisions by
[Oncology Trial Candidate Ranking and Experience](../oncology-trial-candidate-ranking-experience/map.md).

Source map: [Clinical Trial Results Redesign](map.md)

## Problem Statement

Patients and caregivers currently receive clinical trial results inside a
generic analysis-report workspace. That workspace introduces Overview,
Questions and actions, and Evidence and sources sections that do not match the
way people evaluate Trial Candidates. It separates the useful result cards
from their context, repeats information, and makes the current presentation
less direct than the production-era experience.

The production-era presentation makes the heuristic ranking, patient-specific
reasoning, and known or missing criteria easier to scan. The current frontend
also divides related information between legacy trial rows and a separate
Trial Candidate Assessment page, groups results into inferred therapy
categories, and exposes a model-generated decision filter. Users therefore
have to move between representations of the same screening task while
interpreting labels that can overstate what Polaris knows.

The redesign must give every authorized audience one coherent, evidence-first
ranked list. It must make the Relevance Score, explanation, inclusion criteria,
exclusion criteria, unknowns, and Verified Conflicts immediately legible while
remaining explicit that Polaris does not determine eligibility. It must retain
the last valid result during reruns, handle canonical and Legacy Assessments
without fabricating missing values, and preserve the same clinical content
across patient, caregiver, managed-patient, and support surfaces.

## Solution

Polaris will replace the generic analysis-report workspace on clinical trial
result pages with one shared Clinical Trial Results Experience. The experience
will use the compact, content-first visual language of the current Guideline
page and the clear ranking and criterion hierarchy of the production-era trial
cards.

The page will contain a compact heading and execution-status area followed by
one full-width ranked list. Results will not be divided into Overview,
Questions and actions, Evidence and sources, therapy categories, or a separate
assessment callout. The latest accessible canonical Trial Candidate Assessment
will be presented directly. A Legacy Assessment may be shown only as an
explicitly historical, non-comparable fallback when no canonical assessment is
available.

Each Trial Candidate card will show its trial title, NCT identifier, recruiting
state, phase, location summary, and persisted Relevance Score when that value
exists in the source artifact. Polaris will never derive a synthetic numeric
score from Review Tiers or ordering factors. When an assessment format does not
carry a persisted score, the score location will say that the value is not
available for that assessment format and the canonical ordering and Review
Tier will remain intact.

The card will then show why the trial may be relevant, any important Verified
Conflict, and what still needs confirmation. Inclusion and exclusion criteria
will be separated, summarized with visible counts, and expandable inline. Each
Criterion Finding will identify the criterion kind, show Met, Not met, or
Unknown, retain the exact registry criterion, provide a plain-language
explanation, and place permitted patient-record evidence beside the finding it
supports. Essential reasoning and criteria will not require a modal.

Search, recruiting status, country or location, phase, and criterion-state
filters will operate over the single list. Users may shortlist candidates and
export or share the shortlist. Longer study descriptions, interventions,
sponsor information, sites, contacts, travel information, and registry
metadata will live in a focused secondary detail surface: a side panel on
desktop and a full-screen view on mobile.

The same normalized presentation model will drive patient, caregiver,
managed-patient, and support routes. Audience capabilities will control actions
without changing evidence, ordering, or explanations. During a rerun, the last
completed result will remain visible with an earlier-Patient-Snapshot label and
a compact truthful execution state. A newly completed result will replace it
atomically.

## User Stories

### Patients

1. As a patient, I want clinical trial results presented as one ranked list, so that I can compare candidates without navigating report sections.

2. As a patient, I want the generic Overview section removed, so that the page begins with information specific to Trial Candidates.

3. As a patient, I want the generic Questions and actions section removed, so that next steps appear beside the candidate they concern.

4. As a patient, I want the generic Evidence and sources section removed, so that evidence appears beside the finding it supports.

5. As a patient, I want results free from inferred therapy-category groupings, so that category labels do not interrupt the canonical ranking.

6. As a patient, I want the highest-ranked Trial Candidate first by default, so that the ordering is immediately understandable.

7. As a patient, I want a clearly labeled Relevance Score out of 100 when the result actually contains one, so that I can understand relative ordering.

8. As a patient, I want the Relevance Score described as a heuristic rather than an eligibility probability, so that I do not misinterpret it.

9. As a patient, I want Polaris to say when an assessment format has no persisted Relevance Score, so that a number is never fabricated for presentation.

10. As a patient, I want the trial title and NCT identifier to be visually prominent, so that I can identify and verify the study.

11. As a patient, I want the NCT identifier linked to the authoritative registry record, so that I can inspect the source.

12. As a patient, I want recruiting state, phase, and location visible on the card, so that I can assess basic practicality quickly.

13. As a patient, I want a concise explanation of why a trial may be relevant to my Patient Snapshot, so that the ranking is meaningful.

14. As a patient, I want reasoning to be patient-specific, so that generic oncology information is not presented as an explanation of my result.

15. As a patient, I want binary Recommended and Eligible labels omitted, so that screening output is not mistaken for a clinical decision.

16. As a patient, I want a Verified Conflict surfaced before positive signals, so that a serious concern is not buried.

17. As a patient, I want unresolved information called out beside the reasoning, so that I know what still needs confirmation.

18. As a patient, I want inclusion and exclusion criteria shown in separate sections, so that their meanings are not conflated.

19. As a patient, I want visible counts for inclusion, exclusion, and unknown findings, so that I can scan assessment completeness.

20. As a patient, I want the most important Criterion Findings visible without expanding the card, so that urgent concerns are immediately apparent.

21. As a patient, I want the complete criterion assessment expandable inline, so that I can review details without losing my place.

22. As a patient, I want every criterion labeled Met, Not met, or Unknown, so that missing evidence is not treated as support.

23. As a patient, I want an exclusion criterion that appears met labeled as an important concern, so that the word “Met” cannot be mistaken for a favorable result.

24. As a patient, I want exact registry criterion text paired with a plain-language explanation, so that simplification does not replace the source.

25. As a patient, I want permitted patient-record evidence beside each finding, so that I can understand its basis.

26. As a patient, I want unavailable or restricted evidence identified without exposing private content, so that the interface remains truthful and permission-safe.

27. As a patient, I want unknown findings to state what information is missing, so that I can prepare useful questions for my care team.

28. As a patient, I want “none recorded” distinguished from confirmed eligibility, so that an empty unknown list does not create false reassurance.

29. As a patient, I want search by title or NCT identifier, so that I can quickly locate a known candidate.

30. As a patient, I want to filter by recruiting status, so that I can focus on studies that may currently be actionable.

31. As a patient, I want to filter by country or location, so that I can focus on feasible regions.

32. As a patient, I want to filter by trial phase, so that I can narrow the list using a familiar study attribute.

33. As a patient, I want to filter by criterion state, so that I can find candidates with no known conflict, unresolved criteria, or a Verified Conflict.

34. As a patient, I want filters applied to the complete retained candidate set before pagination, so that candidates are not silently hidden by an initial page limit.

35. As a patient, I want the model-generated decision filter removed, so that an opaque label does not compete with evidence-backed findings.

36. As a patient, I want to select Trial Candidates for a shortlist, so that I can prepare a focused care-team discussion.

37. As a patient, I want shortlist selection to remain visible while I inspect candidate details, so that I do not lose my work.

38. As a patient, I want longer study and logistics details available from the card, so that the ranked list remains scannable.

39. As a desktop patient, I want longer details in a focused side panel, so that I can retain list context.

40. As a mobile patient, I want longer details in a full-screen view, so that the information remains readable without a cramped modal.

41. As a patient, I want the last completed result to remain visible during a rerun, so that useful information does not disappear behind processing status.

42. As a patient, I want an earlier result labeled with its Patient Snapshot date, so that I know it may not reflect newer records.

43. As a patient, I want Waiting, Running, Retrying, Complete, and Needs attention shown truthfully, so that I understand the current execution state.

44. As a patient, I want the new result to replace the old result only after completion, so that partially written output is never displayed.

45. As a patient, I want a terminal failure to leave my last valid result available, so that a failed rerun does not destroy usable history.

46. As a patient, I want one clear rerun action, so that I do not have to choose between matching and assessment actions.

47. As a patient, I want a current Trial Candidate Assessment displayed directly on the results page, so that I do not need a separate “Open latest assessment” card.

48. As a patient, I want a Legacy Assessment labeled historical and non-comparable, so that I do not compare unlike methods.

49. As a patient, I want a current reassessment offered from a Legacy Assessment, so that I can obtain results based on the current contract.

50. As a patient, I want the eligibility boundary visible without dominating the page, so that safety remains clear while results remain usable.

### Caregivers and managed-patient users

51. As a caregiver, I want the same ranking and Criterion Findings as the patient, so that we discuss one clinical story.

52. As a caregiver, I want the managed patient's condition and Patient Snapshot date shown, so that I know whose evidence the result represents.

53. As a caregiver, I want permitted rerun and shortlist actions available in the shared experience, so that I can help prepare for care discussions.

54. As a caregiver, I want restricted patient evidence withheld without changing the finding itself, so that permissions do not create contradictory assessments.

55. As a caregiver, I want stale results clearly labeled while new records are analyzed, so that I do not assume they are current.

56. As a caregiver, I want mobile controls to remain reachable and at least 44 pixels high, so that the workflow is usable on a phone.

### Support staff

57. As a support professional, I want the same ranked evidence shown on support and patient surfaces, so that I do not assist from a different result.

58. As a support professional, I want role permissions to hide unauthorized mutation actions, so that I cannot rerun or alter patient work without authority.

59. As a support professional, I want patient, snapshot, and assessment identity visible in the page context, so that I do not act on the wrong record.

60. As a support professional, I want errors and Legacy Assessment limitations shown in plain language, so that I can explain the next safe action.

61. As a support professional, I want source and registry freshness available in focused details, so that I can distinguish old registry data from a current patient snapshot.

### Accessibility and localization

62. As a keyboard user, I want every filter, expansion control, shortlist action, and detail action reachable in a logical order, so that I can complete the workflow without a pointer.

63. As a screen-reader user, I want every card associated with its trial title and rank, so that list navigation has meaningful landmarks.

64. As a screen-reader user, I want filter changes and result counts announced politely, so that I understand how the list changed.

65. As a screen-reader user, I want expanded criterion sections to announce their state, so that hidden and visible content are distinguishable.

66. As a color-vision-deficient user, I want Criterion Finding and execution states communicated by text and icons as well as color, so that meaning is never color-dependent.

67. As a low-vision user, I want sufficient contrast for findings, warnings, links, and badges in light and dark themes, so that clinical content remains readable.

68. As a user at 320-pixel width, I want cards and filters to avoid horizontal page scrolling, so that the complete result remains accessible.

69. As an RTL-language user, I want card hierarchy, scores, controls, and detail navigation to mirror correctly, so that the experience remains coherent.

70. As a user of localized content, I want exact registry text clearly distinguished from translated explanation, so that source authority remains visible.

71. As a user who prefers reduced motion, I want expansions and detail transitions to respect that preference, so that the interface remains comfortable.

### Export and sharing

72. As a patient, I want PDF and print output to preserve ranking, reasoning, criteria, conflicts, unknowns, dates, and source links, so that shared reports retain their clinical meaning.

73. As a patient, I want emailed and copied shortlists to preserve the eligibility disclaimer, so that context is not lost outside Polaris.

74. As a patient, I want exported Relevance Scores labeled as heuristic values, so that recipients do not interpret them as probabilities.

75. As a patient, I want exports to omit application navigation and interactive controls, so that the result is concise and professional.

76. As a patient, I want CSV output protected against spreadsheet formula execution, so that exported content is safe to open.

77. As a patient, I want a Legacy Assessment export to retain its historical and non-comparable warning, so that the warning travels with the data.

78. As a care-team recipient, I want the Patient Snapshot and registry dates visible, so that I can judge freshness.

## Implementation Decisions

1. Build one shared Clinical Trial Results Experience and use it across patient, managed-patient, caregiver, and support route families.

2. Introduce one normalized presentation model at the boundary between route data and the shared experience. It will represent result identity, lifecycle, snapshot state, execution state, candidate ranking, persisted score availability, Criterion Findings, evidence visibility, detail data, and audience capabilities.

3. Normalize canonical Trial Candidate Assessments and Legacy Assessments through explicit adapters. Components will not branch directly on database records, prompt versions, or raw worker payloads.

4. Treat the latest accessible canonical Trial Candidate Assessment as the primary result. Remove the separate assessment action card from the clinical trial results page.

5. Preserve existing assessment, payment, queue, discovery, scoring, Review
   Tier, and matching contracts. Staging acceptance proved that the mutable
   Legacy Assessment table could not preserve the prior completed result during
   a rerun, so the delivery includes one narrow, backward-compatible D1
   publication boundary: nullable per-job result-set identity and partial
   indexes. It does not alter assessment meaning or matching execution.

6. Preserve existing deep links to assessment detail routes. Those routes will render the shared experience for the requested assessment rather than maintaining a separate presentation implementation.

7. Remove the generic analysis-report workspace from clinical trial results. Do not render its view-mode toggle or Overview, Questions and actions, and Evidence and sources navigation for this report family.

8. Do not change the generic report workspace for other report families.

9. Use one vertically stacked result list ordered by the source artifact's canonical order. Do not infer or render therapy-category sections.

10. Remove therapy-category result grouping and the model-generated decision filter. A search-time therapy-focus override, if still supported by the matcher, remains an execution input and must not become a result taxonomy.

11. Default legacy matching rows to descending persisted Relevance Score. Preserve canonical Trial Candidate Assessment order exactly; do not re-sort it in the browser using a presentation-only formula.

12. Show a persisted Relevance Score out of 100 prominently when the source artifact supplies it. Clamp visual formatting to the documented range for display while preserving the stored value for audit and error handling.

13. Never derive a Relevance Score from Review Tier, list position, ordering factors, or model-generated prose. If the canonical presentation lacks a persisted score, display “Not available in this assessment format” in the score position.

14. Retain Review Tier as canonical assessment context when present, but do not let it displace the approved card hierarchy or imply eligibility.

15. Replace model-generated recommendation labels with three evidence-led blocks: why this trial may be relevant, important concern, and what still needs confirmation.

16. Use separate inclusion and exclusion sections. Compute visible summary counts from Criterion Findings, not from prose or legacy decision labels.

17. Within each section, prioritize Verified Conflicts and safety-relevant findings, then unresolved findings, then supporting findings. Preserve stable source order when findings otherwise have equal priority.

18. Render the exact registry criterion, its criterion kind, its Met, Not met, or Unknown state, the plain-language explanation, and permitted patient evidence as one semantic finding unit.

19. Explicitly explain that a Met exclusion criterion is a concern and that a Not met inclusion criterion may require review. Do not rely on a generic status chip to convey favorable or unfavorable meaning.

20. Keep the most important findings visible. Put the complete criterion list in accessible inline disclosure sections with visible counts and persistent open or closed state during ordinary card interactions.

21. Place provenance with its claim. Keep the NCT source link in the card header, Patient Snapshot and registry freshness in a compact footer, and evidence references with individual Criterion Findings.

22. Do not render raw internal evidence identifiers, job IDs, prompt versions, schema versions, model or provider names, raw errors, or internal dependency names in the caregiver-facing experience.

23. Respect evidence permissions in the normalized presentation. A user without sensitive-evidence access sees the finding and a truthful restricted-evidence label, not the underlying patient record content.

24. Keep the eligibility boundary in a compact page-level notice and in exported output. Avoid repeating the full disclaimer inside every card.

25. Provide search by title and NCT identifier plus recruiting-state, country or location, phase, and criterion-state filters. Criterion-state filtering must distinguish no known conflicts, unresolved criteria, and Verified Conflicts.

26. Apply filters before pagination. Preserve deterministic ordering, total result count, active-filter state, and next-page behavior.

27. Keep shortlist selection and export actions. Selection is keyed by stable candidate identity and survives filtering, inline expansion, and secondary detail navigation during the page session.

28. Use a focused secondary detail surface for study description, objectives, sponsor, interventions, recruiting sites, contacts, travel information, and registry metadata. Use a side panel at desktop widths and full-screen navigation on mobile.

29. Keep Relevance Score, patient-specific reasoning, Criterion Findings, Verified Conflicts, and unknowns on the primary card. The secondary detail surface cannot be required to understand why a trial appears.

30. Represent audience differences as capabilities. Clinical content, source ordering, and Criterion Findings remain invariant; rerun, export, shortlist, sensitive-evidence, and review actions are enabled only when authorized.

31. Render one compact execution-status banner above the result list. Supported visible states are Waiting, Running, Retrying, Complete, and Needs attention, with attempt count shown only while retrying.

32. During rerun, keep the last completed result visible and label it as based on an earlier Patient Snapshot. Do not combine candidates or findings from different snapshots.

33. Replace the prior result atomically only when the new result is complete and presentation-valid. A failed or retrying run does not erase the prior completed result.

34. When a terminal run fails and no prior valid result exists, show one condition-specific explanation and one safe next action. Do not show synthetic percentages, raw errors, or indefinite queued messaging.

35. Render a Legacy Assessment only when no canonical current assessment is available for the selected result. Label it historical and non-comparable, preserve its original persisted score only when the legacy artifact supplies it, and offer a current reassessment when permitted.

36. Do not combine Legacy Assessment scores, criteria, or evidence with canonical assessment fields. Missing legacy fields remain unavailable rather than being inferred.

37. Reuse the existing presentation and candidate-browsing services where their semantics already match the spec. Extend presentation-only contracts narrowly where the shared experience needs explicit score availability, snapshot metadata, evidence labels, or capabilities.

38. Reuse the existing export builders as the source for PDF, print, email-safe text, copied shortlist, and CSV, but align their hierarchy and labels with the shared normalized presentation.

39. Preserve spreadsheet formula protection in CSV and copied tabular content.

40. Put all new patient-facing strings into the established locale contract. English is the source contract; every supported locale must have type-complete keys or an intentional governed fallback before release.

41. Use semantic headings, list structure, articles, disclosure controls, status regions, and labeled form controls. State is never communicated by color alone.

42. Meet the existing Polaris interaction requirements: visible focus, 44-pixel touch targets, light and dark contrast, RTL layout, reduced motion, safe-area handling, and no horizontal page scroll at 320 pixels.

43. Use restrained clinical color and minimal nested cards. The Relevance Score, trial title, and evidence status establish hierarchy; decorative dashboards and large generic hero panels are excluded.

44. Maintain print-safe page breaks so a candidate header is not separated from its reasoning and criterion summary.

45. Release behind the existing clinical-trial presentation activation boundary or a narrowly scoped frontend flag. Staging acceptance precedes production approval; production activation is never automatic.

## Testing Decisions

1. The primary acceptance seam is the shared Clinical Trial Results Experience rendered from the normalized presentation model. Tests assert user-visible behavior and permitted actions, not component internals, CSS class names, adapter branches, or implementation-specific state variables.

2. Use canonical, legacy, current, stale, rerunning, failed, partial, and score-unavailable fixtures at the shared experience seam.

3. Assert that the rendered page contains one ranked result experience and does not contain the generic Overview, Questions and actions, or Evidence and sources navigation.

4. Assert that no therapy-category headings or model-generated decision filter appear.

5. Assert stable canonical order and descending persisted Relevance Score order for legacy score-bearing results.

6. Assert that a persisted score renders as “Relevance Score N/100,” never as a percentage or eligibility probability.

7. Assert that a canonical result without a persisted score shows the explicit unavailable label and is not assigned a synthetic value.

8. Assert patient-specific reasoning, important concerns, unresolved information, and the screening-only boundary.

9. Assert separate inclusion and exclusion headings, visible counts, and inline disclosure of complete Criterion Findings.

10. Assert the safety interpretation of Met exclusion criteria and Not met inclusion criteria.

11. Assert that Unknown remains Unknown, identifies missing evidence, and never produces reassuring language.

12. Assert that patient evidence and registry criterion text remain attached to the correct finding after filtering, pagination, and expansion.

13. Assert that restricted evidence is not rendered for audiences without permission while the underlying finding remains unchanged.

14. Assert search, recruiting status, location, phase, and criterion-state filters over the complete candidate set before pagination.

15. Assert shortlist identity and selection persistence across filtering, expansion, and detail navigation.

16. Assert desktop and mobile detail triggers expose the same secondary information contract, without moving essential ranking or criteria off the card.

17. Assert patient, caregiver, managed-patient, and support presentations preserve identical clinical content while exposing only permitted actions.

18. Assert rerunning and retrying states keep the last completed result visible with its earlier Patient Snapshot label.

19. Assert successful completion replaces the prior result as one atomic presentation and never mixes snapshots.

20. Assert terminal failure preserves a prior valid result or shows one concise failure action when none exists.

21. Assert Legacy Assessments are historical, non-comparable, and do not receive fabricated canonical fields.

22. Assert assessment deep links and all three route families render the shared experience rather than separate presentation implementations.

23. Extend the existing assessment-to-presentation tests to cover normalized score availability, snapshot metadata, invariant clinical content, and capability differences.

24. Extend existing Trial Candidate Assessment view tests for semantic headings, criterion disclosures, freshness, evidence, contacts, and source warnings.

25. Extend existing clinical-trial trust UI tests for heuristic-score wording, eligibility boundaries, missing-information handling, and exclusion-criterion interpretation.

26. Extend existing trial page utility and clinical-trial service tests for the approved filters, stable ordering, deduplication, shortlist content, and CSV formula protection.

27. Extend existing route-access tests to prove patient scope, managed-patient permissions, support read-only behavior, and no cross-patient leakage.

28. Extend existing presentation-to-export tests so PDF, print, email, copied shortlist, and CSV retain the same ranking, reasoning, criteria, warnings, dates, and source identity.

29. Add accessibility assertions for names, roles, heading order, status announcements, disclosure state, keyboard activation, and non-color status text.

30. Do not use broad snapshots as the principal regression proof. Prefer role and text assertions that express the approved clinical and interaction contract.

31. Perform browser QA at 320, 375, 768, 1024, and wide desktop widths in light, dark, and RTL modes. Cover no-result, completed, expanded criteria, open details, filtered, rerunning, retrying, failed, stale-snapshot, score-unavailable, and Legacy Assessment states.

32. Perform print-preview and generated-PDF QA to verify page breaks, hierarchy, links, warnings, and the absence of application chrome.

33. Run focused trial presentation, route, service, export, and accessibility suites, followed by the repository lint, test, build, D1-write, typecheck, and migration gates required by the repository.

## Out of Scope

- Changing candidate discovery, ClinicalTrials.gov retrieval, query planning,
  matching, model prompts, schema-repair behavior, scoring, Review Tier
  assignment, Candidate Ranking, or Review Portfolio policy.
- Creating a numeric Relevance Score for canonical assessments that do not
  persist one.
- Changing worker retry budgets, queues, payment reservations, orchestration,
  D1 schemas, or migrations.
- Classifying or grouping results into targeted therapy, immunotherapy, cell
  therapy, or other inferred therapy categories.
- Confirming eligibility, predicting enrollment, recommending treatment, or
  replacing review by the responsible trial site and qualified care team.
- Redesigning guideline, second-opinion, molecular tumor board, deep-search, or
  other analysis-report pages.
- Changing the clinical meaning of existing immutable Trial Candidate
  Assessments or Legacy Assessments.
- Automatically activating the redesign in production.

## Further Notes

- The approved public term is Relevance Score. “Matching score,” “eligibility
  score,” and “chance of eligibility” must not appear as equivalent terms.
- The current canonical assessment presentation intentionally carries Review
  Tiers and ordering factors rather than a numeric score. This specification
  preserves that contract and requires an honest score-unavailable state
  instead of synthesizing a number.
- The existing production Worker deployment predates the generic report
  workspace now used in staging and is the behavioral reference for ranking,
  reasoning, and criterion clarity, not a source to copy wholesale.
- The broader Oncology Trial Candidate Assessment Wayfinder continues to own
  clinical-governance, ranking-policy, validation, and activation decisions.
  This specification owns only the focused frontend presentation redesign.
- The implementation must preserve current historical reports and deep links.
  A rollback disables the new presentation path without rewriting stored
  assessments or trial-matching rows.
