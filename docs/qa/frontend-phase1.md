# Frontend Phase 1 · QA & Acceptance Criteria

_Last updated: 2025-02-19_

## Scope
Phase 1 covers the design-token audit, responsive dashboard shell, revised patient header, and the first wave of coach states across overview panels. This document tracks test coverage and acceptance criteria prior to merging.

## Acceptance Criteria

### 1. Design Token Audit
- [ ] `docs/ux/design-tokens.md` lists current tokens and proposed deltas for color, typography, spacing, and motion.
- [ ] Product/design sign-off recorded in issue/PR comment referencing the doc.

### 2. Responsive Shell
- [ ] Sidebar renders as a drawer (sheet) below 600 px and respects the `Ctrl/Cmd + B` shortcut.
- [ ] Sidebar drawer traps focus when open and closes on `Esc`.
- [ ] Main content area maintains 16 px gutters on mobile, 24 px on tablet (≥640 px), 32 px on desktop (≥1024 px).

### 3. Patient Header Enhancements
- [ ] Care mode toggle exposes “Patient view” / “Caregiver view”, with ARIA `aria-pressed` updates and keyboard support.
- [ ] Quick actions row surfaces “Upload document”, “Review timeline”, and “Invite caregiver” links with hover/focus states.
- [ ] Assistant glance chip displays active/inactive status, last session timestamp (when present), and weekly prompt/response counts.

### 4. Coach States on Overview Panels
- [ ] Documents panel shows new coaching copy + CTA when the list is empty.
- [ ] Timeline panel surfaces action card guidance when no events exist.
- [ ] Biomarkers panel warns about providing baseline labs before data is captured.
- [ ] Self-reports panel nudges the patient to add a note and highlights caregiver tagging.

## Test Matrix

| Scenario | Viewport | Steps | Expected |
| --- | --- | --- | --- |
| Sidebar drawer | 390 px | Open dashboard, trigger `SidebarTrigger`, navigate via keyboard | Focus trapped inside sheet; `Esc` closes; drawer covers viewport width 288 px |
| Care mode toggle | 1024 px | Toggle modes via mouse + keyboard | Visual state updates; no duplicate navigation, toggle accessible via Tab |
| Quick action links | 1280 px | Activate each quick action | Navigates to expected route with `prefetch="intent"` triggered (check network panel) |
| Empty documents state | 1440 px | Seed DB with zero documents | Coach state copy and CTA appear; AiTip badge renders |
| Empty timeline state | 768 px | Remove timeline rows | Workspace action card visible; CTA navigates to `/dashboard/timeline` |
| Accessibility audit | 1280 px | Run axe DevTools on dashboard | No new violations (WCAG 2.2 AA baseline) |

## Outstanding Questions
- Should the care mode toggle persist per user profile or remain a local preference? (Product decision)
- Do we expose quick action analytics (e.g., `assistant_quick_action_click`) in the metrics plan?

## Sign-off Checklist
- [ ] Manual regression on Chrome (desktop + responsive), Safari (iPad), Firefox (desktop).
- [ ] Lint + typecheck (`pnpm lint`) pass locally.
- [ ] PR description references this QA doc and links to captured screenshots.
