import type { ReactNode } from "react";
import { Link } from "react-router";

import { Button } from "~/components/ui/button";

type CoachStateProps = {
  title: string;
  description: string;
  action?: {
    label: string;
    to: string;
  };
  children?: ReactNode;
};

export function CoachState({
  title,
  description,
  action,
  children,
}: CoachStateProps) {
  return (
    <div className="space-y-4 rounded-xl border border-border/60 border-dashed bg-muted/20 p-6 text-sm">
      <div className="space-y-1">
        <h3 className="font-semibold text-base text-foreground">{title}</h3>
        <p className="text-muted-foreground leading-relaxed">{description}</p>
      </div>
      {children ? <div className="space-y-3">{children}</div> : null}
      {action ? (
        <Button size="sm" className="gap-2 self-start" asChild>
          <Link to={action.to} prefetch="intent">
            {action.label}
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
