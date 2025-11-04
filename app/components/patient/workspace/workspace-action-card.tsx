import type { ReactNode } from "react";
import { Link } from "react-router";

import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";

type WorkspaceActionCardProps = {
  title: string;
  description: string;
  icon?: ReactNode;
  className?: string;
  cta?: {
    label: string;
    to: string;
  };
};

export function WorkspaceActionCard({
  title,
  description,
  icon,
  className,
  cta,
}: WorkspaceActionCardProps) {
  return (
    <div
      className={cn(
        "flex gap-3 rounded-xl border border-border/40 bg-background/70 p-4",
        className,
      )}
    >
      {icon ? (
        <span className="mt-1 flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
          {icon}
        </span>
      ) : null}
      <div className="flex flex-1 flex-col gap-2">
        <div className="space-y-1">
          <p className="font-medium text-foreground text-sm">{title}</p>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {description}
          </p>
        </div>
        {cta ? (
          <Button
            variant="link"
            size="sm"
            className="px-0 text-primary"
            asChild
          >
            <Link to={cta.to}>{cta.label}</Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
