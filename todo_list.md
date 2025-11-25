# Mobile UI/UX Improvement Plan & Design Philosophy

## Design Philosophy: "Fluid, Native-Like Intelligence"

Our goal is to make the mobile web experience feel indistinguishable from a high-quality native iOS/Android application.

### Core Principles

1. **Thumb-Zone First**: Critical actions reside in the bottom 40% of the screen (expanded from 30% for better reachability on larger phones).
2. **Fluidity over Static**: Transitions flow; pages slide/fade; lists cascade with purposeful motion.
3. **Tactile Feedback**: Visual micro-interactions (scale, ripple, color shifts) replace physical vibration.
4. **Reductionism**: Remove visual noise; prioritize one primary action per view.
5. **Progressive Disclosure**: Show essential info first; reveal complexity on demand.
6. **Forgiving Design**: Large tap targets, undo actions, confirmation for destructive operations.

---

## Current State Analysis

### Strengths (Already Implemented)
| Feature | Location | Status |
|---------|----------|--------|
| Bottom Navigation | `app/components/ui/bottom-navigation.tsx` | Active states, glassmorphism, safe-area |
| Pull-to-Refresh | `app/hooks/use-pull-to-refresh.ts` | Touch events, threshold detection |
| Motion System | `app/lib/motion/patterns.ts` | Comprehensive spring animations |
| Input iOS Zoom Prevention | `app/components/ui/input.tsx:11` | Uses `text-base md:text-sm` |
| Responsive Layouts | Dashboard routes | Grid breakpoints, spacing |
| Progressive Images | `app/components/ui/progressive-image.tsx` | Lazy loading ready |

### Critical Gaps Identified
| Issue | Impact | Priority |
|-------|--------|----------|
| Touch targets 36px (h-9) vs 44px minimum | Fat finger errors | P0 |
| No swipe-to-dismiss on sheets | Feels non-native | P0 |
| Breakpoint inconsistency (640px vs 768px) | Unreliable mobile detection | P1 |
| No active/pressed states on buttons | Missing tactile feedback | P1 |
| Dialogs don't convert to sheets on mobile | Poor mobile UX | P1 |
| No horizontal scroll for dense data | Cramped layouts | P2 |

---

## Implementation Phases

### Phase 0: Foundation & Constants (Do First)
*Objective: Establish consistent mobile infrastructure before component changes.*

#### 0.1 Create Mobile Constants
- [ ] **Create `app/lib/constants/breakpoints.ts`**
    ```typescript
    export const BREAKPOINTS = {
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      "2xl": 1536,
    } as const;

    export const MOBILE_BREAKPOINT = BREAKPOINTS.md; // 768px - unified
    export const TOUCH_TARGET_MIN = 44; // Apple/Android HIG
    export const TOUCH_TARGET_COMFORTABLE = 48;
    ```

- [ ] **Update `app/hooks/use-mobile.ts`** to import from constants
    - Change `MOBILE_BREAKPOINT = 640` to import from breakpoints
    - Add `useBreakpoint(breakpoint: keyof typeof BREAKPOINTS)` hook

- [ ] **Update `app/hooks/use-pull-to-refresh.ts`**
    - Replace hardcoded `768` with imported `MOBILE_BREAKPOINT`

#### 0.2 Add Safe Area CSS Utilities
- [ ] **Update `app/styles/app.css`**
    ```css
    @layer utilities {
      .pb-safe { padding-bottom: env(safe-area-inset-bottom); }
      .pt-safe { padding-top: env(safe-area-inset-top); }
      .pl-safe { padding-left: env(safe-area-inset-left); }
      .pr-safe { padding-right: env(safe-area-inset-right); }
      .mb-safe { margin-bottom: env(safe-area-inset-bottom); }
      .min-h-touch { min-height: 44px; }
      .min-w-touch { min-width: 44px; }
      .touch-target { @apply min-h-touch min-w-touch; }

      /* Scroll snap utilities */
      .snap-x-mandatory { scroll-snap-type: x mandatory; }
      .snap-start { scroll-snap-align: start; }
      .scrollbar-hide {
        -ms-overflow-style: none;
        scrollbar-width: none;
        &::-webkit-scrollbar { display: none; }
      }

      /* Touch feedback */
      .touch-feedback {
        @apply active:scale-[0.97] active:opacity-90 transition-transform;
      }
    }
    ```

