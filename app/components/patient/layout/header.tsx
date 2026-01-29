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
  const creditSummary = auth.creditSummary;
  const paidCredits = creditSummary?.balance ?? 0;
  const freeTrialCredits = creditSummary?.freeTrialRemaining ?? 0;
  const showCreditBalance = creditSummary !== null;

  return (
    <DashboardTopBar>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="text-sm">
          <span className="font-medium text-muted-foreground">{greeting}</span>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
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
      <div className="inline-flex items-center gap-2 font-medium text-muted-foreground text-sm">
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
