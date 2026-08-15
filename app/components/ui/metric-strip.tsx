import type { ComponentType, ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "~/lib/utils";

export function MetricStrip({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="list"
      data-slot="metric-strip"
      className={cn(
        "grid grid-cols-2 border-border border-y sm:grid-cols-4 md:overflow-hidden md:rounded-xl md:border",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function MetricStripItem({
  label,
  value,
  icon: Icon,
  detail,
  onClick,
  to,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  detail?: ReactNode;
  onClick?: () => void;
  to?: string;
  className?: string;
}) {
  const content = (
    <>
      <div className="flex items-center gap-2 text-muted-foreground text-xs">
        {Icon ? <Icon className="size-4 shrink-0" aria-hidden /> : null}
        <span className="min-w-0 break-words leading-tight">{label}</span>
      </div>
      <div className="mt-1 font-semibold text-foreground text-xl tabular-nums">
        {value}
      </div>
      {detail ? (
        <div className="mt-1 text-muted-foreground text-xs">{detail}</div>
      ) : null}
    </>
  );

  return (
    <div
      role="listitem"
      className={cn(
        "min-w-0 border-border px-3 py-3 odd:border-e even:[&:not(:nth-last-child(-n+2))]:border-b odd:[&:not(:nth-last-child(-n+2))]:border-b sm:border-b-0 sm:border-e sm:last:border-e-0 md:px-4 md:py-4",
        className,
      )}
    >
      {to ? (
        <Link
          to={to}
          className="-m-3 block min-h-11 w-[calc(100%+1.5rem)] rounded-sm p-3 text-start outline-none transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60 md:-m-4 md:w-[calc(100%+2rem)] md:p-4"
        >
          {content}
        </Link>
      ) : onClick ? (
        <button
          type="button"
          onClick={onClick}
          className="-m-3 min-h-11 w-[calc(100%+1.5rem)] p-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60 md:-m-4 md:w-[calc(100%+2rem)] md:p-4"
        >
          {content}
        </button>
      ) : (
        content
      )}
    </div>
  );
}
