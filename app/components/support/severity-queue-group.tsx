import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Badge } from "~/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import type { AttentionSeverity } from "~/lib/constants/attention";

const severityColors: Record<AttentionSeverity, string> = {
  critical: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-yellow-500",
  low: "bg-gray-500",
};

const severityTextColors: Record<AttentionSeverity, string> = {
  critical: "text-destructive dark:text-destructive",
  high: "text-orange-700 dark:text-orange-400",
  medium: "text-warning dark:text-warning",
  low: "text-muted-foreground dark:text-muted-foreground",
};

export function SeverityQueueGroup({
  severity,
  label,
  count,
  children,
  defaultOpen = false,
}: {
  severity: AttentionSeverity;
  label: string;
  count: number;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  if (count === 0) return null;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="space-y-2">
      <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg bg-muted/30 px-4 py-2 hover:bg-muted/50">
        <div className="flex items-center gap-3">
          <div className={`size-2 rounded-full ${severityColors[severity]}`} />
          <span className={`font-semibold ${severityTextColors[severity]}`}>
            {label}
          </span>
          <Badge variant="secondary" className="ml-2">
            {count}
          </Badge>
        </div>
        {isOpen ? (
          <ChevronDown className="size-4 text-muted-foreground" />
        ) : (
          <ChevronRight className="size-4 text-muted-foreground" />
        )}
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}
