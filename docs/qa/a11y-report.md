# Polaris Dashboard · Accessibility Audit (WCAG 2.2 AA)

_Last updated: 2025-02-23_

## Scope & Method
- Focused review of recently delivered Phase 4 routes:
  - `/dashboard/caregivers`
  - `/dashboard/data-marketplace`
- Inspection performed via JSX review + manual reasoning (no automated tooling run yet).
- Assistive tech spot-checks, keyboard traps, and broader dashboard flows remain **outstanding**.

## Summary
- ✅ No blocking keyboard traps or focus-loss risks detected in the audited screens.
- ⚠️ Selection widgets rely solely on visual cues; screen-reader state announcements need work.
- ⚠️ Data-heavy cards render as plain `<div>` blocks; structural semantics (tables / lists) should be introduced for assistive tech.

## Findings & Remediation

| ID | Route | Issue | WCAG Ref | Severity | Status | Recommended Fix |
| --- | --- | --- | --- | --- | --- | --- |
| A11Y-001 | `/dashboard/caregivers` | Support-team view toggle buttons lacked programmatic selection state; screen readers could not tell which role was active. | 1.3.1 Info and Relationships / 4.1.2 Name, Role, Value | Medium | ✅ Resolved | Toggle now lives inside a labelled group, exposes `aria-pressed`, and describes the member summary. |
| A11Y-002 | `/dashboard/data-marketplace` | Campaign cards mirror the share-room issue—no ARIA state to announce the selected campaign. | 1.3.1 / 4.1.2 | Medium | ✅ Resolved | Campaign list now behaves like a tablist: each entry is a `role="tab"` tied to the consent panel. |
| A11Y-003 | `/dashboard/data-marketplace` | Payment batches and reward ledger entries are rendered with generic `<div>`s, making relationships between labels/values unclear to screen readers. | 1.3.1 Info and Relationships | Medium | ✅ Resolved | Reward ledger, exports, and payment batches are rendered as semantic tables with captions and scopes. |
| A11Y-004 | `/dashboard/caregivers` | Toast-only confirmations (`Invitation sent`, `Access updated`) are not surfaced through an assertive live region, so AT users may miss feedback. | 4.1.3 Status Messages | Low | ✅ Resolved | Added a visually hidden `aria-live="assertive"` region that mirrors toast messages for AT users. |
| A11Y-005 | `/dashboard/biomarkers` | Success/error states rely on visual toasts only; screen readers receive no announcement after form submission. | 4.1.3 Status Messages | Low | ✅ Resolved | Added a persistent `aria-live="assertive"` region in the entry dialog to surface the latest toast message. |
| A11Y-006 | `/dashboard/self-reports` | Same toast-only pattern as biomarkers, leaving assistive tech users unaware of submission status. | 4.1.3 Status Messages | Low | ✅ Resolved | Mirrored the biomarker fix by wiring dialog fetcher responses to a live region. |
| A11Y-007 | `/dashboard/timeline` | Event filter select lacks an accessible label, forcing screen readers to announce it as “button” without context. | 3.3.2 Labels or Instructions | Medium | ✅ Resolved | Added an offscreen `<Label>` + `id` linkage so the filter announces “Filter timeline events”. |

## Pending Work
- Run axe DevTools (Chrome + Firefox) on dashboard layout, record violations.
- Keyboard walkthrough on mobile shell (sidebar drawer + support team invite sheet).
- Expand audit to Phase 3 insights (biomarkers, self-reports) and assistant workspace.
- Validate color-contrast tokens with updated theme swatches (`docs/ux/design-tokens.md`).

### Phase 3 & 4 Route Audit Plan

| Route | Interaction Hotspots | Planned Checks |
| --- | --- | --- |
| `/dashboard/biomarkers` | Inline chart tooltips, entry modal, toast feedback | Axe scan (desktop + md), keyboard entry modal traversal, ensure chart summaries expose textual equivalents |
| `/dashboard/self-reports` | Filter chips, self-report modal, assistant summaries | Axe scan, Tab/Shift+Tab order through filters + modal, verify aria-live on assistant cards |
| `/dashboard/timeline` | Grouping dropdowns, print/export sheet, sticky headers | Axe scan, keyboard navigation through filter controls, ensure export modal trap + focus return |
| `/dashboard/assistant` | Streaming transcript, prompt suggestions, attachments | Axe scan, verify live region for streaming updates, keyboard-only chat send/stop actions |
| `/dashboard/trials` | Eligibility wizard steps, location filters, share summary CTA | Axe scan per step, keyboard walkthrough of next/back flow, confirm form fields have labels/hints |
| `/dashboard/guidelines` | Scorecards, accordion comparisons, patient education tiles | Axe scan, ensure accordion buttons expose `aria-expanded`, keyboard navigation through summary cards |

> After each route audit: capture findings in this doc (new A11Y IDs) and log issues/tasks in the Phase 5 board. Document any deviations or tooling anomalies (e.g., chart libraries requiring skip links).

## Tracking
- Log issue IDs above in the Phase 5 project board.
- Update status + resolution details here as fixes land.***
