import type { ReactNode } from "react";
import { useLocation } from "react-router";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import { cn } from "~/lib/utils";

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
  duration?: number;
  type?: "fade" | "slide" | "scale" | "slide-up";
}

const TRANSITION_CLASSES = {
  fade: "fade-in-0",
  slide: "fade-in-0 slide-in-from-end-4",
  scale: "fade-in-0 zoom-in-95",
  "slide-up": "fade-in-0 slide-in-from-bottom-4",
} as const;

export function PageTransition({
  children,
  className,
  duration = 300,
  type = "fade",
}: PageTransitionProps) {
  const prefersReducedMotion = useReducedMotion();
  const { pathname } = useLocation();

  return (
    <div
      key={pathname}
      className={cn(
        !prefersReducedMotion &&
          "animate-in ease-out motion-reduce:animate-none",
        !prefersReducedMotion && TRANSITION_CLASSES[type],
        className,
      )}
      style={
        prefersReducedMotion
          ? undefined
          : { animationDuration: `${duration}ms` }
      }
    >
      {children}
    </div>
  );
}
