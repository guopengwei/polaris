import type * as React from "react";
import { cn } from "~/lib/utils";

type PageHeaderHeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

export function PageHeader({
  title,
  description,
  actions,
  as = "h1",
  size = "sm",
  className,
  titleClassName,
  descriptionClassName,
  actionsClassName,
  mobilePresentation = "shell",
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  as?: PageHeaderHeadingTag;
  size?: "sm" | "md" | "lg";
  className?: string;
  titleClassName?: string;
  descriptionClassName?: string;
  actionsClassName?: string;
  mobilePresentation?: "content" | "shell";
}) {
  const headerGapClass = size === "sm" ? "gap-2" : "gap-3";
  const titleSizeClass = {
    sm: "text-base",
    md: "text-xl",
    lg: "text-2xl",
  }[size];
  const Title = as;

  return (
    <header
      className={cn(
        "flex flex-col sm:flex-row sm:items-start sm:justify-between",
        headerGapClass,
        className,
      )}
    >
      <div className="min-w-0 flex-1 space-y-2">
        <Title
          className={cn(
            "break-words font-semibold",
            titleSizeClass,
            mobilePresentation === "shell" && "sr-only md:not-sr-only",
            titleClassName,
          )}
        >
          {title}
        </Title>
        {description ? (
          <p
            className={cn(
              "text-muted-foreground text-sm",
              mobilePresentation === "shell" && "sr-only md:not-sr-only",
              descriptionClassName,
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div
          className={cn(
            "flex min-w-0 shrink-0 flex-wrap items-center gap-2",
            actionsClassName,
          )}
        >
          {actions}
        </div>
      ) : null}
    </header>
  );
}
