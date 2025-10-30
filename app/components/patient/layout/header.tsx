import { SparklesIcon } from "lucide-react";
import { memo } from "react";
import { Breadcrumbs } from "~/components/admin/layout/breadcrumbs";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { cn } from "~/lib/utils";

type PatientHeaderProps = {
  greeting: string;
  assistantActive: boolean;
  lastAssistantSession?: string | null;
};

export const PatientHeader = memo(function PatientHeader({
  greeting,
  assistantActive,
  lastAssistantSession,
}: PatientHeaderProps) {
  return (
    <header className="flex flex-col gap-3 border-border/60 border-b bg-background/60 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="flex items-center gap-3 text-sm">
        <SidebarTrigger className="-ml-1.5 sm:-ml-0" />
        <Separator orientation="vertical" className="hidden h-5 sm:block" />
        <Breadcrumbs />
        <Separator orientation="vertical" className="hidden h-5 lg:block" />
        <span className="hidden text-muted-foreground sm:block">
          {greeting}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <AssistantGlance
          assistantActive={assistantActive}
          lastAssistantSession={lastAssistantSession}
        />
        <ColorSchemeToggle />
      </div>
    </header>
  );
});

function AssistantGlance({
  assistantActive,
  lastAssistantSession,
}: {
  assistantActive: boolean;
  lastAssistantSession?: string | null;
}) {
  const label = assistantActive ? "Assistant ready" : "Assistant inactive";
  const timestamp =
    lastAssistantSession && new Date(lastAssistantSession).toLocaleString();

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs shadow-sm",
        assistantActive
          ? "border-primary/40 bg-primary/10 text-primary"
          : "border-border/70 text-muted-foreground",
      )}
      aria-live="polite"
    >
      <SparklesIcon className="size-3.5" aria-hidden="true" />
      <span className="font-medium">{label}</span>
      {timestamp && (
        <span className="hidden text-muted-foreground sm:block">
          · Last session {timestamp}
        </span>
      )}
    </span>
  );
}
