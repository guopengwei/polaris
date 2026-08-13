import { ArrowRightIcon } from "lucide-react";
import { Link } from "react-router";
import { Button } from "./button";
import { cn } from "~/lib/utils";

interface MobilePageSummaryProps {
  summary: string;
  nextStepLabel: string;
  nextStepTo?: string;
  nextStepOnClick?: () => void;
  className?: string;
}

export function MobilePageSummary({
  summary,
  nextStepLabel,
  nextStepTo,
  nextStepOnClick,
  className,
}: MobilePageSummaryProps) {
  return (
    <div
      data-slot="mobile-page-summary"
      className={cn(
        "flex items-start justify-between gap-3 border-primary/20 border-y bg-primary/5 py-2 ps-3 pe-1 md:hidden",
        className,
      )}
    >
      <p className="min-w-0 py-2 font-medium text-sm leading-relaxed">
        {summary}
      </p>
      <Button
        size="sm"
        variant="ghost"
        type={nextStepTo ? undefined : "button"}
        className="min-h-11 max-w-[45%] shrink-0 gap-1 whitespace-normal px-2 text-end text-primary leading-tight"
        asChild={Boolean(nextStepTo)}
        onClick={nextStepOnClick}
      >
        {nextStepTo ? (
          <Link to={nextStepTo}>
            {nextStepLabel}
            <ArrowRightIcon className="size-4 rtl:rotate-180" aria-hidden />
          </Link>
        ) : (
          <>
            {nextStepLabel}
            <ArrowRightIcon className="size-4 rtl:rotate-180" aria-hidden />
          </>
        )}
      </Button>
    </div>
  );
}
