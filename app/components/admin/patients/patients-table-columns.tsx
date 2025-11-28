import type { ColumnDef } from "@tanstack/react-table";
import { formatDistanceToNowStrict } from "date-fns";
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
import type { AdminPatientSummary } from "~/lib/services/admin-patients.server";
import { cn } from "~/lib/utils";

type ColumnOptions = {
  onDelete: (patient: AdminPatientSummary) => void;
};

function formatDate(value: Date) {
  try {
    return formatDistanceToNowStrict(value, { addSuffix: true });
  } catch {
    return "—";
  }
}

export function getPatientColumns({
  onDelete,
}: ColumnOptions): ColumnDef<AdminPatientSummary>[] {
  return [
    {
      header: "Patient",
      accessorKey: "name",
      size: 280,
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <div className="font-semibold text-sm">{row.original.name}</div>
          <div className="text-muted-foreground text-xs">
            {row.original.email}
          </div>
          {row.original.profile.preferredName ? (
            <div className="text-muted-foreground text-xs">
              Preferred: {row.original.profile.preferredName}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      header: "Diagnosis",
      accessorKey: "profile.primaryDiagnosis",
      size: 180,
      cell: ({ row }) => (
        <span className="text-sm">
          {row.original.profile.primaryDiagnosis ?? "—"}
        </span>
      ),
    },
    {
      header: "Support team",
      accessorKey: "supportTeam",
      size: 200,
      cell: ({ row }) => {
        const { active, pending } = row.original.supportTeam;
        return (
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge
              variant="outline"
              className="border-emerald-200 text-emerald-700"
            >
              Active: {active}
            </Badge>
            <Badge
              variant="outline"
              className="border-amber-200 text-amber-700"
            >
              Pending: {pending}
            </Badge>
          </div>
        );
      },
    },
    {
      header: "Created",
      accessorKey: "createdAt",
      size: 160,
      cell: ({ row }) => (
        <div className="text-muted-foreground text-sm">
          {formatDate(row.original.createdAt)}
        </div>
      ),
    },
    {
      id: "actions",
      header: "",
      size: 200,
      cell: ({ row }) => (
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to={`/admin/patients/${row.original.id}`}>Open</Link>
          </Button>
          <AlertDialog>
            <AlertDialogTrigger
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "text-destructive hover:text-destructive",
              )}
            >
              Remove
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete patient record?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes the patient, their documents, and support
                  connections. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className={cn(buttonVariants({ variant: "destructive" }))}
                  onClick={() => onDelete(row.original)}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ];
}
