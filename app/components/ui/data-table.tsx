import type { ReactNode } from "react";
import { cn } from "~/lib/utils";

interface MobileRecordProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function MobileRecord({
  children,
  className,
  onClick,
}: MobileRecordProps) {
  const recordClass = cn(
    "min-w-0 divide-y divide-border px-1 py-2 transition-colors md:hidden",
    onClick &&
      "block min-h-11 w-full cursor-pointer text-start hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50",
    className,
  );
  return onClick ? (
    <button
      data-slot="mobile-record"
      type="button"
      className={recordClass}
      onClick={onClick}
    >
      {children}
    </button>
  ) : (
    <div data-slot="mobile-record" className={recordClass}>
      {children}
    </div>
  );
}

interface MobileRecordFieldProps {
  label: string;
  value: ReactNode;
  className?: string;
}

export function MobileRecordField({
  label,
  value,
  className,
}: MobileRecordFieldProps) {
  return (
    <div
      data-slot="mobile-record-field"
      className={cn(
        "flex min-h-11 items-start justify-between gap-3 border-border py-3",
        className,
      )}
    >
      <span className="min-w-0 max-w-[45%] shrink-0 break-words font-medium text-muted-foreground text-sm">
        {label}
      </span>
      <span className="min-w-0 break-words text-end text-foreground text-sm">
        {value}
      </span>
    </div>
  );
}

// ============================================================================
// ANIMATED VERSIONS
// ============================================================================
