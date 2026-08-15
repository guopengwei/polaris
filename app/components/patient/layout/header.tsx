import { CalendarCheck2Icon, UsersIcon } from "lucide-react";
import type { ReactNode } from "react";
import { memo } from "react";
import { Link } from "react-router";
import { CreditBalanceBadge } from "~/components/layout/credit-balance-badge";
import { DashboardTopBar } from "~/components/layout/dashboard-top-bar";
import { Button } from "~/components/ui/button";
import { useAuthUser } from "~/hooks/use-auth-user";
import { useTranslations } from "~/lib/i18n/context";

type PatientHeaderProps = {
  greeting: string;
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
  careTeamSummary,
  quickActions = [],
}: PatientHeaderProps) {
  const auth = useAuthUser();
  const creditSummary = "creditSummary" in auth ? auth.creditSummary : null;
  const paidCredits = creditSummary?.balance ?? 0;
  const freeTrialCredits = creditSummary?.freeTrialRemaining ?? 0;
  const showCreditBalance = creditSummary !== null;

  return (
    <DashboardTopBar
      mobileContext={
        <div className="flex w-max min-w-full items-center gap-2 px-3 py-2">
          <div className="inline-flex min-h-11 max-w-[70vw] shrink-0 items-center rounded-full border border-primary/20 bg-primary/5 px-4 py-2">
            <span className="truncate font-semibold text-foreground text-sm">
              {greeting}
            </span>
          </div>
          <CareTeamSummaryPill summary={careTeamSummary} />
          {showCreditBalance ? (
            <CreditBalanceBadge
              balance={paidCredits}
              freeTrialCredits={freeTrialCredits}
              className="min-h-11 shrink-0"
            />
          ) : null}
        </div>
      }
    >
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="inline-flex min-h-11 max-w-full items-center rounded-full border border-primary/20 bg-primary/5 px-4 py-2">
          <span className="truncate font-semibold text-foreground text-sm">
            {greeting}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CareTeamSummaryPill summary={careTeamSummary} />
          {showCreditBalance ? (
            <CreditBalanceBadge
              balance={paidCredits}
              freeTrialCredits={freeTrialCredits}
            />
          ) : null}
        </div>
      </div>

      {quickActions.length > 0 ? (
        <div className="hidden md:block">
          <QuickActionsRow actions={quickActions} />
        </div>
      ) : null}
    </DashboardTopBar>
  );
});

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
    <div className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border/70 bg-background px-4 py-2 text-muted-foreground text-xs shadow-sm">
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
      <div className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border/60 bg-background px-3 text-muted-foreground text-sm shadow-sm">
        <CalendarCheck2Icon className="size-3.5" aria-hidden />
        <span className="font-medium">{t.quickActions}</span>
      </div>
      {actions.map((action) => (
        <Button
          key={action.to}
          variant="outline"
          size="sm"
          className="min-h-10 gap-2 shadow-sm"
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
