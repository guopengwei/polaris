# Polaris Design Tokens Audit

_Last updated: 2025-02-19_

This document captures the current front-end tokens (color, typography, spacing, motion) in the React Router build and notes deltas required to match the legacy Polaris experience. Use this as the working agreement for Phase&nbsp;1 implementation.

## Color System

| Token | Current value (light) | Notes | Phase&nbsp;1 adjustments |
| --- | --- | --- | --- |
| `--background` | `oklch(1 0 0)` | True white background; can cause glare in low-light/hospital settings. | Introduce soft mist base (`oklch(~0.97 0.01 260)`) and reserve pure white for cards. |
| `--foreground` | `oklch(0.141 0.005 285.823)` | Very dark indigo; good contrast. | Keep. Consider slight warmth for patient stories. |
| `--primary` | `oklch(0.623 0.214 259.815)` | Saturated indigo (≈#5b5bd6). Matches Polaris heritage. | Retain hue, add tonal scale (`primary-50` → `primary-900`) for gradients. |
| `--secondary` / `--accent` | `oklch(0.967 0.001 286.375)` | Near-white gray; blends with background. | Define a teal uplift accent for successes and onboarding cards. |
| `--muted-foreground` | `oklch(0.552 0.016 285.938)` | Mid-gray suited to text-sm. | Increase contrast slightly (target ≥ 4.5:1 against cards). |
| `--destructive` | `oklch(0.577 0.245 27.325)` | Warm red; accessible at small sizes. | Keep. Add `--destructive-soft` for warning banners. |
| Sidebar palette | Mirrored from primary tokens. | Works for desktop, but sheet variant needs elevation tokens. | Add overlay tint + blur to match mobile drawer spec. |

### Additional findings
- No codified semantic palette for “hopeful” positive surfaces (teal/emerald) used in the legacy assistant and trials views.
- Charts rely on five preset OKLCH hues; add guideline for higher data-dimension scenarios (≥7 colors) once analytics views ship.

## Typography

| Style | Current token | Usage | Delta |
| --- | --- | --- | --- |
| Base font | `--font-sans = Geist`, body `text-sm` (14px) | Applied globally in `app/styles/app.css`. | Increase base body to `text-base` (16px). Provide `text-lg` defaults for long-form content. |
| Headings | Utility-driven (`text-2xl`, `text-xl`) | Individual components set sizes with Tailwind utilities. | Establish semantic scale (`display`, `headline`, `title`, `body`, `caption`) for consistent responsive typography. |
| Line-height | Tailwind defaults (1.5 for `text-sm`). | Acceptable in cards but tight for onboarding copy. | Add `leading-relaxed` default for paragraphs inside patient storytelling views. |
| Font weight | Mix of `font-semibold` for headings. | Aligns with old Polaris emphasis patterns. | Document recommended pairings (e.g., `title` = `semibold`, `body` = `medium`). |

## Spacing & Layout

- Tailwind default spacing scale (`0.25rem` increments) drives layout. Most patient views use `gap-6`/`py-6`; cards use `p-4`.
- No global tokens for max content width; dashboard container clamps to `max-w-5xl`.
- Negative space around hero strips is tighter than legacy Polaris, which targeted 24–32 px vertical rhythm.

**Phase 1 actions**
1. Define spacing tokens (`space-100` = 4px, `space-200` = 8px, …) as CSS custom properties for cross-framework parity.
2. Increase dashboard vertical padding (`py-8`) and card internal spacing to support larger typography.
3. Set responsive gutters: 16px on mobile (<600px), 24px on tablet, 32px on desktop.

## Motion & Interaction

Existing patterns live in `app/lib/motion/patterns.ts`:
- `fadeInUp`, `fadeIn`, `blurFade` – triggered on view with 0.5‑0.7 s easing.
- `hoverLift`, `subtleFloat` – emphasize cards and background illustrations.

**Gaps**
- No global motion tokens (duration, easing) or reduced-motion strategy beyond component checks.
- Legacy Polaris used 240–320 ms transitions for UI affordances and stored them in a token registry.

**Phase 1 plan**
1. Codify motion tokens (`--motion-duration-sm`, `--motion-ease-standard`) and refactor helper functions to consume them.
2. Add `prefers-reduced-motion` guards to animation utilities and provide non-animated fallbacks.

## Accessibility Checks

- Primary vs. background contrast: 4.5+:1 (pass).
- Muted text on tinted cards drops to ~3.7:1 (needs improvement).
- Focus ring uses `outline-ring/50`; add complementary inner ring for WCAG 2.2.

## Next Steps

- Update design token source of truth (`app/styles/app.css`) after Phase 1 implementation.
- Sync tokens with Cloudflare Workers UI (bindings for color + typography) to avoid divergence.
- Regenerate component documentation once typography/spacing tokens are in place.
