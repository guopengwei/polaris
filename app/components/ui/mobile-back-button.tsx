import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router";

import { Button } from "~/components/ui/button";
import { useIsMobile } from "~/hooks/use-mobile";

interface MobileBackButtonProps {
  fallbackPath?: string;
  className?: string;
  label?: string;
}

/**
 * A back button that only shows on mobile devices.
 * Uses browser history by default, falls back to a specified path if no history.
 */
export function MobileBackButton({
  fallbackPath = "/dashboard",
  className,
  label,
}: MobileBackButtonProps) {
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  if (!isMobile) return null;

  const handleBack = () => {
    // Check if we have history to go back to
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallbackPath);
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon-lg"
      onClick={handleBack}
      className={className}
      aria-label={label || "Go back"}
    >
      <ChevronLeft className="size-5" />
      {label && <span className="sr-only">{label}</span>}
    </Button>
  );
}