---

### Phase 1: Core Touch & Ergonomics
*Objective: Eliminate "fat finger" errors and make interaction comfortable.*

#### 1.1 Button Component Enhancement
**File:** `app/components/ui/button.tsx:25-30`

- [ ] **Add mobile-optimized size variants**
    ```typescript
    size: {
      default: "h-9 px-4 py-2 has-[>svg]:px-3",
      sm: "h-8 rounded-md px-3 has-[>svg]:px-2.5",
      lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
      xl: "h-12 rounded-lg px-6 has-[>svg]:px-5",        // NEW: 48px
      icon: "size-9",
      "icon-lg": "size-11",                              // NEW: 44px
      "icon-xl": "size-12",                              // NEW: 48px
    },
    ```

- [ ] **Add active state styling to base classes**
    ```typescript
    // Add to line 10 base classes:
    "active:scale-[0.98] active:opacity-95"
    ```

- [ ] **Create responsive button wrapper utility**
    ```typescript
    // Export helper for common pattern
    export const mobileButtonClass = "h-11 md:h-9"; // 44px mobile, 36px desktop
    ```

#### 1.2 Input Component Modernization
**File:** `app/components/ui/input.tsx:10-12`

- [ ] **Increase mobile height and padding**
    ```typescript
    className={cn(
      "flex w-full min-w-0 rounded-md border border-input bg-transparent shadow-xs outline-none transition-[color,box-shadow]",
      "h-11 md:h-9",                    // 44px mobile, 36px desktop
      "px-4 py-2.5 md:px-3 md:py-1",    // Increased touch padding
      "text-base md:text-sm",            // Already correct for iOS zoom
      // ... rest of classes
    )}
    ```

#### 1.3 Textarea Component
**File:** `app/components/ui/textarea.tsx`

- [ ] **Apply mobile-first sizing**
    - Font: `text-base md:text-sm` (prevent iOS zoom)
    - Padding: `px-4 py-3 md:px-3 md:py-2`
    - Min height: `min-h-[120px] md:min-h-[80px]`

#### 1.4 Select & Dropdown Components
- [ ] **Select trigger** (`app/components/ui/select.tsx`)
    - Height: `h-11 md:h-9`
    - Font: `text-base md:text-sm`

- [ ] **DropdownMenuItem** (`app/components/ui/dropdown-menu.tsx`)
    - Padding: `px-3 py-3 md:px-2 md:py-1.5`
    - Font: `text-base md:text-sm`
    - Min height: `min-h-[44px] md:min-h-0`

#### 1.5 Icon Button Touch Targets
- [ ] **Audit and fix all icon-only buttons**
    - Bottom Navigation icons: Ensure wrapper is 44x44px minimum
    - Table action buttons: Add invisible padding `-m-2 p-2`
    - Card action icons: Use `size="icon-lg"` variant

---

### Phase 2: Navigation & Flow
*Objective: Make moving through the app feel effortless.*

#### 2.1 Bottom Navigation Enhancement
**File:** `app/components/ui/bottom-navigation.tsx`

- [ ] **Add spring-based tap animation**
    ```tsx
    <motion.div
      whileTap={{ scale: 0.9 }}
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
    >
    ```

- [ ] **Improve safe area handling**
    ```tsx
    // Line 71: Update padding
    className="pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    ```

- [ ] **Add haptic-style visual pulse on selection**
    ```tsx
    // Add to active icon
    <motion.div
      animate={isActive ? { scale: [1, 1.15, 1] } : {}}
      transition={{ duration: 0.2 }}
    />
    ```

