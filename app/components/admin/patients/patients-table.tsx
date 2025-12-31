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
import type { AdminPatientSummary } from "~/lib/services/admin-patients.server";
import { getPatientColumns } from "./patients-table-columns";
import { PatientsTableToolbar } from "./patients-table-toolbar";

export type PatientTableData = AdminPatientSummary[];

type PatientsTableProps = {
  data: PatientTableData;
  onDelete: (patient: AdminPatientSummary) => void;
};

export function PatientsTable({ data, onDelete }: PatientsTableProps) {
  const t = useTranslations().admin.patients.table;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const [tableData, setTableData] = useState<PatientTableData>(data);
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
      getPatientColumns({
        onDelete,
        t,
        formatCreatedAt,
      }),
    [formatCreatedAt, onDelete, t],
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
      <PatientsTableToolbar table={table} />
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
