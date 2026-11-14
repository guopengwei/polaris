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
import type { AdminPatientSummary } from "~/lib/services/admin-patients.server";
import { cn } from "~/lib/utils";

type ColumnOptions = {
  onDelete: (patient: AdminPatientSummary) => void;
  t: TranslationDictionary["admin"]["patients"]["table"];
  formatCreatedAt: (value: Date) => string;
};

export function getPatientColumns({
  onDelete,
  t,
  formatCreatedAt,
}: ColumnOptions): ColumnDef<AdminPatientSummary>[] {
  return [
    {
      header: t.columns.patient,
      accessorKey: "name",
      size: 280,
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col gap-1 whitespace-normal [overflow-wrap:anywhere]">
          <div className="font-semibold text-sm">{row.original.name}</div>
          <div className="text-muted-foreground text-xs">
            {row.original.email}
          </div>
          {row.original.profile.preferredName &&
          row.original.profile.preferredName !== row.original.name ? (
            <div className="text-muted-foreground text-xs">
              {t.columns.preferredTemplate.replace(
                "{name}",
                row.original.profile.preferredName,
              )}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      header: t.columns.diagnosis,
      accessorKey: "profile.primaryDiagnosis",
      size: 340,
      cell: ({ row }) => (
        <span className="block whitespace-normal text-sm leading-relaxed [overflow-wrap:anywhere]">
          {row.original.profile.primaryDiagnosis ?? t.notAvailable}
        </span>
      ),
    },
    {
      header: t.columns.supportTeam,
      accessorKey: "supportTeam",
      size: 160,
      cell: ({ row }) => {
        const { active, pending } = row.original.supportTeam;
        return (
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge
              variant="outline"
              className="h-6 border-emerald-200 px-2 text-[11px] text-emerald-700"
            >
              {t.supportTeam.activeTemplate.replace("{count}", String(active))}
            </Badge>
            <Badge
              variant="outline"
              className="h-6 border-amber-200 px-2 text-[11px] text-amber-700"
            >
              {t.supportTeam.pendingTemplate.replace(
                "{count}",
                String(pending),
              )}
            </Badge>
          </div>
        );
      },
    },
    {
      header: t.columns.createdAt,
      accessorKey: "createdAt",
      size: 140,
      cell: ({ row }) => (
        <div className="whitespace-normal text-muted-foreground text-sm">
          {formatCreatedAt(row.original.createdAt)}
        </div>
      ),
    },
    {
      id: "actions",
      header: "",
      size: 180,
      cell: ({ row }) => (
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 px-4 md:min-h-8 md:px-2.5"
            asChild
          >
            <Link to={`/admin/patients/${row.original.id}`} prefetch="intent">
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
