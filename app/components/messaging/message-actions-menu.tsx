import { CopyIcon, TrashIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { useTranslations } from "~/lib/i18n/context";

interface MessageActionsMenuProps {
  messageId: string;
  content: string;
  isOwn: boolean;
  children: React.ReactNode;
}

export function MessageActionsMenu({
  messageId,
  content,
  isOwn,
  children,
}: MessageActionsMenuProps) {
  const t = useTranslations().dashboard.messages;
  const commonT = useTranslations().common.actions;
  const fetcher = useFetcher<{
    success?: boolean;
    status?: string;
    error?: string;
  }>();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success(t.toasts.copied);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement("textarea");
      textarea.value = content;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      toast.success(t.toasts.copied);
    }
  };

  const submitted = useRef(false);
  const priorResponse = useRef(fetcher.data);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  useEffect(() => {
    // An action response is authoritative before loader revalidation removes
    // the deleted row and unmounts this menu.
    if (
      !submitted.current ||
      fetcher.state === "submitting" ||
      fetcher.data === priorResponse.current
    )
      return;
    submitted.current = false;
    if (fetcher.data?.success || fetcher.data?.status === "success") {
      setShowDeleteConfirm(false);
      toast.success(t.toasts.deleted);
    } else {
      setDeleteError(fetcher.data?.error ?? t.apiErrors.failedToDeleteMessage);
    }
  }, [fetcher.state, fetcher.data, t]);
  const handleDelete = () => {
    if (submitted.current || fetcher.state !== "idle") return;
    setDeleteError(null);
    priorResponse.current = fetcher.data;
    submitted.current = true;
    void fetcher
      .submit(
        { action: "delete", messageId },
        { method: "post", action: "/api/messages" },
      )
      .catch(() => {
        submitted.current = false;
        setDeleteError(t.apiErrors.failedToDeleteMessage);
      });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={handleCopy}>
            <CopyIcon className="me-2 size-4" aria-hidden />
            {t.actions.copy}
          </DropdownMenuItem>
          {isOwn && (
            <DropdownMenuItem
              onClick={() => setShowDeleteConfirm(true)}
              className="text-destructive focus:text-destructive"
            >
              <TrashIcon className="me-2 size-4" aria-hidden />
              {t.actions.delete}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={showDeleteConfirm}
        onOpenChange={(open) => {
          if (!submitted.current) setShowDeleteConfirm(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.actions.delete}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.actions.deleteConfirm}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteError ? (
            <p role="alert" className="text-destructive text-sm">
              {deleteError}
            </p>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={fetcher.state !== "idle"}>
              {commonT.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={fetcher.state !== "idle"}
              onClick={(event) => {
                event.preventDefault();
                handleDelete();
              }}
            >
              {t.actions.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
