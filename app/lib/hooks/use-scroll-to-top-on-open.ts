import { useCallback } from "react";
import { useReducedMotion } from "~/hooks/use-reduced-motion";

export function useScrollToTopOnOpen() {
  const prefersReducedMotion = useReducedMotion();

  return useCallback(
    (open: boolean) => {
      if (!open) {
        return;
      }

      if (typeof window === "undefined") {
        return;
      }

      if (window.scrollY === 0) {
        return;
      }

      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    },
    [prefersReducedMotion],
  );
}
