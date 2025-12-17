import * as React from "react";
import { ChevronUp } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

import { cn } from "~/lib/utils";
import { Button } from "~/components/ui/button";
import { useIsMobile } from "~/hooks/use-mobile";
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
      behavior: "smooth",
    });
  };

  // Only show on mobile if mobileOnly is true
  if (mobileOnly && !isMobile) {
    return null;
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.8 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          className={cn(
            "fixed bottom-24 right-4 z-40 md:bottom-8",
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
        </motion.div>
      )}
    </AnimatePresence>
  );
}
