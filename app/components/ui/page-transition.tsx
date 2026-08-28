import { type ReactNode, useEffect, useReducer } from "react";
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
  const pageKey = location.pathname;
  const [state, dispatch] = useReducer(transitionReducer, {
    isTransitioning: false,
    displayChildren: children,
    currentKey: pageKey,
  });

  useEffect(() => {
    if (prefersReducedMotion) {
      dispatch({ type: "RESET", children, key: pageKey });
      return;
    }

    if (pageKey !== state.currentKey) {
      dispatch({ type: "START_TRANSITION" });

      const timer = setTimeout(() => {
        dispatch({ type: "COMPLETE_TRANSITION", children, key: pageKey });
      }, duration / 2);

      return () => clearTimeout(timer);
    }

    dispatch({ type: "RESET", children, key: pageKey });
  }, [children, pageKey, state.currentKey, duration, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const getTransitionClasses = () => {
    switch (type) {
      case "slide":
        return cn(
          "transition ease-in-out",
          state.isTransitioning
            ? "opacity-0 -translate-x-4"
            : "opacity-100 translate-x-0",
        );
      case "slide-up":
        return cn(
          "transition ease-in-out",
          state.isTransitioning
            ? "opacity-0 translate-y-4"
            : "opacity-100 translate-y-0",
        );
      case "scale":
        return cn(
          "transition ease-in-out",
          state.isTransitioning
            ? "opacity-0 scale-95"
            : "opacity-100 scale-100",
        );
      case "fade":
      default:
        return cn(
          "transition-opacity ease-in-out",
          state.isTransitioning ? "opacity-0" : "opacity-100",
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