#### 2.2 Sheet Component - Swipe to Dismiss
**File:** `app/components/ui/sheet.tsx`

- [ ] **Add drag-to-dismiss for bottom sheets**
    ```tsx
    // In SheetContent for side="bottom"
    <motion.div
      drag={side === "bottom" ? "y" : undefined}
      dragConstraints={{ top: 0 }}
      dragElastic={0.2}
      onDragEnd={(_, info) => {
        if (info.offset.y > 100 || info.velocity.y > 500) {
          onOpenChange?.(false);
        }
      }}
    >
    ```

- [ ] **Add drag handle indicator for bottom sheets**
    ```tsx
    {side === "bottom" && (
      <div className="mx-auto mt-2 h-1 w-12 rounded-full bg-muted-foreground/20" />
    )}
    ```

- [ ] **Add snap points for half/full height**
    ```tsx
    const snapPoints = ["50%", "90%"];
    // Implement with drag constraints
    ```

#### 2.3 Dialog to Sheet Conversion
- [ ] **Create `ResponsiveDialog` component**
    ```tsx
    // app/components/ui/responsive-dialog.tsx
    export function ResponsiveDialog({ children, ...props }) {
      const isMobile = useIsMobile();

      if (isMobile) {
        return <Sheet side="bottom" {...props}>{children}</Sheet>;
      }
      return <Dialog {...props}>{children}</Dialog>;
    }
    ```

- [ ] **Convert key dialogs to ResponsiveDialog**
    - Biomarker Entry: `app/routes/dashboard/biomarkers.tsx:635`
    - Todo Creation: `app/routes/dashboard/todos.tsx:290`
    - Document Filters: `app/routes/dashboard/documents/index.tsx`
    - Confirmation dialogs across the app

#### 2.4 Mobile Back Navigation
- [ ] **Create `MobileBackButton` component**
    ```tsx
    // Show on nested routes when no browser back available
    export function MobileBackButton({ fallbackPath = "/dashboard" }) {
      const navigate = useNavigate();
      const isMobile = useIsMobile();

      if (!isMobile) return null;

      return (
        <Button
          variant="ghost"
          size="icon-lg"
          onClick={() => navigate(-1)}
          className="md:hidden"
        >
          <ChevronLeft className="size-5" />
        </Button>
      );
    }
    ```

- [ ] **Add to nested routes**
    - Document detail pages
    - Settings sub-pages
    - Message threads

---

### Phase 3: Visual & Motion Polish
*Objective: Delight the user with smooth, purposeful animations.*

#### 3.1 Optimize Stagger Animations for Mobile
**File:** `app/lib/motion/patterns.ts`

- [ ] **Add mobile-optimized stagger timing**
    ```typescript
    export const mobileStagger = {
      staggerChildren: 0.05, // Faster than desktop 0.15
      delayChildren: 0.1,
    };

    export function getStaggerDelay(isMobile: boolean) {
      return isMobile ? 0.05 : 0.12;
    }
    ```

- [ ] **Update Dashboard Overview** (`app/routes/dashboard/index.tsx`)
    - Import `useIsMobile` and adjust stagger delays
    - Reduce from 0.15s to 0.05s on mobile

#### 3.2 List Animation Patterns
- [ ] **Apply staggered entrance to lists**
    - Documents list: `app/routes/dashboard/documents/index.tsx`
    - Timeline events: `app/routes/dashboard/timeline.tsx`
    - Todos list: `app/routes/dashboard/todos.tsx:344`
    - Use `staggerItem` variant from motion patterns

- [ ] **Add exit animations for removed items**
    ```tsx
    <AnimatePresence mode="popLayout">
      {items.map(item => (
        <motion.div
          key={item.id}
          layout
          exit={{ opacity: 0, x: -100, transition: { duration: 0.2 } }}
        />
      ))}
    </AnimatePresence>
    ```

