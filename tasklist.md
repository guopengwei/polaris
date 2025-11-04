# Polaris Frontend Improvement Roadmap

Status codes use GitHub-style checkboxes. Update entries as work lands in PRs.

## Phase 1 · Foundation & UX Parity
- [x] Audit current tokens, typography, spacing, and motion; document deltas vs. new system in `docs/ux/design-tokens.md`.
- [x] Introduce responsive shell (`app/routes/dashboard/layout.tsx`, `app/components/patient/layout/sidebar.tsx`) with drawer + keyboard support for sub-600px widths.
- [x] Refine header/breadcrumb stack (`app/components/patient/layout/header.tsx`) to surface assistant status, quick actions, and caregiver switch.
- [x] Implement starter empty/coach states across overview panels (documents, timeline, biomarkers, self-reports) to guide first-time users.
- [x] Capture QA notes and acceptance criteria for Phase 1 in `docs/qa/frontend-phase1.md`.

## Phase 2 · Document Intelligence Enhancements
- [x] Embed inline document viewer + revision history inside document detail (`app/routes/dashboard/documents.$documentId.tsx`) with optimistic edits.
- [x] Surface entity chips, relationships, and filters (diagnoses, meds, biomarkers) above insights table.
- [x] Add ingestion controls: manual retry, priority override, and cache status indicators wired to `documentProcessingJobs`.
- [x] Create compliance/audit log export (CSV) from detail view with download button (PDF follow-up tracked separately).
- [x] Extend Vitest coverage for document flows in `tests/documents/*.test.ts`.

## Phase 3 · Patient Insights & Data Entry
- [x] Ship biomarker trend charts (line/spark views) with threshold badges in `app/routes/dashboard/biomarkers.tsx`.
- [x] Provide inline biomarker and self-report entry modals with validation + toast feedback.
- [x] Upgrade timeline route with grouping, filtering, and print/export itinerary.
- [x] Add assistant-generated summaries per panel via reusable `AssistantSummaryCard`.
- [x] Write integration smoke tests spanning biomarker alerts and self-report filters.

## Phase 4 · Advanced Assistants & Research Tools
- [x] Deliver AI assistant workspace (chat thread list, prompt suggestions, streaming markdown) under `app/routes/dashboard/assistant`.
- [x] Build clinical trial discovery wizard with eligibility scoring, location filters, and shareable summaries.
- [x] Implement NCCN guideline comparison page with compliance scorecards and patient education tiles.
- [x] Redesign data contribution marketplace (consent cockpit, payout tracking, transparency timeline) and hook into payments queue.
- [x] Introduce secure share rooms for caregivers/clinicians with role management UI.

## Phase 5 · QA, Accessibility, and Launch Support
- [ ] Complete WCAG 2.2 AA accessibility audit; track remediation tasks in `docs/qa/a11y-report.md`.
- [ ] Run responsive regression suite across breakpoints (mobile, tablet, desktop) and log findings.
- [ ] Add end-to-end happy-path smoke covering assistant chat, trial search, NCCN review, and consent flows.
- [x] Extend share rooms & marketplace flows with dashboard-level integration coverage.
- [ ] Coordinate launch comms, changelog, and caregiver onboarding resources in `docs/operations/frontend-launch.md`.
- [ ] Define telemetry dashboards for feature adoption (assistant sessions, trial saves, consent conversions) with analytics team.
