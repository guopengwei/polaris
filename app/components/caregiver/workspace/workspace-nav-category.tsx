import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";

export function WorkspaceNavCategory({
  label,
  children,
  defaultOpen = true,
}: {
  label: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="space-y-1">
      <CollapsibleTrigger className="flex w-full items-center justify-between px-2 py-1.5 font-semibold text-[10px] text-muted-foreground uppercase tracking-wider transition-colors hover:text-foreground">
        {label}
        {isOpen ? (
          <ChevronDown className="size-3" />
        ) : (
          <ChevronRight className="size-3" />
        )}
      </CollapsibleTrigger>
      <CollapsibleContent className="ms-1 space-y-1 border-border/40 border-s ps-2">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
