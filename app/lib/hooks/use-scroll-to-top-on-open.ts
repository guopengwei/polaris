import { useCallback } from "react";

export function useScrollToTopOnOpen() {
  return useCallback((open: boolean) => {
    if (!open) {
      return;
    }

    if (typeof window === "undefined") {
      return;
    }

    if (window.scrollY === 0) {
      return;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
}
