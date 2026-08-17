import type { ReactNode } from "react";

import { PageHeader } from "~/components/layout/page-header";
import { Card, CardHeader } from "~/components/ui/card";
import { cn } from "~/lib/utils";

type DashboardFeatureHeroProps = {
  badgeIcon: ReactNode;
  badgeLabel: ReactNode;
  title: ReactNode;
  description: ReactNode;
  actions?: ReactNode;
  className?: string;
  pageHeaderClassName?: string;
  titleClassName?: string;
  descriptionClassName?: string;
  mobilePresentation?: "content" | "shell";
};

export function DashboardFeatureHero({
  badgeIcon,
  badgeLabel,
  title,
  description,
  actions,
  className,
  pageHeaderClassName,
  titleClassName,
  descriptionClassName,
  mobilePresentation = "shell",
}: DashboardFeatureHeroProps) {
  return (
    <Card
      className={cn(
        "overflow-hidden border border-border/60 bg-muted/20 shadow-sm dark:bg-muted/10",
        className,
      )}
    >
      <CardHeader className="pb-4">
        <div className="space-y-3">
          <div className="hidden items-center gap-2 rounded-full bg-background px-3 py-1 font-semibold text-foreground text-xs shadow-sm ring-1 ring-border/60 md:inline-flex dark:bg-background/40">
            {badgeIcon}
            {badgeLabel}
          </div>
          <PageHeader
            size="lg"
            title={title}
            description={description}
            actions={actions}
            mobilePresentation={mobilePresentation}
            className={pageHeaderClassName}
            titleClassName={cn(
              "text-2xl leading-none sm:text-3xl",
              titleClassName,
            )}
            descriptionClassName={cn(
              "max-w-3xl text-base text-muted-foreground leading-relaxed",
              descriptionClassName,
            )}
          />
        </div>
      </CardHeader>
    </Card>
  );
}
