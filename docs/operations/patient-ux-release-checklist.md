# Patient UX Release Checklist (No PHI)

Use this checklist when shipping patient-facing UX changes.

## Accessibility
- Touch targets: all interactive elements (buttons, links, nav items) meet the 44px minimum target size on mobile.
- Keyboard-only: can reach sidebar items, bottom nav items, and "Explore" cards.
- Visible focus: focus rings appear on all interactive elements.
- Icon-only buttons: have `aria-label` or an `.sr-only` label (copy/print/etc).
- Headings: each page has one `h1` and uses `h2/h3` for sections.
- Reduced motion: animations stop with `prefers-reduced-motion: reduce`.
- Color contrast: verify AA+ in light and dark mode.

## Mobile / Breakpoints
- Small phone (~360px): primary CTA is above the fold on Home.
- Large phone / tablet: grids do not overflow; text wraps without clipping.
- Sidebar: mobile sidebar auto-closes when navigation starts and provides touch feedback (ripple/scale).
- Bottom nav: does not cover content (page container includes bottom padding).
- Large text: no layout breakage; buttons remain tappable and readable.

## Data Safety (PHI) & Correctness
- No free-text feedback fields on patient surfaces.
- **Document extraction**: AI models are instructed to redact PHI (names, addresses, etc.) during extraction while preserving clinical accuracy.
- Analytics/feedback payloads contain no patient identifiers, document IDs, or clinical content.
- Logs do not include prompts, report excerpts, or user-entered questions.
- **Date correctness**: date-only values (self-reports, lab results, report dates) are parsed as local dates to avoid timezone shifts. Updating a document date correctly cascades to associated findings.

## Performance
- `pnpm build` completes without warnings/regressions.
- Avoid loading large report details by default; keep details behind toggles.
- Keep new UI components small and shared (no duplicated heavy render logic).

## Rollout / Rollback
- Confirm route reachability (even if hidden from nav).
- Confirm patient-only routes redirect non-patient roles.
- If a feature flag is added: verify flag off restores prior UX.

