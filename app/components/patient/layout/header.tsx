import { CalendarCheck2Icon, SparklesIcon, UsersIcon } from "lucide-react";
import type { ReactNode } from "react";
import { memo } from "react";
import { Link } from "react-router";
import { Breadcrumbs } from "~/components/admin/layout/breadcrumbs";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { Button } from "~/components/ui/button";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { cn } from "~/lib/utils";

type PatientHeaderProps = {
  greeting: string;
  assistantActive: boolean;
  lastAssistantSession?: string | null;
  assistantPrompts?: number;
  assistantResponses?: number;
  careMode: "patient" | "caregiver";
  onCareModeChange: (mode: "patient" | "caregiver") => void;
  careTeamSummary: {
    caregivers: number;
    supportTeam: number;
  };
  quickActions?: Array<{
    label: string;
    to: string;
    icon?: ReactNode;
  }>;
};

export const PatientHeader = memo(function PatientHeader({
  greeting,
  assistantActive,
  lastAssistantSession,
  assistantPrompts = 0,
  assistantResponses = 0,
  careMode,
  onCareModeChange,
  careTeamSummary,
  quickActions = [],
}: PatientHeaderProps) {
  return (
    <header className="border-border/60 border-b bg-background/60 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm">
            <SidebarTrigger className="-ml-1.5 sm:-ml-0" />
            <Separator orientation="vertical" className="hidden h-5 sm:block" />
            <Breadcrumbs />
          </div>
          <div className="flex items-center gap-2">
            <AssistantGlance
              assistantActive={assistantActive}
              lastAssistantSession={lastAssistantSession}
              assistantPrompts={assistantPrompts}
              assistantResponses={assistantResponses}
            />
            <ColorSchemeToggle />
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-medium text-muted-foreground">
              {greeting}
            </span>
            <CareModeToggle value={careMode} onChange={onCareModeChange} />
          </div>
          <CareTeamSummaryPill summary={careTeamSummary} />
        </div>

        {quickActions.length > 0 ? (
          <QuickActionsRow actions={quickActions} />
        ) : null}
      </div>
    </header>
  );
});

function AssistantGlance({
  assistantActive,
  lastAssistantSession,
  assistantPrompts,
  assistantResponses,
}: {
  assistantActive: boolean;
  lastAssistantSession?: string | null;
  assistantPrompts: number;
  assistantResponses: number;
}) {
  const label = assistantActive ? "Assistant ready" : "Assistant inactive";
  const timestamp =
    lastAssistantSession && new Date(lastAssistantSession).toLocaleString();

  return (
    <span
      className={cn(
        "inline-flex items-center gap-3 rounded-full border px-3 py-1.5 text-xs shadow-sm",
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
      <span className="hidden gap-2 text-muted-foreground sm:inline-flex">
        <span>Prompts {assistantPrompts}</span>
        <span>Replies {assistantResponses}</span>
      </span>
    </span>
  );
}

function CareModeToggle({
  value,
  onChange,
}: {
  value: "patient" | "caregiver";
  onChange: (mode: "patient" | "caregiver") => void;
}) {
  const modes: Array<{ id: "patient" | "caregiver"; label: string }> = [
    { id: "patient", label: "Patient view" },
    { id: "caregiver", label: "Support team view" },
  ];

  return (
    <fieldset className="inline-flex rounded-full border border-border/60 bg-background/60 p-1 text-xs shadow-sm">
      <legend className="sr-only">
        Toggle between patient and support team view
      </legend>
      {modes.map((mode) => {
        const isActive = value === mode.id;
        return (
          <button
            key={mode.id}
            type="button"
            onClick={() => onChange(mode.id)}
            aria-pressed={isActive}
            className={cn(
              "rounded-full px-3 py-1.5 font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted/40",
            )}
          >
            {mode.label}
          </button>
        );
      })}
    </fieldset>
  );
}

function CareTeamSummaryPill({
  summary,
}: {
  summary: { caregivers: number; supportTeam: number };
}) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-muted/40 px-4 py-1.5 text-muted-foreground text-xs">
      <UsersIcon className="size-3.5" aria-hidden />
      <span className="font-medium text-foreground">Care circle</span>
      <span>{summary.caregivers} support team members</span>
      <span aria-hidden>•</span>
      <span>{summary.supportTeam} clinical partners</span>
    </div>
  );
}

function QuickActionsRow({
  actions,
}: {
  actions: Array<{ label: string; to: string; icon?: ReactNode }>;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wide">
        <CalendarCheck2Icon className="size-3.5" aria-hidden />
        Quick actions
      </div>
      {actions.map((action) => (
        <Button
          key={action.to}
          variant="outline"
          size="sm"
          className="gap-2"
          asChild
        >
          <Link to={action.to} prefetch="intent">
            {action.icon ?? null}
            <span className="font-medium">{action.label}</span>
          </Link>
        </Button>
      ))}
    </div>
  );
}
