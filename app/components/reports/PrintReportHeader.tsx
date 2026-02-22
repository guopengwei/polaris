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
    <header
      className={cn(
        "print-avoid-break relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm",
        className,
      )}
    >
      <div className="-mx-5 -mt-5 mb-4 h-1 bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-500" />
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0 space-y-3">
          <div className="flex items-start gap-3">
            <img src={logoSrc} alt="" className="h-7 w-auto object-contain" />
            <div className="min-w-0 space-y-1">
              <h1 className="break-words font-semibold text-slate-900 text-xl tracking-tight">
                {title}
              </h1>
              {subtitle ? (
                <p className="text-slate-600 text-sm">{subtitle}</p>
              ) : null}
            </div>
          </div>
          <p className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-medium text-[11px] text-slate-600">
            {tagline}
          </p>
        </div>

        <dl className="grid max-w-[24rem] grid-cols-1 gap-2 text-xs sm:grid-cols-2">
          {rows.map((row, index) => (
            <div
              key={`${row.label}-${index}`}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
            >
              <dt className="truncate font-medium text-[11px] text-slate-500 uppercase tracking-wide">
                {row.label}
              </dt>
              <dd className="mt-0.5 break-words font-semibold text-slate-900">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </header>
  );
}
