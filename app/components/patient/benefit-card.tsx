import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

type BenefitCardProps = {
  title: string;
  description: string;
  icon: ReactNode;
  highlight?: string;
  className?: string;
};

export function BenefitCard({
  title,
  description,
  highlight,
  icon,
  className,
}: BenefitCardProps) {
  return (
    <div
      className={cn(
        "flex h-full flex-col gap-3 rounded-2xl border border-border/70 bg-card/70 p-5 shadow-sm transition hover:border-primary/60 hover:shadow-md",
        className,
      )}
    >
      <div className="flex items-center gap-3 text-primary">
        <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
          {icon}
        </div>
        {highlight ? (
          <span className="rounded-full bg-primary/10 px-3 py-1 font-semibold text-primary text-xs uppercase tracking-wide">
            {highlight}
          </span>
        ) : null}
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold text-foreground text-lg">{title}</h3>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}
