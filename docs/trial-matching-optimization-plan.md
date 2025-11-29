# Trial Matching Optimization Plan

## Objective
Improve the precision and recall of the LLM-based clinical trial matching system (`@workers/trial-matcher`). The current system uses a heuristic search followed by an LLM assessment. We aim to maximize the leverage of the LLM's reasoning capabilities while optimizing the search phase.

## Previous State (Before Changes)
- **Model**: `gemini-2.0-flash` / `gemini-2.5-flash` (smaller context windows).
- **Context Limitations**: Code artificially truncated patient summary (3000-4000 chars) and eligibility criteria (2000 chars). This discarded 90%+ of the available context window, potentially missing key eligibility details.
- **Extraction**: Search term extraction was literal and didn't leverage synonyms or MeSH terms, leading to "missed" trials in the keyword-based API search.
- **Assessment**: The prompt was "Conservative" and unstructured. It risked being too cautious ("Potential Fit") rather than performing a rigorous inclusion/exclusion analysis.
- **Heuristics**: `scoreTrial` used simple keyword weighting which might filter out good trials before they reach the LLM.

## New State (After Changes)
- **Model**: `gemini-3-pro-preview` (High reasoning capability, 1M token context).
- **Context Handling**: Raised limits to 50k chars (patient) / 25k chars (criteria) with warning logs if exceeded.
- **Extraction**: Now requests `conditionKeywords` for synonyms and MeSH terms.
- **Assessment**: Structured chain-of-thought prompt with inclusion/exclusion analysis.
- **Heuristics**: Increased biomarker (10) and mutation (15) weights; reduced "unknown" status penalty (-2).

## Proposed Optimization Strategy

### Phase 1: Deep Reasoning & Context (Immediate Impact)
*Focus: Make the LLM assessment smarter and more informed.*

1.  **Remove Context Truncation**:
    -   **Action**: Remove `.substring(0, ...)` calls in `engine.ts`.
    -   **Why**: `gemini-3-pro-preview` has a massive context window. We should pass the full patient summary and full eligibility criteria to ensure accurate matching.

2.  **Chain-of-Thought (CoT) Assessment**:
    -   **Action**: Rewrite `assessEligibility` prompt to require a structured "thinking" process.
    -   **Structure**:
        1.  `inclusion_analysis`: List satisfied/unsatisfied criteria.
        2.  `exclusion_analysis`: List triggered exclusion criteria.
        3.  `verdict`: Final decision based on the above.
    -   **Why**: Prevents "lazy" guesses and forces the model to justify the match against specific lines in the criteria.

3.  **Enhanced Search Term Extraction**:
    -   **Action**: Update `extractSearchTerms` to request `synonyms` and `alternative_conditions`.
    -   **Why**: A patient with "Glioblastoma" should also match trials for "Brain Tumor" or "GBM".

### Phase 2: Search & Heuristic Tuning (Secondary)
*Focus: Feed better candidates to the LLM.*

1.  **Query Expansion**:
    -   **Action**: Update `buildSearchQueries` to utilize the new `synonyms` from Phase 1.
    -   **Constraint**: Respect `MAX_QUERY_PLANS` but prioritize high-value synonyms.

2.  **Heuristic Refinement**:
    -   **Action**: Adjust `scoreTrial` weights.
    -   **Detail**: Reduce penalty for "Unknown" status if likely valid. Increase weight for "Biomarker" matches as they are highly specific.

## Execution Plan
1.  **Approve Plan**: Confirm this roadmap.
2.  **Implement Phase 1**: Modify `engine.ts` for context and prompts.
3.  **Verification**: Run `vitest` tests for trial matcher.
