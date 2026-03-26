import type {
  ColumnFiltersState,
  PaginationState,
  Row,
  SortingState,
} from "@tanstack/react-table";
import {
  getCoreRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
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
import type { AdminCaregiverSummary } from "~/lib/services/admin-caregivers.server";
import { cn } from "~/lib/utils";
import { getCaregiverColumns } from "./caregivers-table-columns";
import { CaregiversTableToolbar } from "./caregivers-table-toolbar";
import { ProfessionalMembershipToggle } from "./professional-membership-toggle";

export type CaregiverTableData = AdminCaregiverSummary[];

type CaregiversTableProps = {
  data: CaregiverTableData;
  onDelete: (caregiver: AdminCaregiverSummary) => void;
  onMembershipChange: (
    caregiver: AdminCaregiverSummary,
    nextValue: boolean,
  ) => void;
  isMembershipUpdating: boolean;
};

export function CaregiversTable({
  data,
  onDelete,
  onMembershipChange,
  isMembershipUpdating,
}: CaregiversTableProps) {
  const translations = useTranslations();
  const t = translations.admin.caregivers.table;
  const professionalLabel =
    translations.admin.caregivers.detail.professionalLabel;
  const emailVerifiedT = translations.admin.users.table.emailVerified;
  const statusT = translations.admin.users.table.status;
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
      getCaregiverColumns({
        onDelete,
        onMembershipChange,
        isMembershipUpdating,
        t,
        roles: translations.common.roles,
        membershipLabel: professionalLabel,
        formatCreatedAt,
      }),
    [
      formatCreatedAt,
      isMembershipUpdating,
      onDelete,
      onMembershipChange,
      professionalLabel,
      t,
      translations.common.roles,
    ],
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
    getFacetedUniqueValues: getFacetedUniqueValues(),
    onPaginationChange: setPagination,
    getPaginationRowModel: getPaginationRowModel(),
  });

  const renderCard = useCallback(
    (row: Row<AdminCaregiverSummary>) => (
      <CaregiverMobileCard
        row={row}
        onDelete={onDelete}
        formatCreatedAt={formatCreatedAt}
        t={t}
        emailVerifiedT={emailVerifiedT}
        statusT={statusT}
        roles={translations.common.roles}
        commonActions={commonActions}
        professionalLabel={professionalLabel}
        onMembershipChange={onMembershipChange}
        isMembershipUpdating={isMembershipUpdating}
      />
    ),
    [
      onDelete,
      onMembershipChange,
      isMembershipUpdating,
      formatCreatedAt,
      t,
      emailVerifiedT,
      statusT,
      translations.common.roles,
      commonActions,
      professionalLabel,
    ],
  );

  return (
    <div className="space-y-4">
      <CaregiversTableToolbar table={table} />
      <ResponsiveDataTable
        columns={columns}
        table={table}
        emptyMessage={t.emptyMessage}
        renderCard={renderCard}
      />
      <DataTablePagination table={table} />
    </div>
  );
}

function CaregiverMobileCard({
  row,
  onDelete,
  formatCreatedAt,
  t,
  emailVerifiedT,
  statusT,
  roles,
  commonActions,
  professionalLabel,
  onMembershipChange,
  isMembershipUpdating,
}: {
  row: Row<AdminCaregiverSummary>;
  onDelete: (caregiver: AdminCaregiverSummary) => void;
  formatCreatedAt: (value: Date) => string;
  t: ReturnType<typeof useTranslations>["admin"]["caregivers"]["table"];
  emailVerifiedT: ReturnType<
    typeof useTranslations
  >["admin"]["users"]["table"]["emailVerified"];
  statusT: ReturnType<
    typeof useTranslations
  >["admin"]["users"]["table"]["status"];
  roles: ReturnType<typeof useTranslations>["common"]["roles"];
  commonActions: ReturnType<typeof useTranslations>["common"]["actions"];
  professionalLabel: string;
  onMembershipChange: (
    caregiver: AdminCaregiverSummary,
    nextValue: boolean,
  ) => void;
  isMembershipUpdating: boolean;
}) {
  const navigate = useNavigate();
  const caregiver = row.original;
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const createdAtLabel = formatCreatedAt(caregiver.createdAt);
  const roleLabel = roles[caregiver.role];
  const emailStatusLabel = caregiver.emailVerified
    ? emailVerifiedT.verified
    : emailVerifiedT.notVerified;
  const statusLabel = caregiver.banned ? statusT.banned : statusT.active;
  const to = `/admin/caregivers/${caregiver.id}`;

  const handleOpen = () => {
    navigate(to);
  };

  return (
    <Card
      role="button"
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
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-semibold text-sm">{caregiver.name}</p>
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
              {roleLabel}
            </Badge>
            <Badge
              variant={caregiver.banned ? "destructive" : "outline"}
              className={cn(
                "h-5 px-1.5 text-[10px]",
                !caregiver.banned && "border-emerald-200 text-emerald-700",
              )}
            >
              {statusLabel}
            </Badge>
          </div>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: stop propagation for embedded interactive control */}
          <div
            className="flex h-8 items-center pt-1"
            role="presentation"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.stopPropagation();
              }
            }}
          >
            <ProfessionalMembershipToggle
              checked={caregiver.isProfessional}
              disabled={isMembershipUpdating}
              membershipLabel={professionalLabel}
              showLabel={true}
              onChange={(nextValue) => onMembershipChange(caregiver, nextValue)}
            />
          </div>
          <p className="truncate text-muted-foreground text-xs">
            {caregiver.email}
          </p>
          <p className="text-muted-foreground text-xs">{createdAtLabel}</p>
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
            {t.patients.activeTemplate.replace(
              "{count}",
              String(caregiver.patients.active),
            )}
          </Badge>
          <Badge variant="outline" className="border-amber-200 text-amber-700">
            {t.patients.pendingTemplate.replace(
              "{count}",
              String(caregiver.patients.pending),
            )}
          </Badge>
        </div>
        <Badge
          variant="outline"
          className={cn(
            "h-5 px-1.5 text-[10px]",
            caregiver.emailVerified
              ? "border-sky-200 text-sky-700"
              : "text-muted-foreground",
          )}
        >
          {emailStatusLabel}
        </Badge>
      </div>

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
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
                onDelete(caregiver);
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
