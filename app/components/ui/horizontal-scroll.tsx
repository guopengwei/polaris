import * as React from "react";

import { cn } from "~/lib/utils";
import { useIsMobile } from "~/hooks/use-mobile";

interface HorizontalScrollProps {
  children: React.ReactNode;
  className?: string;
  containerClassName?: string;
  showFadeEdge?: boolean;
  fadeEdgeColor?: string;
  mobileOnly?: boolean;
  snap?: boolean;
}

/**
 * A wrapper component that enables horizontal scrolling on mobile
 * while maintaining a grid layout on desktop.
 *
 * @example
 * ```tsx
 * <HorizontalScroll
 *   className="gap-4 md:grid md:grid-cols-4"
 *   mobileOnly
 * >
 *   {items.map(item => (
 *     <div key={item.id} className="min-w-[260px] md:min-w-0">
 *       <Card {...item} />
 *     </div>
 *   ))}
 * </HorizontalScroll>
 * ```
 */
export function HorizontalScroll({
  children,
  className,
  containerClassName,
  showFadeEdge = true,
  fadeEdgeColor = "from-background",
  mobileOnly = true,
  snap = true,
}: HorizontalScrollProps) {
  const isMobile = useIsMobile();
  const shouldScroll = mobileOnly ? isMobile : true;

  return (
    <div className={cn("relative", containerClassName)}>
      <div
        className={cn(
          shouldScroll && [
            "overflow-x-auto scrollbar-hide scroll-momentum",
            "flex pb-2",
            snap && "snap-x-mandatory",
          ],
          className,
        )}
      >
        {children}
      </div>

      {/* Fade edge indicator */}
      {showFadeEdge && shouldScroll && (
        <>
          <div
            className={cn(
              "pointer-events-none absolute right-0 top-0 h-full w-8 bg-gradient-to-l to-transparent",
              fadeEdgeColor,
              !mobileOnly && "md:hidden",
            )}
            aria-hidden="true"
          />
        </>
      )}
    </div>
  );
}

interface HorizontalScrollItemProps {
  children: React.ReactNode;
  className?: string;
  minWidth?: string;
}

/**
 * An item within a HorizontalScroll container.
 * Has a minimum width on mobile and adapts to grid layout on desktop.
 */
export function HorizontalScrollItem({
  children,
  className,
  minWidth = "260px",
}: HorizontalScrollItemProps) {
  return (
    <div
      className={cn(
        "shrink-0 snap-start",
        "md:shrink md:min-w-0",
        className,
      )}
      style={{
        minWidth,
      }}
    >
      {children}
    </div>
  );
}
