import { useEffect, useRef, useState } from "react";
import { useRevalidator } from "react-router";
import { MOBILE_BREAKPOINT } from "~/lib/constants/breakpoints";
import { createLogger } from "~/lib/observability/logger";

const logger = /* @__PURE__ */ createLogger("use-pull-to-refresh");

interface UsePullToRefreshOptions {
  onRefresh?: () => void | Promise<void>;
  threshold?: number;
  disabled?: boolean;
}

export function usePullToRefresh({
  onRefresh,
  threshold = 80,
  disabled = false,
}: UsePullToRefreshOptions = {}) {
  const revalidator = useRevalidator();
  const [isPulling, setIsPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const startY = useRef(0);
  const currentY = useRef(0);
  const isTrackingPullRef = useRef(false);
  const pullDistanceRef = useRef(0);
  const onRefreshRef = useRef(onRefresh);
  const thresholdRef = useRef(threshold);
  const revalidateRef = useRef(revalidator.revalidate);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    thresholdRef.current = threshold;
  }, [threshold]);

  useEffect(() => {
    revalidateRef.current = revalidator.revalidate;
  }, [revalidator.revalidate]);

  useEffect(() => {
    if (disabled || typeof window === "undefined") return;

    // Only enable on mobile devices
    const isMobile = window.matchMedia(
      `(max-width: ${MOBILE_BREAKPOINT - 1}px)`,
    ).matches;
    if (!isMobile) return;

    let rafId: number | null = null;

    const handleTouchStart = (e: TouchEvent) => {
      // Only trigger if at the top of the page
      if (window.scrollY > 0) return;

      const target = e.target as HTMLElement;
      // Don't trigger on scrollable elements
      if (target.closest("[data-pull-to-refresh-disable]")) return;

      startY.current = e.touches[0]?.clientY ?? 0;
      currentY.current = startY.current;
      isTrackingPullRef.current = true;
      pullDistanceRef.current = 0;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isTrackingPullRef.current || window.scrollY > 0) return;

      currentY.current = e.touches[0]?.clientY ?? 0;
      const distance = currentY.current - startY.current;

      if (distance > 0) {
        // Prevent default scrolling when pulling down
        e.preventDefault();

        // Use easing for pull distance (diminishing returns)
        const nextThreshold = thresholdRef.current;
        const easedDistance = Math.min(
          distance * 0.5,
          nextThreshold + (distance - nextThreshold) * 0.2,
        );
        pullDistanceRef.current = easedDistance;

        if (rafId) {
          cancelAnimationFrame(rafId);
        }

        rafId = requestAnimationFrame(() => {
          setPullDistance(easedDistance);
          setIsPulling(easedDistance > 0);
        });
      }
    };

    const handleTouchEnd = async () => {
      const reachedThreshold = pullDistanceRef.current >= thresholdRef.current;

      if (reachedThreshold) {
        // Trigger refresh
        try {
          const refresh = onRefreshRef.current;
          if (refresh) {
            setIsManualRefreshing(true);
            await refresh();
          } else {
            revalidateRef.current();
          }
        } catch (error) {
          logger.error("Pull-to-refresh failed", undefined, error);
        } finally {
          setIsManualRefreshing(false);
        }
      }

      // Reset state
      startY.current = 0;
      currentY.current = 0;
      isTrackingPullRef.current = false;
      pullDistanceRef.current = 0;
      setPullDistance(0);
      setIsPulling(false);

      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    document.addEventListener("touchstart", handleTouchStart, {
      passive: true,
    });
    document.addEventListener("touchmove", handleTouchMove, {
      passive: false,
    });
    document.addEventListener("touchend", handleTouchEnd);

    return () => {
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);

      if (rafId) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [disabled]);

  return {
    isPulling,
    pullDistance,
    isRefreshing: isManualRefreshing || revalidator.state === "loading",
  };
}
