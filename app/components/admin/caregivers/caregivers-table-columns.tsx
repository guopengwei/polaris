import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Badge } from "~/components/ui/badge";
import { Button, buttonVariants } from "~/components/ui/button";
import type { TranslationDictionary } from "~/lib/i18n/dictionaries";
import type { AdminCaregiverSummary } from "~/lib/services/admin-caregivers.server";
import { cn } from "~/lib/utils";
import { ProfessionalMembershipToggle } from "./professional-membership-toggle";

type ColumnOptions = {
  onDelete: (caregiver: AdminCaregiverSummary) => void;
  onMembershipChange: (
    caregiver: AdminCaregiverSummary,
    nextValue: boolean,
  ) => void;
  isMembershipUpdating: boolean;
  t: TranslationDictionary["admin"]["caregivers"]["table"];
  roles: TranslationDictionary["common"]["roles"];
  membershipLabel: string;
  formatCreatedAt: (value: Date) => string;
};

export function getCaregiverColumns({
  onDelete,
  onMembershipChange,
  isMembershipUpdating,
  t,
  roles,
  membershipLabel,
  formatCreatedAt,
}: ColumnOptions): ColumnDef<AdminCaregiverSummary>[] {
  return [
    {
      header: t.columns.caregiver,
      accessorKey: "name",
      size: 280,
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <div className="font-semibold text-sm">{row.original.name}</div>
          <div className="text-muted-foreground text-xs">
            {row.original.email}
          </div>
          <div>
            <Badge variant="secondary" className="w-fit text-xs">
              {roles[row.original.role]}
            </Badge>
          </div>
        </div>
      ),
    },
    {
      header: t.columns.professional,
      accessorKey: "isProfessional",
      size: 160,
      cell: ({ row }) => (
        <ProfessionalMembershipToggle
          checked={row.original.isProfessional}
          disabled={isMembershipUpdating}
          membershipLabel={membershipLabel}
          onChange={(nextValue) => onMembershipChange(row.original, nextValue)}
        />
      ),
      filterFn: (row, id, value) =>
        Array.isArray(value) && value.includes(String(row.getValue(id))),
    },
    {
      header: t.columns.patients,
      accessorKey: "patients",
      size: 200,
      cell: ({ row }) => {
        const { active, pending } = row.original.patients;
        return (
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge
              variant="outline"
              className="h-6 border-emerald-200 px-2 text-[11px] text-emerald-700"
            >
              {t.patients.activeTemplate.replace("{count}", String(active))}
            </Badge>
            <Badge
              variant="outline"
              className="h-6 border-amber-200 px-2 text-[11px] text-amber-700"
            >
              {t.patients.pendingTemplate.replace("{count}", String(pending))}
            </Badge>
          </div>
        );
      },
    },
    {
      header: t.columns.createdAt,
      accessorKey: "createdAt",
      size: 160,
      cell: ({ row }) => (
        <div className="text-muted-foreground text-sm">
          {formatCreatedAt(row.original.createdAt)}
        </div>
      ),
    },
    {
      id: "actions",
      header: "",
      size: 220,
      cell: ({ row }) => (
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 px-4 md:min-h-8 md:px-2.5"
            asChild
          >
            <Link to={`/admin/caregivers/${row.original.id}`} prefetch="intent">
              {t.actions.open}
            </Link>
          </Button>
          <AlertDialog>
            <AlertDialogTrigger
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "min-h-11 px-4 text-destructive hover:text-destructive md:min-h-8 md:px-2.5",
              )}
            >
              {t.actions.remove}
            </AlertDialogTrigger>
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
                  onClick={() => onDelete(row.original)}
                >
                  {t.deleteDialog.confirm}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ];
}
