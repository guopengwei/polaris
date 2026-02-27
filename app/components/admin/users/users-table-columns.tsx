import type { ColumnDef, FilterFn } from "@tanstack/react-table";
import {
  AlertTriangleIcon,
  BadgeCheckIcon,
  CalendarIcon,
  CheckIcon,
  CoinsIcon,
  MailCheckIcon,
  PencilIcon,
  ShieldUserIcon,
  UserIcon,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import type { TranslationDictionary } from "~/lib/i18n/dictionaries";
import { getAvatarUrl } from "~/lib/utils";
import type { UserItem } from "./users-table";

const roleFilterFn: FilterFn<UserItem> = (
  row,
  columnId,
  filterValue: string[],
) => {
  if (!filterValue?.length) return true;
  const role = row.getValue(columnId) as string;
  return filterValue.includes(role);
};

const bannedFilterFn: FilterFn<UserItem> = (
  row,
  columnId,
  filterValue: string[],
) => {
  if (!filterValue?.length) return true;
  const banned = row.getValue(columnId) as boolean;
  const bannedStatus = banned ? "banned" : "active";
  return filterValue.includes(bannedStatus);
};

const proxyFilterFn: FilterFn<UserItem> = (
  row,
  columnId,
  filterValue: string[],
) => {
  if (!filterValue?.length) return true;
  const isProxy = Boolean(row.getValue(columnId));
  const proxyStatus = isProxy ? "proxy" : "regular";
  return filterValue.includes(proxyStatus);
};

export type UsersTableTranslations =
  TranslationDictionary["admin"]["users"]["table"];

export const getUsersTableColumns = (
  t: UsersTableTranslations,
  options?: {
    onAdjustCredits?: (user: UserItem) => void;
  },
): ColumnDef<UserItem>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label={t.selection.selectAllAria}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label={t.selection.selectRowAria}
      />
    ),
    size: 28,
    enableSorting: false,
    enableHiding: false,
  },
  {
    header: t.columns.user,
    accessorKey: "name",
    cell: ({ row }) => {
      const { avatarUrl, placeholderUrl } = getAvatarUrl(
        row.original.image,
        row.original.name,
      );

      return (
        <div className="flex items-center gap-3">
          {avatarUrl ? (
            <img
              className="rounded-full"
              src={avatarUrl}
              width={32}
              height={32}
              alt={row.getValue("name")}
            />
          ) : (
            <img
              className="rounded-full"
              src={placeholderUrl}
              width={32}
              height={32}
              alt={row.getValue("name")}
            />
          )}
          <div>
            <div className="flex items-center gap-2">
              <div className="font-medium">{row.getValue("name")}</div>
              {row.original.isProxy ? (
                <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                  {t.proxy.badge}
                </Badge>
              ) : null}
            </div>
            <div className="text-muted-foreground text-sm">
              {row.original.email}
            </div>
          </div>
        </div>
      );
    },
    size: 200,
    enableHiding: false,
  },
  {
    header: t.columns.id,
    accessorKey: "id",
    cell: ({ row }) => (
      <span className="font-mono text-muted-foreground text-xs">
        {(row.getValue("id") as string).slice(-8)}
      </span>
    ),
    size: 80,
  },
  {
    header: t.columns.role,
    accessorKey: "role",
    cell: ({ row }) => (
      <Badge
        variant={row.original.role === "admin" ? "default" : "secondary"}
        className="h-6 gap-1 px-2 text-[11px] capitalize"
      >
        {row.original.role === "admin" ? (
          <ShieldUserIcon className="size-3" />
        ) : (
          <UserIcon className="size-3" />
        )}
        {row.original.role === "admin" ? t.roles.admin : t.roles.user}
      </Badge>
    ),
    size: 80,
    filterFn: roleFilterFn,
  },
  {
    header: t.columns.proxyOwner,
    accessorKey: "proxyOwnerEmail",
    cell: ({ row }) => {
      if (!row.original.isProxy) {
        return <span className="text-muted-foreground text-xs">—</span>;
      }

      const ownerName = row.original.proxyOwnerName ?? t.proxy.noOwner;
      const ownerEmail = row.original.proxyOwnerEmail ?? t.proxy.noOwner;

      return (
        <div className="flex flex-col">
          <span className="font-medium text-sm">{ownerName}</span>
          <span className="text-muted-foreground text-xs">{ownerEmail}</span>
        </div>
      );
    },
    size: 180,
  },
  {
    header: t.columns.proxyStatus,
    accessorKey: "isProxy",
    cell: () => null,
    size: 1,
    filterFn: proxyFilterFn,
  },
  {
    header: t.columns.status,
    accessorKey: "banned",
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        {row.original.banned ? (
          <Badge variant="destructive" className="h-6 gap-1 px-2 text-[11px]">
            <AlertTriangleIcon className="h-3 w-3" />
            {t.status.banned}
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="h-6 gap-1 px-2 text-[11px] text-emerald-600"
          >
            <CheckIcon className="h-3 w-3" />
            {t.status.active}
          </Badge>
        )}
      </div>
    ),
    size: 100,
    filterFn: bannedFilterFn,
  },
  {
    header: t.columns.emailVerified,
    accessorKey: "emailVerified",
    cell: ({ row }) => (
      <div className="flex items-center justify-center gap-1">
        {row.original.emailVerified ? (
          <BadgeCheckIcon className="size-4 text-emerald-600" />
        ) : (
          <MailCheckIcon className="size-4 text-muted-foreground" />
        )}
        <span className="sr-only">
          {row.original.emailVerified
            ? t.emailVerified.verified
            : t.emailVerified.notVerified}
        </span>
      </div>
    ),
    size: 90,
  },
  {
    header: t.columns.credits,
    accessorKey: "creditBalance",
    cell: ({ row }) => {
      const balance = row.original.creditBalance;
      const reserved = row.original.creditReservedBalance;

      return (
        <div className="flex flex-col items-end gap-0.5">
          <div className="flex items-center gap-1 font-medium">
            <CoinsIcon className="size-3 text-amber-600" aria-hidden="true" />
            <span>{balance.toLocaleString()}</span>
          </div>
          {reserved > 0 ? (
            <div className="text-muted-foreground text-xs">
              {t.reservedTemplate.replace(
                "{count}",
                `+${reserved.toLocaleString()}`,
              )}
            </div>
          ) : null}
        </div>
      );
    },
    size: 110,
  },
  {
    header: t.columns.createdAt,
    accessorKey: "createdAt",
    cell: ({ row }) => (
      <div className="flex items-center gap-1 text-muted-foreground text-sm">
        <CalendarIcon className="h-3 w-3" />
        {new Date(row.original.createdAt).toLocaleDateString("en-US")}
      </div>
    ),
    size: 100,
  },
  {
    id: "rowActions",
    header: t.columns.rowActions,
    cell: ({ row }) => (
      <Button
        size="sm"
        variant="outline"
        className="min-h-11 px-4 md:min-h-8 md:px-2.5"
        onClick={() => options?.onAdjustCredits?.(row.original)}
        disabled={!options?.onAdjustCredits}
      >
        <PencilIcon className="size-4" aria-hidden="true" />
        {t.actions.adjustCredits}
      </Button>
    ),
    enableSorting: false,
    size: 170,
  },
];
