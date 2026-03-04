# TDD: Patient-Friendly AI Result Layout (Progressive Disclosure)

| Status        | Implemented |
| :---          | :--- |
| **Author(s)** | Codex |
| **Created**   | 2026-01-19 |
| **Updated**   | 2026-02-13 |

## 1. Introduction
Patients and family members reported that AI-heavy pages felt overly
professional/clinical and were hard to use. The same core information was also
presented inconsistently across features (Guidelines, Second Opinion, Research,
Molecular Tumor Board), increasing cognitive load.

This design standardizes a "simple by default" layout that keeps clinical
detail available without forcing it as the first experience.

**2026-02-11 Update**: Refined the layout to remove internal scrolling within
report cards (full-height expansion) and simplified the experience to show only
the latest report by default. Redesigned the clinical view to use a horizontal 
sticky navigation bar instead of a sidebar, ensuring a stable, non-aggressive 
URL state that only updates on explicit user clicks.

### 1.1 Goals
* Make AI results easy to scan in under 30 seconds (what it says, what to do).
* Use progressive disclosure: patient summary first, clinical details on demand.
* Standardize confidence + data-quality messaging without implying certainty.
* Keep the approach reusable across AI report surfaces.
* **Full readability**: Allow reports to expand to their full content height instead of being confined to a small scrollable window.
* **Simplified history**: Transition to a "Latest-First" view where the primary focus is always on the most recent findings.

### 1.2 Non-Goals
* Rewriting workers/prompts or changing the medical logic.
* Enforcing a strict reading-level target in one pass.
* Collecting free-text feedback (PHI risk) as part of the base UI pattern.

## 2. Proposed Solution
Adopt a consistent UI structure for report-like AI outputs:

1) "About these results" (data freshness + inputs used + missing info + caveat)
2) "In plain words" summary + next steps + questions
3) "Clinical details" (tabs/sections) behind an explicit toggle

## 3. Detailed Design

### 3.1 Shared UI building blocks
* `ReportViewModeToggle` (`simple` <-> `clinical`)
  * `app/components/patient/report-view-mode-toggle.tsx`
  * i18n: `common.reportViewMode.*`
* `AiDataQualityCard` ("About these results")
  * `app/components/patient/ai-data-quality-card.tsx`
  * i18n: `common.aiDataQuality.*`
  * Inputs are optional per feature (documents used, sources, missing info,
    confidence badge, newer-data warning).

### 3.2 Page-level implementations
Each AI surface uses the shared layout and reuses existing detailed tabs.

*   **Targeted Polling**: AI-heavy pages use `useTargetedPolling` to listen for state changes from lightweight `/api/poll/*` endpoints, triggering revalidation only when a status "signature" change is detected. This mechanism is used by Documents, Guidelines, Second Opinion, Trials, and Explore pages.

* Guidelines
  * Summary first: `GuidelinePatientOverview`
  * View toggle + data-quality: `app/routes/dashboard/guidelines.tsx`
* Second Opinion
  * Summary first: `SecondOpinionPatientOverview`
  * View toggle + data-quality (includes confidence + diagnostic quality note):
    `app/routes/dashboard/second-opinion.tsx`
* Research (Deep Search)
  * Tabs: Answer / Sources / Details
  * View toggle maps to Answer vs Details
  * Data-quality includes citations count + patient snapshot metadata:
    `app/components/patient/deep-search/ReportViewer.tsx`
* Molecular Tumor Board
  * Summary first: `MolecularTumorBoardPatientOverview`
  * Data-quality shows whether newer source docs are available:
    `app/routes/dashboard/molecular-tumor-board.tsx`
* Document Detail
  * Simplified layout: Focuses on Summary and Full Text.
  * Secondary panels: Relegates metadata, entities, and job history to a separate "Info" panel to maintain focus. Legacy "Quick Take" branding and "Highlights" have been removed in favor of a unified "Summary" view. Surfaces **Clinical Implications** directly in the primary summary tab.
  * Updated: `app/routes/dashboard/documents.$documentId.tsx`

### 3.3 Data model / metadata sources
No new data model required for the layout; the UI consumes existing metadata:
* Patient snapshot document counts: `patient_context_snapshots.documentCount`
* "Newer data available" signals:
  * Guidelines/Second Opinion: compare `analysis.contextHash` vs latest snapshot
  * Deep Search: compare snapshot timestamps (computed server-side)
  * Tumor Board: compare selected task source document IDs vs latest detected

## 4. Considerations

### 4.1 Security
* Avoid PHI in logs and analytics payloads.
* Copy avoids implying medical certainty.
* Caveat copy is always visible within `AiDataQualityCard`.

### 4.2 Performance
* Shared components are small and reused to avoid duplication.
* No additional network calls required for the default patient view.

## 5. Migration Strategy
* Roll out iteratively per page; ensure feature remains usable if a user jumps
  directly to a clinical/details route.
* Keep "clinical details" available and printable for advanced users.

## 6. Alternatives Considered
* Generate a separate simplified report via an additional LLM call ("Explain
  this simply" as generation). Rejected for now due to cost and safety concerns.

