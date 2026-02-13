import type { ColumnDef, Row, Table } from "@tanstack/react-table";
import type { ReactNode } from "react";
import { DataTable } from "~/components/admin/data-table";
import { useIsMobile } from "~/hooks/use-mobile";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

type RenderCard<TData> = (row: Row<TData>) => ReactNode;

interface ResponsiveDataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  table: Table<TData>;
  emptyMessage?: string;
  renderCard?: RenderCard<TData>;
  className?: string;
}

export function ResponsiveDataTable<TData, TValue>({
  columns,
  data,
  table,
  emptyMessage,
  renderCard,
  className,
}: ResponsiveDataTableProps<TData, TValue>) {
  const { common } = useTranslations();
  const isMobile = useIsMobile();

  if (isMobile && renderCard) {
    const rows = table.getRowModel().rows;
    if (rows.length === 0) {
      return (
        <div
          className={cn(
            "rounded-lg border border-border/60 bg-background p-6 text-center text-muted-foreground",
            className,
          )}
        >
          {emptyMessage ?? common.messages.noResultsFound}
        </div>
      );
    }

    return (
      <div className={cn("space-y-3", className)}>
        {rows.map((row) => (
          <div key={row.id}>{renderCard(row)}</div>
        ))}
      </div>
    );
  }

  return (
    <div className={className}>
      <DataTable
        columns={columns}
        data={data}
        table={table}
        emptyMessage={emptyMessage}
      />
    </div>
  );
}
