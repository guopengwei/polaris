import { type ReactNode } from "react";
import { cn } from "~/lib/utils";

interface DataTableProps {
  children: ReactNode;
  className?: string;
}

export function DataTable({ children, className }: DataTableProps) {
  return (
    <div className={cn("overflow-hidden rounded-md border", className)}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">{children}</table>
      </div>
    </div>
  );
}

interface DataTableHeaderProps {
  children: ReactNode;
  className?: string;
}

export function DataTableHeader({ children, className }: DataTableHeaderProps) {
  return <thead className={cn("bg-muted/50", className)}>{children}</thead>;
}

interface DataTableBodyProps {
  children: ReactNode;
  className?: string;
}

export function DataTableBody({ children, className }: DataTableBodyProps) {
  return <tbody className={cn("divide-y", className)}>{children}</tbody>;
}

interface DataTableRowProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function DataTableRow({ children, className, onClick }: DataTableRowProps) {
  return (
    <tr
      className={cn(
        "transition-colors",
        onClick && "cursor-pointer hover:bg-muted/50",
        className,
      )}
      onClick={onClick}
    >
      {children}
    </tr>
  );
}

interface DataTableHeadProps {
  children: ReactNode;
  className?: string;
}

export function DataTableHead({ children, className }: DataTableHeadProps) {
  return (
    <th
      className={cn(
        "px-4 py-3 text-left font-medium text-muted-foreground text-xs uppercase tracking-wider",
        className,
      )}
    >
      {children}
    </th>
  );
}

interface DataTableCellProps {
  children: ReactNode;
  className?: string;
  mobileLabel?: string;
}

export function DataTableCell({
  children,
  className,
  mobileLabel,
}: DataTableCellProps) {
  return (
    <td
      className={cn(
        "px-4 py-3 text-sm",
        mobileLabel && "flex items-center justify-between md:table-cell",
        className,
      )}
      data-mobile-label={mobileLabel}
    >
      {mobileLabel && (
        <span className="mr-2 font-medium text-muted-foreground md:hidden">
          {mobileLabel}:
        </span>
      )}
      <span>{children}</span>
    </td>
  );
}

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
  return (
    <div
      data-slot="mobile-record"
      className={cn(
        "min-w-0 divide-y divide-border px-1 py-2 transition-colors md:hidden",
        onClick &&
          "min-h-11 cursor-pointer hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50",
        className,
      )}
      onClick={onClick}
      onKeyDown={(event) => {
        if (onClick && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onClick();
        }
      }}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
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

interface AnimatedDataTableRowProps extends DataTableRowProps {
 index?: number;
}

export function AnimatedDataTableRow({
 children,
 className,
 onClick,
 index: _index = 0,
}: AnimatedDataTableRowProps) {
  return (
    <tr
      className={cn(
        "transition-colors",
        onClick && "cursor-pointer hover:bg-muted/50",
        className,
      )}
      onClick={onClick}
    >
      {children}
    </tr>
  );
}

interface AnimatedMobileRecordProps extends MobileRecordProps {
 index?: number;
}

export function AnimatedMobileRecord({
 children,
 className,
 onClick,
 index: _index = 0,
}: AnimatedMobileRecordProps) {
  return (
    <div
      data-slot="mobile-record"
      className={cn(
        "min-w-0 divide-y divide-border px-1 py-2 transition-colors md:hidden",
        onClick &&
          "min-h-11 cursor-pointer hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50",
        className,
      )}
      onClick={onClick}
      onKeyDown={(event) => {
        if (onClick && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onClick();
        }
      }}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {children}
    </div>
  );
}
