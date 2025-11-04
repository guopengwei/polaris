# Polaris Frontdoor Design Principles

_Last updated: 2025-02-14_

## Voice & Tone
- Lead with patient agency. Copy should reassure patients they own their data and can invite caregivers on their terms.
- Balance hope with clarity. Celebrate progress while clearly explaining next steps or actions.
- Avoid clinical overload on first read. Offer plain-language summaries first, then invite clinical deep dives.

## Caregiver Support
- Every primary task should surface an obvious way to loop in caregivers (share, invite, or notify).
- Provide role-aware toggles (patient ↔ caregiver) so the UI adapts without duplicating routes.
- Highlight ways caregivers can help—e.g., “Share briefing,” “Review flagged labs”—directly in action cards.

## Interaction & Motion
- Use subtle motion to guide attention (fade/slide in hero metrics, lift cards on hover). Motions should never block interactions.
- Respect reduced-motion preferences by relying on opacity/scale transitions and disabling parallax or continuous animations.

## Workspace Patterns
- Each Understand/Track view should start with a hero strip (headline, description, key stats) and a consistent view toggle.
- Action cards must include clear CTAs that map to real navigation flows (care circle, notes, timeline, assistant).
- Guided mode delivers empathetic summaries; Clinical mode exposes structured data, provenance, and filters.

## Accessibility
- Provide accessible labels for status badges, toggles, and action cards.
- Maintain high-contrast text on tinted backgrounds (aim for AA+).
- Ensure every CTA is reachable with keyboard navigation and announces its role (“Manage care circle” etc.).
