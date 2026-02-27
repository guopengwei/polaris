import type { Route } from ".react-router/types/app/routes/admin/users/+types";
import {
  type ColumnFiltersState,
  getCoreRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type PaginationState,
  type Row,
  type SortingState,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table";
import { CheckIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { DataTablePagination } from "~/components/admin/data-table-pagination";
import { ResponsiveDataTable } from "~/components/admin/mobile-data-cards";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { cn, formatDate, getAvatarUrl } from "~/lib/utils";
import { getUsersTableColumns } from "./users-table-columns";
import { UsersTableToolbar } from "./users-table-toolbar";

export type UsersData = Route.ComponentProps["loaderData"]["users"];
export type UserItem = UsersData[number];

export function UsersTable({
  data,
  onAdjustCredits,
}: {
  data: UsersData;
  onAdjustCredits?: (user: UserItem) => void;
}) {
  const t = useTranslations().admin.users.table;
  const { language } = useI18n();
  // Use local state for optimistic updates (delete rows)
  const [tableData, setTableData] = useState<UsersData>(data);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    isProxy: false,
  });
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const [sorting, setSorting] = useState<SortingState>([
    {
      id: "name",
      desc: false,
    },
  ]);

  const columns = useMemo(
    () => getUsersTableColumns(t, { onAdjustCredits }),
    [t, onAdjustCredits],
  );

  const handleDeleteRows = () => {
    const selectedRows = table.getSelectedRowModel().rows;
    const updatedData = tableData.filter((item: UserItem) => {
      return !selectedRows.some((row) => row.original.id === item.id);
    });
    setTableData(updatedData);
    table.resetRowSelection();
  };

  const table = useReactTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    enableSortingRemoval: false,
    getPaginationRowModel: getPaginationRowModel(),
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    state: {
      sorting,
      pagination,
      columnFilters,
      columnVisibility,
    },
  });

  const renderCard = useCallback(
    (row: Row<UserItem>) => (
      <UserMobileCard
        row={row}
        t={t}
        language={language}
        onAdjustCredits={onAdjustCredits}
      />
    ),
    [t, language, onAdjustCredits],
  );

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <UsersTableToolbar table={table} onDeleteRows={handleDeleteRows} />

      {/* Table */}
      <ResponsiveDataTable
        columns={columns}
        table={table}
        emptyMessage={t.emptyMessage}
        renderCard={renderCard}
      />

      {/* Pagination */}
      <DataTablePagination table={table} />
    </div>
  );
}

function UserMobileCard({
  row,
  t,
  language,
  onAdjustCredits,
}: {
  row: Row<UserItem>;
  t: ReturnType<typeof useTranslations>["admin"]["users"]["table"];
  language: string;
  onAdjustCredits?: (user: UserItem) => void;
}) {
  const user = row.original;
  const isSelected = row.getIsSelected();
  const { avatarUrl, placeholderUrl } = getAvatarUrl(user.image, user.name);
  const roleLabel = user.role === "admin" ? t.roles.admin : t.roles.user;
  const statusLabel = user.banned ? t.status.banned : t.status.active;
  const emailStatusLabel = user.emailVerified
    ? t.emailVerified.verified
    : t.emailVerified.notVerified;
  const creditsLabel = user.creditBalance.toLocaleString();
  const reservedLabel =
    user.creditReservedBalance > 0
      ? t.reservedTemplate.replace(
          "{count}",
          `+${user.creditReservedBalance.toLocaleString()}`,
        )
      : null;

  return (
    <Card
      className={cn(
        "border-border/60 bg-background shadow-sm transition-colors",
        isSelected && "border-primary/50 bg-primary/5",
      )}
    >
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <img
              className="size-9 shrink-0 rounded-full"
              src={avatarUrl || placeholderUrl}
              width={36}
              height={36}
              alt={user.name}
            />
            <div className="min-w-0">
              <p className="truncate font-semibold text-sm">{user.name}</p>
              <p className="truncate text-muted-foreground text-xs">
                {user.email}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant={isSelected ? "default" : "outline"}
            size="icon"
            className={cn(
              "h-11 w-11 shrink-0 rounded-md md:h-9 md:w-9",
              !isSelected && "text-muted-foreground",
            )}
            onClick={() => row.toggleSelected(!isSelected)}
            aria-label={t.selection.selectRowAria}
          >
            {isSelected ? (
              <CheckIcon className="size-4" aria-hidden="true" />
            ) : (
              <span
                aria-hidden="true"
                className="size-4 rounded-[3px] border border-current/70"
              />
            )}
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant={user.role === "admin" ? "default" : "secondary"}>
            {roleLabel}
          </Badge>
          {user.isProxy ? (
            <Badge variant="outline">{t.proxy.badge}</Badge>
          ) : null}
          <Badge variant={user.banned ? "destructive" : "outline"}>
            {statusLabel}
          </Badge>
          <Badge variant="outline" className="text-muted-foreground">
            {emailStatusLabel}
          </Badge>
        </div>

        {user.isProxy ? (
          <div className="rounded-md border border-border/70 bg-muted/30 px-3 py-2">
            <p className="text-muted-foreground text-xs">
              {t.proxy.ownerLabel}
            </p>
            <p className="font-medium text-sm">
              {user.proxyOwnerName ?? t.proxy.noOwner}
            </p>
            <p className="text-muted-foreground text-xs">
              {user.proxyOwnerEmail ?? t.proxy.noOwner}
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-muted-foreground text-xs">{t.columns.credits}</p>
            <p className="font-medium">{creditsLabel}</p>
            {reservedLabel ? (
              <p className="text-muted-foreground text-xs">{reservedLabel}</p>
            ) : null}
          </div>
          <div>
            <p className="text-muted-foreground text-xs">
              {t.columns.createdAt}
            </p>
            <p className="font-medium">
              {formatDate(user.createdAt, "MMM d, yyyy", language)}
            </p>
          </div>
        </div>

        <Button
          size="sm"
          variant="outline"
          className="min-h-11 w-full px-4 md:min-h-8 md:px-2.5"
          onClick={() => onAdjustCredits?.(user)}
          disabled={!onAdjustCredits}
        >
          {t.actions.adjustCredits}
        </Button>
      </div>
    </Card>
  );
}
