import type { ColumnDef, Row, Table } from "@tanstack/react-table";
import type { ReactNode } from "react";
import { DataTable } from "~/components/admin/data-table";
import { useIsMobile } from "~/hooks/use-mobile";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

type RenderMobileRow<TData> = (row: Row<TData>) => ReactNode;

interface ResponsiveDataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  table: Table<TData>;
  emptyMessage?: string;
  renderMobileRow?: RenderMobileRow<TData>;
  className?: string;
}

export function ResponsiveDataTable<TData, TValue>({
  columns,
  table,
  emptyMessage,
  renderMobileRow,
  className,
}: ResponsiveDataTableProps<TData, TValue>) {
  const { common } = useTranslations();
  const isMobile = useIsMobile();

  if (isMobile && renderMobileRow) {
    const rows = table.getRowModel().rows;
    if (rows.length === 0) {
      return (
        <div
          className={cn(
            "border-border border-y py-8 text-center text-muted-foreground",
            className,
          )}
        >
          {emptyMessage ?? common.messages.noResultsFound}
        </div>
      );
    }

    return (
      <div className={cn("divide-y divide-border border-y", className)}>
        {rows.map((row) => (
          <div key={row.id}>{renderMobileRow(row)}</div>
        ))}
      </div>
    );
  }

  return (
    <div className={className}>
      <DataTable columns={columns} table={table} emptyMessage={emptyMessage} />
    </div>
  );
}
