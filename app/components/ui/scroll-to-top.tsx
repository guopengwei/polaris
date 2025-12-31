import * as React from "react";
import { ChevronUp } from "lucide-react";

import { cn } from "~/lib/utils";
import { Button } from "~/components/ui/button";
import { useIsMobile } from "~/hooks/use-mobile";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import { useTranslations } from "~/lib/i18n/context";

interface ScrollToTopProps {
  threshold?: number;
  className?: string;
  mobileOnly?: boolean;
}

/**
 * A floating button that appears after scrolling down a threshold amount.
 * Clicking scrolls the page back to the top smoothly.
 * By default, only shown on mobile devices.
 */
export function ScrollToTop({
  threshold = 500,
  className,
  mobileOnly = true,
}: ScrollToTopProps) {
  const { common } = useTranslations();
  const [isVisible, setIsVisible] = React.useState(false);
  const isMobile = useIsMobile();
  const prefersReducedMotion = useReducedMotion();

  React.useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > threshold);
    };

    // Check initial state
    handleScroll();

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [threshold]);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  // Only show on mobile if mobileOnly is true
  if (mobileOnly && !isMobile) {
    return null;
  }

  if (!isVisible) {
    return null;
  }

  return (
    <div
      className={cn(
        "fixed bottom-[calc(env(safe-area-inset-bottom)+6rem)] right-4 z-app-overlay md:bottom-8",
        className,
      )}
    >
      <Button
        variant="secondary"
        size="icon-lg"
        onClick={scrollToTop}
        className="rounded-full shadow-lg"
        aria-label={common.actions.scrollToTop}
      >
        <ChevronUp className="size-5" />
      </Button>
    </div>
  );
}