#### 3.3 Page Transitions
- [ ] **Create route transition wrapper**
    ```tsx
    // app/components/layout/page-transition.tsx
    export function PageTransition({ children }: { children: React.ReactNode }) {
      const location = useLocation();

      return (
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.15 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      );
    }
    ```

- [ ] **Apply to dashboard layout Outlet**

#### 3.4 Skeleton Loading Refinement
- [ ] **Ensure skeleton heights match content**
    - Audit all skeleton screens
    - Match card heights exactly
    - Add mobile-specific skeleton padding: `pb-20 md:pb-8`

- [ ] **Add shimmer effect enhancement**
    ```css
    .skeleton-shimmer {
      background: linear-gradient(
        90deg,
        var(--muted) 0%,
        var(--muted-foreground)/10 50%,
        var(--muted) 100%
      );
      background-size: 200% 100%;
      animation: shimmer 1.5s infinite;
    }
    ```

---

### Phase 4: Data Density & Readability
*Objective: Make complex health data scannable on small screens.*

#### 4.1 Horizontal Scroll Carousels
**File:** `app/routes/dashboard/index.tsx:205-257`

- [ ] **Convert metric cards grid to horizontal scroll on mobile**
    ```tsx
    <div className="overflow-x-auto scrollbar-hide md:overflow-visible">
      <div className="flex gap-4 pb-2 md:grid md:grid-cols-4 md:gap-6">
        {metrics.map((metric, i) => (
          <motion.div
            key={metric.id}
            className="min-w-[260px] snap-start md:min-w-0"
            // ... stagger animation
          >
            <MetricCard {...metric} />
          </motion.div>
        ))}
      </div>
    </div>
    ```

- [ ] **Add scroll indicators**
    ```tsx
    // Fade edges to indicate more content
    <div className="relative">
      <div className="pointer-events-none absolute right-0 top-0 h-full w-8 bg-gradient-to-l from-background to-transparent md:hidden" />
      {/* scroll content */}
    </div>
    ```

#### 4.2 Biomarker Cards Enhancement
**File:** `app/routes/dashboard/biomarkers.tsx`

- [ ] **Increase mobile card padding**: `p-5 md:p-4`
- [ ] **Enlarge trend sparklines**: `h-16 md:h-12`
- [ ] **Add horizontal category scroll**
- [ ] **Increase value font size on mobile**: `text-2xl md:text-xl`

#### 4.3 Document Cards
- [ ] **Increase vertical spacing**: `space-y-4 md:space-y-3`
- [ ] **Add thumbnail previews** using ProgressiveImage
- [ ] **Larger touch targets for action buttons**

#### 4.4 Typography Optimization

- [ ] **Create typography scale for mobile**
    ```css
    /* Add to app.css */
    @layer components {
      .heading-page { @apply text-xl sm:text-2xl md:text-3xl font-bold; }
      .heading-section { @apply text-lg sm:text-xl font-semibold; }
      .heading-card { @apply text-base sm:text-lg font-medium; }
      .body-default { @apply text-base md:text-sm leading-relaxed md:leading-normal; }
      .body-small { @apply text-sm leading-relaxed; }
    }
    ```

- [ ] **Apply across dashboard**
    - Page titles: Use `.heading-page`
    - Card titles: Use `.heading-card`
    - Body text: Ensure minimum 16px on mobile

---

### Phase 5: Advanced Interactions
*Objective: Add native-like gestures and feedback.*

#### 5.1 Pull-to-Refresh Enhancement
**File:** `app/components/ui/pull-to-refresh.tsx`

- [ ] **Add haptic-style visual feedback at threshold**
    ```tsx
    // Scale pulse when threshold reached
    <motion.div
      animate={isAtThreshold ? { scale: [1, 1.1, 1] } : {}}
      transition={{ duration: 0.15 }}
    />
    ```

- [ ] **Respect safe area for indicator positioning**
    ```tsx
    className="top-[env(safe-area-inset-top)]"
    ```

