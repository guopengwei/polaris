import { Link } from "react-router";
import { ArrowRightIcon } from "lucide-react";
import { Card, CardContent } from "./card";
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
    <Card className={cn("md:hidden border-primary/20 bg-primary/5 shadow-none", className)}>
      <CardContent className="pt-4 space-y-3">
        <p className="text-sm leading-relaxed text-foreground/90 font-medium">{summary}</p>
        <Button 
          size="sm" 
          className="w-full justify-between group" 
          asChild={!!nextStepTo} 
          onClick={nextStepOnClick}
        >
          {nextStepTo ? (
            <Link to={nextStepTo}>
              {nextStepLabel}
              <ArrowRightIcon className="size-4 ml-2 transition-transform group-hover:translate-x-1" />
            </Link>
          ) : (
            <>
              {nextStepLabel}
              <ArrowRightIcon className="size-4 ml-2 transition-transform group-hover:translate-x-1" />
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
