# 09 — Harden responsive, accessible, and localized behavior

**What to build:** Complete the shared experience so its full ranked-list,
filter, shortlist, criterion, status, details, and export workflows remain
usable and clinically clear across supported screen sizes, themes, assistive
technology, writing directions, and locales.

**Blocked by:** 06 — Preserve valid results through reruns and failures; 07 — Adopt capability-safe presentation across every audience; 08 — Align export and sharing with the redesigned results

**Status:** in progress

- [x] The complete experience works without horizontal page scrolling at 320,
      375, 768, 1024, and wide desktop widths.
- [x] Interactive controls meet the existing 44-pixel touch-target requirement
      where applicable and remain reachable above mobile safe areas.
- [x] Keyboard order, focus visibility, focus restoration, disclosures,
      shortlist actions, filters, and detail-surface dismissal work without a
      pointer.
- [x] Cards, headings, lists, status regions, filters, and disclosure state have
      meaningful accessible names, roles, relationships, and announcements.
- [x] Finding, conflict, freshness, and execution states use text and semantics
      in addition to color.
- [x] Light and dark themes meet contrast requirements for clinical text,
      warnings, badges, links, focus rings, and disabled states.
- [x] RTL layouts mirror hierarchy and control placement without reversing
      score meaning, NCT identifiers, or clinical data.
- [x] Reduced-motion preferences disable nonessential expansion and
      detail-surface transitions.
- [x] Exact registry text remains distinguishable from localized explanation.
- [x] Every new patient-facing string participates in the established locale
      contract with type-complete keys or an intentional governed fallback.
- [ ] Browser QA covers empty, completed, filtered, expanded, detail-open,
      rerunning, retrying, failed, stale-snapshot, score-unavailable, and Legacy
      Assessment states in patient and caregiver contexts.
- [x] Accessibility tests assert user-visible semantics rather than CSS classes
      or component internals.
