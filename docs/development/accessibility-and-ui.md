# Accessibility and UI contracts

Polaris keeps the existing Geist typography, Lucide iconography, spacing, card,
and primary-button language. New UI must preserve these system-level contracts
rather than solving accessibility route by route.

## Document structure

- Every document has exactly one `<main id="app-main-content" tabindex="-1">`.
- The root skip link targets and focuses that main landmark.
- Embedded workspaces, conversations, and report regions use `section` or
  `div`, not a second main landmark.
- Every page has one `h1`. Child routes inside a patient workspace start their
  content hierarchy at `h2` because the workspace shell owns the page heading.
- Page title, breadcrumb, visible heading, and canonical route must describe
  the same destination.
- Patient-workspace child route presentation is centralized in
  `app/lib/patient-workspace-presentation.ts`; add new segments there before
  wiring route-specific labels.

Authenticated pathname navigation commits the new route content immediately;
the transition wrapper never holds the old child tree while a timer expires.
After a pathname change, the shell focuses `#app-main-content` without
scrolling and announces the localized `document.title` through a polite,
atomic live region. Initial render, hash-only changes, query-only changes, and
same-page form submissions do not move focus.

## Interaction

- Primary touch targets are at least 44 by 44 CSS pixels on touch layouts.
- Every action is keyboard complete and exposes a visible focus indicator.
- Dialogs trap focus while open, restore focus to the trigger, label their
  title and description, and show validation inline.
- Browser `confirm` and `prompt` are prohibited. Use the shared dialog
  components.
- Clinical corrections capture a structured reason, corrected evidence,
  replacement state, and prior-event reference.
- Custom tabs implement one tab stop, arrow-key movement, Home/End behavior,
  `aria-selected`, and controlled panels.
- FAQ disclosures use native or equivalent semantic disclosure behavior with
  `aria-expanded` and `aria-controls`; search and category filters include a
  no-results recovery and contact escalation.
- Loading actions prevent duplicate submission and retain inline success or
  error state without a full-page reload when progressive enhancement permits.

## Color, themes, motion, and direction

- Normal text requires at least 4.5:1 contrast; large text and UI graphics
  require at least 3:1 in light and dark themes.
- `text-primary` is reserved for contexts where the primary token meets the
  target. Text links use the separate accessible link/accent token.
- Do not encode clinical or operational state by color alone.
- Motion responds to `prefers-reduced-motion`; essential state changes remain
  understandable without animation.
- Page-entry animation is applied to the newly committed content and is absent
  when reduced motion is requested. Contextual anchor scrolling uses automatic
  rather than smooth behavior under the same preference.
- Authenticated, report, messaging, and settings surfaces use logical inline
  spacing, positioning, and borders. Arabic must render RTL without horizontal
  overflow at every supported viewport.

## Localization and terminology

When root loader data is unavailable, the root progress indicator and error
boundary use a small English emergency copy set so the original error and
recovery link remain visible. They do not import the full locale bundle into
the client shell. Loaded dictionaries continue to supply localized error copy.

All visible copy is present in every locale listed by `app/lib/i18n/config.ts`.
English-only interim UI is not accepted. Preserve internal identifiers when
compatibility requires them, but user-facing trial language follows the domain
glossary:

- Trial Candidate;
- Trial Candidate Assessment;
- Clinical Relevance;
- Screening Outlook; and
- Review Portfolio.

In the shared My records list, missing document dates show a neutral,
non-interactive “To be extracted” label while documents are pending or
processing, on both desktop and mobile. Existing dates remain visible.
After processing ends, a missing date uses the usual “Set date” control when
metadata editing is permitted.

Do not make unsupported high-accuracy, generalized-availability, eligibility,
diagnosis, or treatment claims. Feature and pricing surfaces show role and
prerequisite badges when a capability is not patient-direct or universally
available.

## Performance

Avoid importing server-only dependencies into client route graphs. Client-only
libraries that do not contribute to the first render should load after browser
mount; do not place `React.lazy` client modules in the server-rendered root
shell. Keep Markdown rendering and provider SDKs behind their owning runtime
seams, and lazy-load development tooling.

Low-frequency caregiver dialogs, professional/activity panels, detailed
clinical report workspaces, Markdown-heavy sections, and progress panels use
route-owned deferred boundaries. Each boundary keeps the loader-provided
status or safety summary in the first render and supplies a structural
skeleton while its client module loads. Do not move D1, R2, authorization, or
provider code into those deferred client graphs.

`pnpm perf:route-budgets` enforces:

- Assistant: at most 90 initial JavaScript files, 220 KiB gzip JavaScript, and
  32 KiB gzip CSS under the budget script's normalized measurement; and
- representative patient, caregiver, report-index, and admin routes: at most
  90 initial JavaScript files, 220 KiB gzip JavaScript, and 32 KiB gzip CSS;
  the public route retains its five-percent regression guard.

## Verification

For affected routes, combine focused component/route tests with Playwright and
axe at 375, 768, 1024, and 1440 pixels. Assert the landmark and heading
contracts, skip navigation, labels, keyboard completion, dialog focus return,
touch targets, light/dark contrast, reduced motion, and Arabic RTL overflow.
See [Testing and quality](testing-and-quality.md) for commands and CI behavior.
