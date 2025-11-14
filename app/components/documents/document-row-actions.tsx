import { Loader2, MoreHorizontal, Trash } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { href, Link, useFetcher } from "react-router";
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
import type { DocumentMutationResponse } from "~/types/documents";

type DocumentRowActionsProps = {
  documentId: string;
  onDeleted?: () => void;
};

export function DocumentRowActions({
  documentId,
  onDeleted,
}: DocumentRowActionsProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const deleteFetcher = useFetcher<DocumentMutationResponse>();
  const wasSubmitting = useRef(false);

  const isDeleting = deleteFetcher.state !== "idle";

  useEffect(() => {
    if (wasSubmitting.current && !isDeleting) {
      if (deleteFetcher.data?.status === "success") {
        toast.success("Document deleted.");
        onDeleted?.();
      } else if (deleteFetcher.data?.status === "error") {
        toast.error(deleteFetcher.data.message);
      }
      setConfirmOpen(false);
    }
    wasSubmitting.current = isDeleting;
  }, [deleteFetcher.data, isDeleting, onDeleted]);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open document actions"
          >
            {isDeleting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <MoreHorizontal className="size-4" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link
              to={href("/dashboard/documents/:documentId", { documentId })}
              prefetch="intent"
            >
              View details
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a
              href={`/api/documents/${documentId}/download`}
              target="_blank"
              rel="noreferrer"
            >
              Download original
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault();
              setConfirmOpen(true);
            }}
            className="text-destructive focus:text-destructive"
          >
            <span className="flex items-center">
              <Trash className="mr-2 size-4" />
              Delete
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete document?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the document and all associated data,
              including timeline events, biomarkers, AI insights, annotations,
              and cached summaries. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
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
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Deleting…
                </span>
              ) : (
                <span className="flex items-center">
                  <Trash className="mr-2 size-4" />
                  Delete
                </span>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
