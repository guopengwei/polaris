import { CircleAlertIcon } from "lucide-react";
import { useState } from "react";
import { useFetcher } from "react-router";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "~/components/ui/responsive-dialog";
import { useTranslations } from "~/lib/i18n/context";
import { LoadingButton } from "../forms";

export function DeleteAccount({ email }: { email: string }) {
  const [inputValue, setInputValue] = useState("");
  const fetcher = useFetcher({ key: "delete-account" });
  const isPending = fetcher.state !== "idle";
  const { common, dashboard } = useTranslations();
  const t = dashboard.settings.pages.account.deleteDialog;
  const descriptionParts = t.descriptionTemplate.split("{email}");

  return (
    <ResponsiveDialog>
      <ResponsiveDialogTrigger asChild>
        <Button variant="destructive" size="sm" className="min-h-10 px-4">
          {common.actions.delete}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-sm">
        <div className="flex flex-col items-center gap-2">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-full border"
            aria-hidden="true"
          >
            <CircleAlertIcon className="opacity-80" size={16} />
          </div>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle className="sm:text-center">
              {t.title}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription className="sm:text-center">
              {descriptionParts[0]}
              <span className="text-foreground">{email}</span>
              {descriptionParts.slice(1).join("{email}")}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
        </div>

        <fetcher.Form method="post" action="?index" className="space-y-5">
          <div className="*:not-first:mt-2">
            <Input
              type="text"
              name="email"
              placeholder={t.placeholderTemplate.replace("{email}", email)}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />
            <input type="hidden" name="intent" value="delete-account" />
          </div>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild>
              <Button
                type="button"
                variant="outline"
                className="min-h-10 flex-1 px-4"
              >
                {common.actions.cancel}
              </Button>
            </ResponsiveDialogClose>
            <LoadingButton
              buttonText={common.actions.delete}
              loadingText={common.status.deleting}
              isPending={isPending}
              variant="destructive"
              className="min-h-10 flex-1 px-4"
              disabled={inputValue !== email || isPending}
            />
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

export function SignOut() {
  const { common } = useTranslations();
  const signOutFetcher = useFetcher();
  const signOutIsPending = signOutFetcher.state !== "idle";

  return (
    <LoadingButton
      buttonText={common.actions.signOut}
      loadingText={common.status.signingOut}
      isPending={signOutIsPending}
      variant="outline"
      size="sm"
      className="min-h-10 px-4"
      onClick={() =>
        signOutFetcher.submit(null, {
          method: "POST",
          action: "/auth/sign-out",
        })
      }
    />
  );
}
