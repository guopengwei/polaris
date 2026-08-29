import { CopyIcon, TrashIcon } from "lucide-react";
import { useState } from "react";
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
  const fetcher = useFetcher();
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

  const handleDelete = () => {
    fetcher.submit({ action: "delete", messageId }, { method: "post" });
    toast.success(t.toasts.deleted);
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
            <AlertDialogAction onClick={handleDelete}>
              {t.actions.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
