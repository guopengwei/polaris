import { Loader2, MoreHorizontal, Trash } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useFetcher } from "react-router";
import { toast } from "sonner";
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
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { useTranslations } from "~/lib/i18n/context";
import type { DocumentMutationResponse } from "~/types/documents";

type DocumentRowActionsProps = {
  documentId: string;
  onDeleted?: () => void;
  documentsBasePath?: string;
  canDelete?: boolean;
  showDetailLink?: boolean;
};

export function DocumentRowActions({
  documentId,
  onDeleted,
  documentsBasePath = "/dashboard/documents",
  canDelete = true,
  showDetailLink = true,
}: DocumentRowActionsProps) {
  const t = useTranslations().dashboard.documents.list.rowActions;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const deleteFetcher = useFetcher<DocumentMutationResponse>();
  const wasSubmitting = useRef(false);

  const isDeleting = deleteFetcher.state !== "idle";

  useEffect(() => {
    if (wasSubmitting.current && !isDeleting) {
      if (deleteFetcher.data?.status === "success") {
        toast.success(t.toastDeleted);
        onDeleted?.();
      } else if (deleteFetcher.data?.status === "error") {
        toast.error(deleteFetcher.data.message);
      }
      setConfirmOpen(false);
    }
    wasSubmitting.current = isDeleting;
  }, [deleteFetcher.data, isDeleting, onDeleted, t.toastDeleted]);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t.ariaLabel}>
            {isDeleting ? (
              <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
            ) : (
              <MoreHorizontal className="size-4" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {showDetailLink ? (
            <DropdownMenuItem asChild>
              <Link to={`${documentsBasePath}/${documentId}`} prefetch="intent">
                {t.viewDetails}
              </Link>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem asChild>
            <a
              href={`/api/documents/${documentId}/download`}
              target="_blank"
              rel="noreferrer"
            >
              {t.downloadOriginal}
            </a>
          </DropdownMenuItem>
          {canDelete ? (
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                setConfirmOpen(true);
              }}
              className="text-destructive focus:text-destructive"
            >
              <span className="flex items-center">
                <Trash className="mr-2 size-4" />
                {t.delete}
              </span>
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={confirmOpen && canDelete}
        onOpenChange={(open) => {
          if (canDelete) {
            setConfirmOpen(open);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.confirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.confirmDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              {t.confirmCancel}
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeleting}
              onClick={() =>
                deleteFetcher.submit(null, {
                  method: "DELETE",
                  action: `/api/documents/${documentId}`,
                })
              }
            >
              {isDeleting ? (
                <span className="flex items-center">
                  <Loader2 className="mr-2 size-4 animate-spin motion-reduce:animate-none" />
                  {t.confirmDeleting}
                </span>
              ) : (
                <span className="flex items-center">
                  <Trash className="mr-2 size-4" />
                  {t.confirmDelete}
                </span>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
