import { CircleAlertIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Button } from "~/components/ui/button";
import { useTranslations } from "~/lib/i18n/context";
import type { clientAction } from "~/routes/settings/sessions";
import { LoadingButton } from "../forms";

export function SignOutOfOtherSessions() {
  const fetcher = useFetcher<typeof clientAction>({
    key: "sign-out-of-other-sessions",
  });
  const isPending = fetcher.state !== "idle";
  const [open, setOpen] = useState(false);
  const { dashboard } = useTranslations();
  const t = dashboard.settings.pages.sessions;

  useEffect(() => {
    if (fetcher.data?.status === "success") {
      setOpen(false);
      toast.success(t.toastSuccess);
    } else if (fetcher.data?.status === "error") {
      toast.error(fetcher.data.message ?? t.toastError);
    }
  }, [fetcher.data, t]);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="min-h-10 px-4">
          {t.revoke.trigger}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="sm:max-w-md">
        <div className="flex flex-col gap-2 max-sm:items-center sm:flex-row sm:gap-4">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-full border"
            aria-hidden="true"
          >
            <CircleAlertIcon className="opacity-80" size={16} />
          </div>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.revoke.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.revoke.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
        </div>
        <fetcher.Form method="post" action=".">
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-10 px-4" disabled={isPending}>
              {t.revoke.cancel}
            </AlertDialogCancel>
            <LoadingButton
              buttonText={t.revoke.confirm}
              loadingText={t.revoke.confirming}
              isPending={isPending}
              className="min-h-10 px-4"
            />
          </AlertDialogFooter>
        </fetcher.Form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
