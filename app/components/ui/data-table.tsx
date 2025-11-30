import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "~/lib/utils";
import { staggerItem } from "~/lib/motion/patterns";

interface DataTableProps {
  children: ReactNode;
  className?: string;
}

export function DataTable({ children, className }: DataTableProps) {
  return (
    <div className={cn("rounded-md border overflow-hidden", className)}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          {children}
        </table>
      </div>
    </div>
  );
}

interface DataTableHeaderProps {
  children: ReactNode;
  className?: string;
}

export function DataTableHeader({ children, className }: DataTableHeaderProps) {
  return (
    <thead className={cn("bg-muted/50", className)}>
      {children}
    </thead>
  );
}

interface DataTableBodyProps {
  children: ReactNode;
  className?: string;
}

export function DataTableBody({ children, className }: DataTableBodyProps) {
  return (
    <tbody className={cn("divide-y", className)}>
      {children}
    </tbody>
  );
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
        className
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
        "px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider",
        className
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

export function DataTableCell({ children, className, mobileLabel }: DataTableCellProps) {
  return (
    <td
      className={cn(
        "px-4 py-3 text-sm",
        mobileLabel && "flex justify-between items-center sm:table-cell",
        className
      )}
      data-mobile-label={mobileLabel}
    >
      {mobileLabel && (
        <span className="font-medium text-muted-foreground sm:hidden mr-2">
          {mobileLabel}:
        </span>
      )}
      <span>{children}</span>
    </td>
  );
}

interface ResponsiveCardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function ResponsiveCard({ children, className, onClick }: ResponsiveCardProps) {
  return (
    <div
      className={cn(
        "sm:hidden rounded-lg border bg-card p-4 mb-4 space-y-3 transition-colors overflow-hidden",
        onClick && "cursor-pointer hover:bg-muted/50",
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

interface CardFieldProps {
  label: string;
  value: ReactNode;
  className?: string;
}

export function CardField({ label, value, className }: CardFieldProps) {
  return (
    <div className={cn("flex justify-between items-start gap-2", className)}>
      <span className="min-w-0 shrink-0 text-sm font-medium text-muted-foreground">{label}</span>
      <span className="min-w-0 text-sm text-foreground text-right">{value}</span>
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
  index = 0
}: AnimatedDataTableRowProps) {
  return (
    <motion.tr
      variants={staggerItem}
      initial="hidden"
      animate="show"
      custom={index}
      className={cn(
        "transition-colors",
        onClick && "cursor-pointer hover:bg-muted/50",
        className
      )}
      onClick={onClick}
      whileHover={onClick ? { backgroundColor: "rgba(0,0,0,0.02)" } : undefined}
    >
      {children}
    </motion.tr>
  );
}

interface AnimatedResponsiveCardProps extends ResponsiveCardProps {
  index?: number;
}

export function AnimatedResponsiveCard({
  children,
  className,
  onClick,
  index = 0
}: AnimatedResponsiveCardProps) {
  return (
    <motion.div
      variants={staggerItem}
      initial="hidden"
      animate="show"
      custom={index}
      whileHover={onClick ? { y: -2, boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)" } : undefined}
      whileTap={onClick ? { scale: 0.98 } : undefined}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className={cn(
        "sm:hidden rounded-lg border bg-card p-4 mb-4 space-y-3 transition-colors overflow-hidden",
        onClick && "cursor-pointer hover:bg-muted/50",
        className
      )}
      onClick={onClick}
    >
      {children}
    </motion.div>
  );
}
