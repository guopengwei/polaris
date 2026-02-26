import { ChevronLeftIcon } from "lucide-react";
import { useNavigate } from "react-router";
import { Button } from "./button";
import { cn } from "~/lib/utils";
import { useTranslations } from "~/lib/i18n/context";

interface MobileBackButtonProps {
  className?: string;
  fallbackTo?: string;
  onBack?: () => void;
}

export function MobileBackButton({
  className,
  fallbackTo,
  onBack,
}: MobileBackButtonProps) {
  const navigate = useNavigate();
  const t = useTranslations().common.actions;

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else if (fallbackTo) {
      navigate(fallbackTo);
    } else {
      navigate("/dashboard");
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn("size-10 md:hidden", className)}
      onClick={handleBack}
      aria-label={t.back}
    >
      <ChevronLeftIcon className="size-5" />
    </Button>
  );
}
