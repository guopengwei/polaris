# Sidebar Mobile Microinteractions Design

**Date:** 2026-02-27
**Status:** Approved

## Problem

On mobile devices, tapping a sidebar nav link produces no perceivable feedback and the sidebar stays open after navigation begins. Users cannot tell whether their tap registered or whether the app is responding.

Two separate issues:
1. **No auto-close** — the mobile sidebar Sheet never calls `setOpenMobile(false)` on navigation.
2. **No touch feedback** — CSS `active:` states are unreliable on mobile touch and barely perceptible.

## Chosen Approach: Navigation Listener + Enhanced SidebarMenuButton (Approach B)

Auto-close is handled centrally in `SidebarProvider`; ripple feedback is added to `SidebarMenuButton`. No changes required in individual sidebar files.

## Design

### 1. Auto-close on navigation

**File:** `app/components/ui/sidebar.tsx` — `SidebarProvider`

Add a `useNavigation` effect that watches React Router's navigation state. When `navigation.state === "loading"` on mobile, immediately call `setOpenMobile(false)`:

```tsx
const navigation = useNavigation();
React.useEffect(() => {
  if (isMobile && navigation.state === "loading") {
    setOpenMobile(false);
  }
}, [isMobile, navigation.state]);
```

This covers every link in every sidebar variant (nav items, quick-action buttons, recent patients, back links) without touching any individual sidebar file.

### 2. Scale press + ripple microinteraction

**File:** `app/components/ui/sidebar.tsx` — `SidebarMenuButton`

**Scale press:** Add `active:scale-[0.97] transition-transform` to `sidebarMenuButtonVariants` base classes. Pure CSS, no JS.

**Ripple:** Add React state to `SidebarMenuButton` tracking touch origin points. On `onPointerDown`, record `(x, y)` relative to the button rect, spawn a ripple entry, and remove it after 600ms:

```tsx
const [ripples, setRipples] = React.useState<Array<{ id: number; x: number; y: number }>>([]);

function handlePointerDown(e: React.PointerEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  const id = Date.now();
  setRipples(r => [...r, { id, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
  setTimeout(() => setRipples(r => r.filter(r => r.id !== id)), 600);
}
```

The button wrapper gets `relative overflow-hidden`. Each ripple renders as:

```tsx
<span
  key={ripple.id}
  className="pointer-events-none absolute rounded-full bg-current/10 animate-ripple"
  style={{
    left: ripple.x,
    top: ripple.y,
    width: 'max(100%, 100px)',
    aspectRatio: '1',
    transform: 'translate(-50%, -50%)',
  }}
/>
```

### 3. Ripple keyframe

**File:** `app/styles/app.css`

```css
@keyframes ripple {
  from { transform: scale(0) translate(-50%, -50%); opacity: 0.3; }
  to   { transform: scale(2) translate(-50%, -50%); opacity: 0; }
}

@theme {
  --animate-ripple: ripple 600ms ease-out forwards;
}
```

Note: `translate(-50%, -50%)` must be included in the keyframe (not just the style) to avoid fighting with the centering transform.

## Files Changed

| File | Change |
|------|--------|
| `app/components/ui/sidebar.tsx` | Add `useNavigation` effect in `SidebarProvider`; add ripple state + handler to `SidebarMenuButton`; add `active:scale-[0.97]` to variants |
| `app/styles/app.css` | Add `@keyframes ripple` and `@theme --animate-ripple` |

## Scope

- Applies to all 3 sidebar variants (patient, caregiver, admin) automatically.
- No changes to `app/components/patient/layout/sidebar.tsx`, `app/components/caregiver/layout/sidebar.tsx`, or `app/components/admin/layout/sidebar.tsx`.
- Respects `prefers-reduced-motion` — the existing global rule in `app.css` suppresses animations for motion-sensitive users.
