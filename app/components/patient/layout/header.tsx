import { format, parseISO } from "date-fns";
import { CalendarCheck2Icon, SparklesIcon, UsersIcon } from "lucide-react";
import type { ReactNode } from "react";
import { memo, useMemo } from "react";
import { Link } from "react-router";
import { Breadcrumbs } from "~/components/admin/layout/breadcrumbs";
import { Button } from "~/components/ui/button";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getDateFnsLocale } from "~/lib/i18n/date-fns";
import { cn } from "~/lib/utils";

type PatientHeaderProps = {
  greeting: string;
  assistantActive: boolean;
  lastAssistantSession?: string | null;
  assistantPrompts?: number;
  assistantResponses?: number;
  careTeamSummary: {
    supportTeamMembers: number;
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
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="text-sm">
            <span className="font-medium text-muted-foreground">
              {greeting}
            </span>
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
  const t = useTranslations().dashboard.header;
  const { language } = useI18n();
  const dateFnsLocale = useMemo(() => getDateFnsLocale(language), [language]);
  const label = assistantActive ? t.assistant.ready : t.assistant.inactive;
  const timestamp = useMemo(() => {
    if (!lastAssistantSession) {
      return null;
    }
    try {
      return format(parseISO(lastAssistantSession), "PP p", {
        locale: dateFnsLocale,
      });
    } catch {
      return lastAssistantSession;
    }
  }, [dateFnsLocale, lastAssistantSession]);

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
          · {t.assistant.lastSessionTemplate.replace("{timestamp}", timestamp)}
        </span>
      )}
      <span className="hidden gap-2 text-muted-foreground sm:inline-flex">
        <span>
          {t.assistant.promptsTemplate.replace(
            "{count}",
            String(assistantPrompts),
          )}
        </span>
        <span>
          {t.assistant.repliesTemplate.replace(
            "{count}",
            String(assistantResponses),
          )}
        </span>
      </span>
    </span>
  );
}

function CareTeamSummaryPill({
  summary,
}: {
  summary: { supportTeamMembers: number };
}) {
  const t = useTranslations().dashboard.header;
  const memberCount = summary.supportTeamMembers;
  const memberLabel =
    memberCount === 1
      ? t.careCircle.membersSingular.replace("{count}", String(memberCount))
      : t.careCircle.membersPlural.replace("{count}", String(memberCount));

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-muted/40 px-4 py-1.5 text-muted-foreground text-xs">
      <UsersIcon className="size-3.5" aria-hidden />
      <span className="font-medium text-foreground">{t.careCircle.label}</span>
      <span className="text-foreground">{memberLabel}</span>
    </div>
  );
}

function QuickActionsRow({
  actions,
}: {
  actions: Array<{ label: string; to: string; icon?: ReactNode }>;
}) {
  const t = useTranslations().dashboard.header;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wide">
        <CalendarCheck2Icon className="size-3.5" aria-hidden />
        {t.quickActions}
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