- [ ] **Add success checkmark animation**
    ```tsx
    // After refresh completes, show check before hiding
    {refreshComplete && (
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0, opacity: 0 }}
      >
        <Check className="size-5 text-green-500" />
      </motion.div>
    )}
    ```

- [ ] **Expand to more pages**
    - Documents list
    - Timeline
    - Todos
    - Messages

#### 5.2 Swipe Gestures
- [ ] **Create `useSwipeAction` hook**
    ```tsx
    // app/hooks/use-swipe-action.ts
    export function useSwipeAction({
      onSwipeLeft,
      onSwipeRight,
      threshold = 100,
    }) {
      // Framer Motion drag implementation
      // Return drag props and action state
    }
    ```

- [ ] **Implement swipe-to-action on lists**
    - **Todo items**: Swipe right = complete, swipe left = delete
    - **Messages**: Swipe to archive/reply
    - Add visual indicators during swipe
    - Haptic-style bounce at action threshold

#### 5.3 Long-Press Context Menus
- [ ] **Create `LongPressMenu` component**
    ```tsx
    // app/components/ui/long-press-menu.tsx
    export function LongPressMenu({
      children,
      items,
      delay = 500
    }) {
      // Touch event handling
      // Animate menu with modalSlideUp pattern
    }
    ```

- [ ] **Apply to key elements**
    - Document cards: Share, delete, archive
    - Timeline events: Edit, delete
    - Biomarker values: View history, edit

---

### Phase 6: Performance & Polish
*Objective: Ensure buttery-smooth 60fps on all interactions.*

#### 6.1 Animation Performance
**File:** `app/lib/motion/patterns.ts`

- [ ] **Add `will-change` for frequently animated elements**
    ```tsx
    // Add to commonly animated variants
    style: { willChange: "transform, opacity" }
    ```

- [ ] **Implement shared element transitions**
    ```tsx
    // Use layoutId for cards that expand to detail views
    <motion.div layoutId={`card-${id}`} />
    ```

- [ ] **Create `useReducedMotion` hook**
    ```tsx
    // app/hooks/use-reduced-motion.ts
    export function useReducedMotion() {
      const [prefersReduced, setPrefersReduced] = useState(false);

      useEffect(() => {
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        setPrefersReduced(mq.matches);
        // ... listener
      }, []);

      return prefersReduced;
    }
    ```

- [ ] **Apply reduced motion throughout app**
    - Disable stagger animations
    - Use instant transitions
    - Keep functional animations (loading spinners)

#### 6.2 List Virtualization
- [ ] **Apply VirtualTable to long lists**
    - Documents (>50 items)
    - Timeline events
    - Biomarkers table view
    - Use existing `app/components/ui/virtual-table.tsx`

- [ ] **Add intersection observer for lazy rendering**
    ```tsx
    // Only render items near viewport
    const { ref, inView } = useInView({ triggerOnce: true });
    ```

#### 6.3 Image Optimization
- [ ] **Apply ProgressiveImage consistently**
    - Document thumbnails
    - User avatars
    - Any uploaded images

- [ ] **Add blur-up effect**
    ```tsx
    // Tiny placeholder → blur → full image
    <ProgressiveImage
      placeholder={tinyBase64}
      src={fullSrc}
      className="transition-[filter] duration-300"
    />
    ```

---

### Phase 7: Accessibility
*Objective: Ensure mobile experience is accessible to all users.*

#### 7.1 Touch Target Validation
- [ ] **Add development-mode touch target indicators**
    ```tsx
    // Show red outline on elements < 44px in dev
    if (import.meta.env.DEV) {
      // Add CSS to highlight small touch targets
    }
    ```

- [ ] **Audit all interactive elements**
    - Minimum 44x44px touch area
    - Use invisible padding where needed: `p-2 -m-2`

#### 7.2 Focus Management
- [ ] **Ensure visible focus states on all elements**
    - Already good on Button component
    - Audit cards, links, custom interactive elements

