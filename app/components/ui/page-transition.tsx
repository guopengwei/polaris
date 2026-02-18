import { type ReactNode, useEffect, useReducer, useState } from "react";
import { useLocation } from "react-router";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import { cn } from "~/lib/utils";

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
  duration?: number;
  type?: "fade" | "slide" | "scale" | "slide-up";
}

type TransitionState = {
  isTransitioning: boolean;
  displayChildren: ReactNode;
  currentKey: string;
};

type TransitionAction =
  | { type: "START_TRANSITION" }
  | { type: "COMPLETE_TRANSITION"; children: ReactNode; key: string }
  | { type: "RESET"; children: ReactNode; key: string };

function transitionReducer(
  state: TransitionState,
  action: TransitionAction,
): TransitionState {
  switch (action.type) {
    case "START_TRANSITION":
      return { ...state, isTransitioning: true };
    case "COMPLETE_TRANSITION":
      return {
        isTransitioning: false,
        displayChildren: action.children,
        currentKey: action.key,
      };
    case "RESET":
      return {
        isTransitioning: false,
        displayChildren: action.children,
        currentKey: action.key,
      };
    default:
      return state;
  }
}

export function PageTransition({
  children,
  className,
  duration = 300,
  type = "fade",
}: PageTransitionProps) {
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const [state, dispatch] = useReducer(transitionReducer, {
    isTransitioning: false,
    displayChildren: children,
    currentKey: location.key,
  });

  useEffect(() => {
    if (prefersReducedMotion) {
      dispatch({ type: "RESET", children, key: location.key });
      return;
    }

    if (location.key !== state.currentKey) {
      dispatch({ type: "START_TRANSITION" });

      const timer = setTimeout(() => {
        dispatch({ type: "COMPLETE_TRANSITION", children, key: location.key });
      }, duration / 2);

      return () => clearTimeout(timer);
    } else {
      dispatch({ type: "RESET", children, key: location.key });
    }
  }, [children, location.key, state.currentKey, duration, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const getTransitionClasses = () => {
    switch (type) {
      case "slide":
        return cn(
          "transition-all ease-in-out",
          state.isTransitioning
            ? "opacity-0 -translate-x-4"
            : "opacity-100 translate-x-0"
        );
      case "slide-up":
        return cn(
          "transition-all ease-in-out",
          state.isTransitioning
            ? "opacity-0 translate-y-4"
            : "opacity-100 translate-y-0"
        );
      case "scale":
        return cn(
          "transition-all ease-in-out",
          state.isTransitioning
            ? "opacity-0 scale-95"
            : "opacity-100 scale-100"
        );
      case "fade":
      default:
        return cn(
          "transition-opacity ease-in-out",
          state.isTransitioning ? "opacity-0" : "opacity-100"
        );
    }
  };

  return (
    <div
      className={cn(getTransitionClasses(), className)}
      style={{ transitionDuration: `${duration}ms` }}
    >
      {state.displayChildren}
    </div>
  );
}

// Stagger transition for list items
interface StaggerTransitionProps {
  children: ReactNode[];
  className?: string;
  staggerDelay?: number;
  initialDelay?: number;
  type?: "fade" | "slide-up" | "scale";
}

export function StaggerTransition({
  children,
  className,
  staggerDelay = 100,
  initialDelay = 0,
  type = "fade",
}: StaggerTransitionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) {
      setMounted(true);
      return;
    }

    const timer = setTimeout(() => setMounted(true), initialDelay);
    return () => clearTimeout(timer);
  }, [initialDelay, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const getItemClasses = (index: number) => {
    const delay = index * staggerDelay;

    switch (type) {
      case "slide-up":
        return cn(
          "transition-all ease-out duration-500",
          mounted
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-8"
        );
      case "scale":
        return cn(
          "transition-all ease-out duration-500",
          mounted
            ? "opacity-100 scale-100"
            : "opacity-0 scale-95"
        );
      case "fade":
      default:
        return cn(
          "transition-opacity ease-out duration-500",
          mounted ? "opacity-100" : "opacity-0"
        );
    }
  };

  return (
    <div className={className}>
      {children.map((child, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: index is stable and used for stagger delay
        <div
          key={index}
          className={getItemClasses(index)}
          style={{
            transitionDelay: `${index * staggerDelay}ms`,
          }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}

// Animated container that triggers on mount
interface AnimatedContainerProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  type?: "fade" | "slide-up" | "scale" | "bounce";
}

export function AnimatedContainer({
  children,
  className,
  delay = 0,
  type = "fade",
}: AnimatedContainerProps) {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) {
      setVisible(true);
      return;
    }

    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const getAnimationClasses = () => {
    switch (type) {
      case "slide-up":
        return cn(
          "transition-all ease-out duration-700",
          visible
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-8"
        );
      case "scale":
        return cn(
          "transition-all ease-out duration-500",
          visible
            ? "opacity-100 scale-100"
            : "opacity-0 scale-95"
        );
      case "bounce":
        return cn(
          "transition-all ease-out duration-700",
          visible
            ? "opacity-100 scale-100"
            : "opacity-0 scale-0"
        );
      case "fade":
      default:
        return cn(
          "transition-opacity ease-out duration-500",
          visible ? "opacity-100" : "opacity-0"
        );
    }
  };

  return (
    <div className={cn(getAnimationClasses(), className)}>
      {children}
    </div>
  );
}

// Layout transition for preserving layout during route changes
interface LayoutTransitionProps {
  children: ReactNode;
  className?: string;
}

export function LayoutTransition({ children, className }: LayoutTransitionProps) {
  return (
    <div className={cn("layout-transition", className)}>
      {children}
      <style>{`
        .layout-transition {
          animation: layoutEnter 0.3s ease-out;
        }

        @media (prefers-reduced-motion: reduce) {
          .layout-transition {
            animation: none;
          }
        }

        @keyframes layoutEnter {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
