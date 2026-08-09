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
    status?: "success" | "error";
    error?: string;
  }>();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const lastDeleteDataRef = useRef(fetcher.data);

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) return;
    if (fetcher.data === lastDeleteDataRef.current) return;
    lastDeleteDataRef.current = fetcher.data;

    if (fetcher.data.status === "success") {
      setShowDeleteConfirm(false);
      toast.success(t.toasts.deleted);
      return;
    }

    toast.error(fetcher.data.error ?? t.apiErrors.failedToDeleteMessage);
  }, [
    fetcher.data,
    fetcher.state,
    t.apiErrors.failedToDeleteMessage,
    t.toasts.deleted,
  ]);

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

  const handleDelete = () => {
    fetcher.submit({ action: "delete", messageId }, { method: "post" });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={handleCopy}>
            <CopyIcon className="mr-2 size-4" aria-hidden />
            {t.actions.copy}
          </DropdownMenuItem>
          {isOwn && (
            <DropdownMenuItem
              onClick={() => setShowDeleteConfirm(true)}
              className="text-destructive focus:text-destructive"
            >
              <TrashIcon className="mr-2 size-4" aria-hidden />
              {t.actions.delete}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.actions.delete}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.actions.deleteConfirm}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{commonT.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={fetcher.state !== "idle"}
            >
              {t.actions.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
