import type { ReactNode } from "react";
import { cn } from "~/lib/utils";

export type PrintReportHeaderRow = {
  label: string;
  value: ReactNode;
};

type PrintReportHeaderProps = {
  title: string;
  subtitle?: string;
  tagline: string;
  rows: PrintReportHeaderRow[];
  className?: string;
  logoSrc?: string;
};

export function PrintReportHeader({
  title,
  subtitle,
  tagline,
  rows,
  className,
  logoSrc = "/polaris-logo.svg",
}: PrintReportHeaderProps) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-3">
            <img
              src={logoSrc}
              alt="Polaris"
              className="h-7 w-auto object-contain"
            />
            <div className="min-w-0">
              <h1 className="break-words font-semibold text-2xl tracking-tight">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-1 text-gray-500 text-sm">{subtitle}</p>
              ) : null}
            </div>
          </div>
          <p className="text-gray-500 text-xs">{tagline}</p>
        </div>

        <dl className="grid max-w-[22rem] grid-cols-[auto,1fr] gap-x-4 gap-y-1 text-xs">
          {rows.map((row) => (
            <div key={row.label} className="contents">
              <dt className="text-gray-500">{row.label}</dt>
              <dd className="break-words text-right font-medium text-gray-900">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <hr className="border-gray-200" />
    </div>
  );
}
