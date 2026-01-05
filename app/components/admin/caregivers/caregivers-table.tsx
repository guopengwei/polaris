import type {
  ColumnFiltersState,
  PaginationState,
  SortingState,
} from "@tanstack/react-table";
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DataTable } from "~/components/admin/data-table";
import { DataTablePagination } from "~/components/admin/data-table-pagination";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import type { AdminCaregiverSummary } from "~/lib/services/admin-caregivers.server";
import { getCaregiverColumns } from "./caregivers-table-columns";
import { CaregiversTableToolbar } from "./caregivers-table-toolbar";

export type CaregiverTableData = AdminCaregiverSummary[];

type CaregiversTableProps = {
  data: CaregiverTableData;
  onDelete: (caregiver: AdminCaregiverSummary) => void;
};

export function CaregiversTable({ data, onDelete }: CaregiversTableProps) {
  const translations = useTranslations();
  const t = translations.admin.caregivers.table;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const [tableData, setTableData] = useState<CaregiverTableData>(data);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  useEffect(() => {
    setTableData(data);
  }, [data]);

  const formatCreatedAt = useCallback(
    (value: Date) => {
      const formatted = formatRelativeTime(value);
      return formatted || t.notAvailable;
    },
    [formatRelativeTime, t.notAvailable],
  );

  const columns = useMemo(
    () =>
      getCaregiverColumns({
        onDelete,
        t,
        roles: translations.common.roles,
        formatCreatedAt,
      }),
    [formatCreatedAt, onDelete, t, translations.common.roles],
  );

  const table = useReactTable({
    data: tableData,
    columns,
    state: {
      sorting,
      columnFilters,
      pagination,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onPaginationChange: setPagination,
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div className="space-y-4">
      <CaregiversTableToolbar table={table} />
      <DataTable
        columns={columns}
        data={tableData}
        table={table}
        emptyMessage={t.emptyMessage}
      />
      <DataTablePagination table={table} />
    </div>
  );
}