- [ ] **Add skip links for mobile**
    ```tsx
    <a href="#main-content" className="sr-only focus:not-sr-only">
      Skip to main content
    </a>
    ```

#### 7.3 Screen Reader Support
- [ ] **Test with VoiceOver (iOS) and TalkBack (Android)**
- [ ] **Add ARIA labels to icon-only buttons**
- [ ] **Ensure form error announcements**

#### 7.4 Reduced Motion Support
- [ ] **Use `getMotionProps` utility** from patterns file
- [ ] **Provide instant alternatives** for all animations
- [ ] **Keep essential animations** (loading, progress)

---

### Phase 8: Mobile-Specific Features
*Objective: Leverage mobile capabilities for enhanced UX.*

#### 8.1 Viewport & PWA Setup
- [ ] **Verify viewport meta tag**
    ```html
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    ```

- [ ] **Add theme-color meta for address bar**
    ```html
    <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
    <meta name="theme-color" content="#141414" media="(prefers-color-scheme: dark)">
    ```

#### 8.2 Form Enhancements
- [ ] **Add `inputMode` attributes**
    - Numeric fields: `inputMode="decimal"`
    - Phone: `inputMode="tel"`
    - Email: `inputMode="email"`

- [ ] **Add `autocomplete` attributes**
    - Name, email, address fields
    - Improve autofill experience

- [ ] **Create password input with visibility toggle**
    ```tsx
    // app/components/ui/password-input.tsx
    export function PasswordInput({ ...props }) {
      const [visible, setVisible] = useState(false);
      return (
        <div className="relative">
          <Input type={visible ? "text" : "password"} {...props} />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2"
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </Button>
        </div>
      );
    }
    ```

#### 8.3 Scroll Behaviors
- [ ] **Add scroll-to-top button for long pages**
    ```tsx
    // Show after scrolling down 500px
    <AnimatePresence>
      {showScrollTop && (
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-24 right-4 md:hidden"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <ChevronUp />
        </motion.button>
      )}
    </AnimatePresence>
    ```

- [ ] **Implement momentum scrolling** (already native in modern browsers)

#### 8.4 Connection Awareness (Optional)
- [ ] **Detect slow connections**
    ```tsx
    const connection = navigator.connection;
    const isSlowConnection = connection?.effectiveType === "2g" || connection?.saveData;
    ```

- [ ] **Reduce animations on slow connections**
- [ ] **Show offline indicator when disconnected**

---

## Component Checklist

### New Components to Create
| Component | Purpose | Priority |
|-----------|---------|----------|
| `ResponsiveDialog` | Dialog on desktop, bottom sheet on mobile | P0 |
| `MobileBackButton` | Contextual back navigation | P1 |
| `LongPressMenu` | Context menu for touch | P2 |
| `SwipeableListItem` | Swipe actions on list items | P2 |
| `PasswordInput` | Password field with toggle | P2 |
| `ScrollToTop` | Floating scroll-to-top button | P3 |
| `HorizontalScroll` | Wrapper for horizontal scroll areas | P1 |

### Existing Components to Modify
| Component | Changes | Priority |
|-----------|---------|----------|
| `Button` | Add xl/icon-lg sizes, active states | P0 |
| `Input` | Mobile height/padding | P0 |
| `Sheet` | Swipe-to-dismiss, drag handle | P0 |
| `Select` | Mobile sizing | P1 |
| `DropdownMenu` | Mobile sizing | P1 |
| `Textarea` | Mobile sizing | P1 |

---

## Testing Strategy

### Device Testing Matrix
| Device | Screen Size | Priority |
|--------|-------------|----------|
| iPhone SE (3rd gen) | 375x667 | P0 - Small screen edge case |
| iPhone 14/15 | 390x844 | P0 - Most common |
| iPhone 14/15 Pro Max | 430x932 | P0 - Large screen |
| Pixel 7 | 412x915 | P1 - Android baseline |
| iPad Mini | 744x1133 | P2 - Tablet |
| Galaxy Fold (folded) | 280x653 | P3 - Edge case |

