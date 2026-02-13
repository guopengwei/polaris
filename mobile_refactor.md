# Mobile UI/UX Overhaul Plan

## Context

Polaris has a solid mobile foundation (bottom nav, pull-to-refresh, responsive dialog, horizontal scroll, PWA manifest) but several high-traffic surfaces have critical mobile UX gaps: undersized touch targets, tables that force horizontal scrolling, a patient dashboard that creates endless vertical scroll, binary messaging sidebar toggle, and a caregiver workspace that requires extra taps to navigate. This plan addresses these issues in 4 phases, each independently shippable.

---

## Phase 1: Touch Target Accessibility (Low Risk, High Impact)

Fix touch targets below the 44px WCAG minimum across the most-used mobile surfaces.

### 1A. Bottom Navigation
**File:** `app/components/ui/bottom-navigation.tsx`
- Increase nav item padding from `py-1.5` to `py-2.5` (line 149)
- Increase icon from `size-5` to `size-6` (line 132)
- Increase label from `text-[10px]` to `text-[11px]` (line 139)
- Adjust container `pt-2` to `pt-1` (line 122) to keep overall height reasonable

### 1B. Sidebar Menu Buttons
**File:** `app/components/ui/sidebar.tsx`
- Update `sidebarMenuButtonVariants` size variants to be mobile-first:
  - `default`: `"h-10 text-sm md:h-8"` (40px mobile, 32px desktop)
  - `sm`: `"h-9 text-xs md:h-7"` (36px mobile, 28px desktop)
  - `lg`: unchanged

### 1C. Messaging Conversation Items
**File:** `app/components/messaging/redesign/conversation-item.tsx`
- Increase padding: `p-3` to `p-3.5 md:p-3`
- Add `min-h-[44px]` to ensure touch target compliance

### 1D. Message Composer Mobile Polish
**File:** `app/components/messaging/redesign/message-composer.tsx`
- Hide keyboard shortcut hint on mobile: wrap in `hidden md:flex`
- Add `pb-[env(safe-area-inset-bottom)]` to outer container
- Ensure send button has adequate touch area

---

## Phase 2: Patient Dashboard Mobile Layout (High Impact)

The patient dashboard is the landing page. Currently all cards stack vertically creating excessive scroll.

### 2A. Horizontal Scroll for Action Cards
**File:** `app/routes/dashboard/index.tsx`
- Wrap the `WorkspaceActionCard` grid in `HorizontalScroll` on mobile
- Each card gets `min-w-[280px]` on mobile, normal grid on desktop
- Uses existing `HorizontalScroll` + `HorizontalScrollItem` from `app/components/ui/horizontal-scroll.tsx`

### 2B. Collapsible Dashboard Panels
**File:** `app/routes/dashboard/index.tsx`
- Wrap biomarker, self-report, and timeline panels in `Collapsible` (from shadcn/ui) on mobile
- Show panel header + first 2 items by default, "Show more" to expand
- Desktop layout unchanged (always expanded)

### 2C. Mobile Page Summary for Dashboard
**File:** `app/routes/dashboard/index.tsx`
- Add `MobilePageSummary` at top of dashboard (already exists in `app/components/ui/mobile-page-summary.tsx`)
- Dynamic summary based on pending tasks/documents count
- CTA links to most urgent action

### 2D. i18n Keys
**File:** `app/lib/i18n/locales/en.ts`
- Add under `dashboard.overview`:
  ```ts
  mobileSummary: {
    withTasks: "You have {count} pending tasks to review.",
    withDocuments: "Your latest records are being processed.",
    allClear: "Everything looks good. Check your timeline for updates.",
    nextStep: "View details",
  }
  ```
- Add corresponding `DeepPartial` entries in all 13 other locale files

---

## Phase 3: Messaging & Workspace Navigation (Medium Impact)

### 3A. Smooth Messaging Sidebar Transition
**File:** `app/components/messaging/redesign/conversation-layout.tsx`
- Replace binary `hidden`/`lg:flex` toggle with CSS transform-based sliding:
  - Sidebar: `translate-x-0` when open, `-translate-x-full` when closed
  - Main: `translate-x-0` when thread open, `translate-x-full` when sidebar showing
- Add `transition-transform duration-200 ease-out` for smooth animation
- Keep the existing `lg:grid-cols-[320px_1fr]` desktop layout untouched

### 3B. Messaging Back Button Enhancement
**File:** `app/components/messaging/redesign/thread-header.tsx`
- Ensure back button on mobile is prominent (full 44px touch target)
- Add patient/caregiver name in header for context when sidebar is hidden

