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
  type Row,
  useReactTable,
} from "@tanstack/react-table";
import { MoreVerticalIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { DataTablePagination } from "~/components/admin/data-table-pagination";
import { ResponsiveDataTable } from "~/components/admin/mobile-data-cards";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Badge } from "~/components/ui/badge";
import { Button, buttonVariants } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import type { AdminPatientSummary } from "~/lib/services/admin-patients.server";
import { cn } from "~/lib/utils";
import { getPatientColumns } from "./patients-table-columns";
import { PatientsTableToolbar } from "./patients-table-toolbar";

export type PatientTableData = AdminPatientSummary[];

type PatientsTableProps = {
  data: PatientTableData;
  onDelete: (patient: AdminPatientSummary) => void;
};

export function PatientsTable({ data, onDelete }: PatientsTableProps) {
  const translations = useTranslations();
  const t = translations.admin.patients.table;
  const detailT = translations.admin.patients.detail;
  const emailVerifiedT = translations.admin.users.table.emailVerified;
  const commonActions = translations.common.actions;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  // Derive tableData directly from props instead of syncing via useEffect
  const tableData = data;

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

  const renderCard = useCallback(
    (row: Row<AdminPatientSummary>) => (
      <PatientMobileCard
        row={row}
        onDelete={onDelete}
        formatRelativeTime={formatRelativeTime}
        t={t}
        detailT={detailT}
        emailVerifiedT={emailVerifiedT}
        commonActions={commonActions}
      />
    ),
    [onDelete, formatRelativeTime, t, detailT, emailVerifiedT, commonActions],
  );

  return (
    <div className="space-y-4">
      <PatientsTableToolbar table={table} />
      <ResponsiveDataTable
        columns={columns}
        data={tableData}
        table={table}
        emptyMessage={t.emptyMessage}
        renderCard={renderCard}
      />
      <DataTablePagination table={table} />
    </div>
  );
}

function PatientMobileCard({
  row,
  onDelete,
  formatRelativeTime,
  t,
  detailT,
  emailVerifiedT,
  commonActions,
}: {
  row: Row<AdminPatientSummary>;
  onDelete: (patient: AdminPatientSummary) => void;
  formatRelativeTime: (value: Date) => string;
  t: ReturnType<typeof useTranslations>["admin"]["patients"]["table"];
  detailT: ReturnType<typeof useTranslations>["admin"]["patients"]["detail"];
  emailVerifiedT: ReturnType<
    typeof useTranslations
  >["admin"]["users"]["table"]["emailVerified"];
  commonActions: ReturnType<typeof useTranslations>["common"]["actions"];
}) {
  const navigate = useNavigate();
  const patient = row.original;
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const lastUpdatedRelative =
    formatRelativeTime(patient.updatedAt) || t.notAvailable;
  const lastUpdatedLabel = detailT.lastUpdatedTemplate.replace(
    "{relative}",
    lastUpdatedRelative,
  );
  const statusLabel = patient.emailVerified
    ? emailVerifiedT.verified
    : emailVerifiedT.notVerified;
  const to = `/admin/patients/${patient.id}`;

  const handleOpen = () => {
    navigate(to);
  };

  return (
    <Card
      role="link"
      tabIndex={0}
      className="cursor-pointer border-border/60 bg-background shadow-sm transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      onClick={handleOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleOpen();
        }
      }}
    >
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-semibold text-sm">{patient.name}</p>
            <Badge
              variant="outline"
              className={cn(
                "h-5 rounded-md px-1.5 font-medium text-[10px] uppercase tracking-wider",
                patient.emailVerified
                  ? "border-emerald-200 text-emerald-700"
                  : "border-amber-200 text-amber-700",
              )}
            >
              {statusLabel}
            </Badge>
          </div>
          <p className="truncate text-muted-foreground text-xs">
            {patient.email}
          </p>
          {patient.profile.primaryDiagnosis ? (
            <p className="truncate text-muted-foreground text-xs">
              {patient.profile.primaryDiagnosis}
            </p>
          ) : null}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-11 w-11 shrink-0"
              aria-label={commonActions.more}
              onClick={(event) => event.stopPropagation()}
            >
              <MoreVerticalIcon className="size-5 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onSelect={() => {
                handleOpen();
              }}
            >
              {t.actions.open}
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => {
                setIsDeleteOpen(true);
              }}
            >
              {t.actions.remove}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex items-center justify-between gap-2 border-border/60 border-t px-4 py-3">
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge
            variant="outline"
            className="border-emerald-200 text-emerald-700"
          >
            {t.supportTeam.activeTemplate.replace(
              "{count}",
              String(patient.supportTeam.active),
            )}
          </Badge>
          <Badge variant="outline" className="border-amber-200 text-amber-700">
            {t.supportTeam.pendingTemplate.replace(
              "{count}",
              String(patient.supportTeam.pending),
            )}
          </Badge>
        </div>
        <p className="whitespace-nowrap text-muted-foreground text-xs">
          {lastUpdatedLabel}
        </p>
      </div>

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent onClick={(event) => event.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.deleteDialog.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.deleteDialog.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.deleteDialog.cancel}</AlertDialogCancel>
            <AlertDialogAction
              className={cn(buttonVariants({ variant: "destructive" }))}
              onClick={() => {
                setIsDeleteOpen(false);
                onDelete(patient);
              }}
            >
              {t.deleteDialog.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