### Interaction Tests
- [ ] All buttons tappable without precision (first-tap success >95%)
- [ ] Forms fillable without zoom
- [ ] Bottom nav reachable with thumb
- [ ] Swipe gestures responsive (<100ms)
- [ ] Pull-to-refresh smooth
- [ ] Animations 60fps on iPhone 12 and newer
- [ ] No unintended horizontal scroll
- [ ] Safe areas respected (notch, Dynamic Island, home indicator)
- [ ] Landscape orientation doesn't break layouts

### Performance Benchmarks
| Metric | Target | Tool |
|--------|--------|------|
| First Contentful Paint | <1.5s on 4G | Lighthouse |
| Time to Interactive | <2.5s on 4G | Lighthouse |
| Cumulative Layout Shift | <0.1 | Lighthouse |
| Animation Frame Rate | 60fps sustained | Chrome DevTools |
| Touch Response | <100ms | Manual testing |

### Accessibility Testing
- [ ] VoiceOver (iOS) navigation
- [ ] TalkBack (Android) navigation
- [ ] Keyboard navigation (Bluetooth keyboard)
- [ ] High contrast mode
- [ ] Reduced motion preference
- [ ] Font scaling (up to 200%)

---

## Quick Wins (Do These First)

Sorted by impact/effort ratio:

| # | Task | Impact | Effort | Files |
|---|------|--------|--------|-------|
| 1 | Create breakpoints constants file | Foundation | 15 min | New file |
| 2 | Add active states to Button | High | 10 min | `button.tsx` |
| 3 | Add xl/icon-lg Button sizes | High | 15 min | `button.tsx` |
| 4 | Increase Input height on mobile | High | 10 min | `input.tsx` |
| 5 | Add safe area CSS utilities | Medium | 15 min | `app.css` |
| 6 | Add drag handle to bottom Sheet | Medium | 20 min | `sheet.tsx` |
| 7 | Create ResponsiveDialog wrapper | High | 45 min | New file |
| 8 | Horizontal scroll for metric cards | High | 1 hr | `dashboard/index.tsx` |
| 9 | Reduce stagger delays on mobile | Medium | 15 min | `patterns.ts` + dashboard |
| 10 | Swipe-to-dismiss on bottom sheets | High | 1.5 hr | `sheet.tsx` |

---

## Success Metrics

### Quantitative
- **Touch Accuracy**: >95% first-tap success rate (measure with analytics)
- **Task Completion**: 20% faster common flows (upload document, add biomarker)
- **Animation Performance**: 60fps on P90 devices
- **Page Load**: <2s on 4G mobile connection
- **Bounce Rate**: Reduce mobile bounce by 15%

### Qualitative
- **User Feedback**: "Feels like a native app"
- **Design Review**: All components pass 44px touch target audit
- **Accessibility**: WCAG 2.1 AA compliance
- **Developer Experience**: Clear mobile patterns documented

---

## Resources

### Design References
- [Apple Human Interface Guidelines - iOS](https://developer.apple.com/design/human-interface-guidelines/)
- [Material Design 3 - Mobile](https://m3.material.io/)
- [Vercel's mobile-first patterns](https://vercel.com/design)
- [Linear mobile app](https://linear.app/) - Best-in-class mobile web

### Technical Documentation
- [Framer Motion - Gestures](https://www.framer.com/motion/gestures/)
- [Radix UI - Accessibility](https://www.radix-ui.com/primitives/docs/overview/accessibility)
- [Safe Area Insets - CSS](https://developer.mozilla.org/en-US/docs/Web/CSS/env)
- [Touch Target Guidelines](https://web.dev/accessible-tap-targets/)

### Testing Tools
- Chrome DevTools Device Mode
- Safari Web Inspector (iOS)
- BrowserStack for real device testing
- Lighthouse mobile audits