### 3C. Caregiver Workspace: Scrollable Tab Bar
**File:** `app/components/caregiver/workspace/workspace-mobile-nav.tsx`
- Replace the Sheet-based navigation with a horizontally scrollable tab bar
- Always visible below the header (no extra tap to open)
- Uses `overflow-x-auto snap-x-mandatory` with `scrollbar-hide`
- Active tab auto-scrolls into view via `scrollIntoView({ inline: "center" })`
- Each tab: pill-shaped, `min-h-[40px]`, `px-4`, with unread badge overlay
- Keep the Sheet as fallback for the full tab list (accessible via overflow indicator)

**File:** `app/routes/dashboard/caregiver.$patientId/_layout.tsx`
- Replace `WorkspaceMobileNav` usage with the new scrollable tab bar
- Remove the `lg:hidden` wrapper since the tab bar is always visible on mobile and hidden on desktop

---

## Phase 4: Data Tables & Admin Mobile Views (Medium Impact)

### 4A. Mobile Card View for Admin DataTable
**New file:** `app/components/admin/mobile-data-cards.tsx`
- Generic component that takes TanStack table instance + a `renderCard` function
- On mobile (`md:hidden`), renders cards instead of the table
- On desktop, renders the existing `DataTable`
- Pattern:
  ```tsx
  export function ResponsiveDataTable<T>({ table, columns, renderCard }: Props) {
    const isMobile = useIsMobile();
    if (isMobile && renderCard) return <MobileCardList ... />;
    return <DataTable table={table} columns={columns} />;
  }
  ```

### 4B. Patient List Mobile Cards
**File:** `app/routes/admin/patients.tsx`
- Provide a `renderCard` function to `ResponsiveDataTable` showing: patient name, status badge, last activity, and action menu
- Each card is a tappable row linking to patient detail

### 4C. Mobile-Optimized Pagination
**File:** `app/components/admin/data-table.tsx` (or pagination component)
- On mobile: show "Page X of Y" with prev/next buttons only (no page number buttons)
- Buttons sized at 44px minimum touch target

### 4D. Documents Virtual Card View Consistency
**File:** `app/components/documents/documents-client.tsx`
- Ensure `VirtualCardView` is consistently used on mobile for all document list views
- Add pull-to-refresh wrapper if not already present

---

## File Summary

### Modified Files
| File | Phase |
|------|-------|
| `app/components/ui/bottom-navigation.tsx` | 1A |
| `app/components/ui/sidebar.tsx` | 1B |
| `app/components/messaging/redesign/conversation-item.tsx` | 1C |
| `app/components/messaging/redesign/message-composer.tsx` | 1D |
| `app/routes/dashboard/index.tsx` | 2A, 2B, 2C |
| `app/lib/i18n/locales/en.ts` | 2D |
| `app/lib/i18n/locales/*.ts` (13 other locales) | 2D |
| `app/components/messaging/redesign/conversation-layout.tsx` | 3A |
| `app/components/messaging/redesign/thread-header.tsx` | 3B |
| `app/components/caregiver/workspace/workspace-mobile-nav.tsx` | 3C |
| `app/routes/dashboard/caregiver.$patientId/_layout.tsx` | 3C |
| `app/routes/admin/patients.tsx` | 4B |
| `app/components/admin/data-table.tsx` | 4C |
| `app/components/documents/documents-client.tsx` | 4D |

### New Files
| File | Phase | Purpose |
|------|-------|---------|
| `app/components/admin/mobile-data-cards.tsx` | 4A | Generic mobile card renderer for DataTable |

### Reused Existing Components
- `HorizontalScroll` / `HorizontalScrollItem` from `app/components/ui/horizontal-scroll.tsx`
- `MobilePageSummary` from `app/components/ui/mobile-page-summary.tsx`
- `PullToRefresh` from `app/components/ui/pull-to-refresh.tsx`
- `ResponsiveDialog` from `app/components/ui/responsive-dialog.tsx`
- `Collapsible` from shadcn/ui
- `useIsMobile()` from `app/hooks/use-mobile.ts`

---

## Verification

After each phase:
1. `pnpm check && pnpm typecheck` -- no lint/type errors
2. `pnpm test` -- all existing tests pass
3. Chrome DevTools device emulation (iPhone 14, Pixel 7) -- visual inspection of:
   - Touch targets >= 44px on all interactive elements
   - No horizontal overflow on any page
   - Smooth transitions (no layout jumps)
   - Safe-area insets respected on notched devices
4. Test with keyboard navigation for accessibility
5. Verify i18n renders correctly in at least 2 non-English locales
