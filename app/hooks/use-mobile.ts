import * as React from "react";

import {
  BREAKPOINTS,
  type Breakpoint,
  MOBILE_BREAKPOINT,
} from "~/lib/constants/breakpoints";

/**
 * Hook to detect if the current viewport is mobile-sized.
 * Uses the unified MOBILE_BREAKPOINT (768px) for consistency.
 */
export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(
    undefined,
  );

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    mql.addEventListener("change", onChange);
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return !!isMobile;
}

/**
 * Hook to detect if the current viewport is below a specific breakpoint.
 * @param breakpoint - The breakpoint to check against (sm, md, lg, xl, 2xl)
 */
export function useBreakpoint(breakpoint: Breakpoint) {
  const [isBelow, setIsBelow] = React.useState<boolean | undefined>(undefined);
  const breakpointValue = BREAKPOINTS[breakpoint];

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpointValue - 1}px)`);
    const onChange = () => {
      setIsBelow(window.innerWidth < breakpointValue);
    };
    mql.addEventListener("change", onChange);
    setIsBelow(window.innerWidth < breakpointValue);
    return () => mql.removeEventListener("change", onChange);
  }, [breakpointValue]);

  return !!isBelow;
}
