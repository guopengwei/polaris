import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { useEffect, useMemo, useState } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";

import { Button } from "~/components/ui/button";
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
import { createChangePasswordSchema } from "~/lib/validations/auth";
import type { action as changePasswordAction } from "~/routes/settings/password";
import { LoadingButton, PasswordField } from "../forms";

export function ChangePassword() {
  const translations = useTranslations();
  const { common } = translations;
  const t = translations.dashboard.settings.pages.password.dialog;
  const changePasswordSchema = useMemo(() => {
    return createChangePasswordSchema(translations);
  }, [translations]);
  const fetcher = useFetcher<typeof changePasswordAction>({
    key: "change-password",
  });
  const isPending = fetcher.state !== "idle";
  const [open, setOpen] = useState(false);

  const [form, fields] = useForm({
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: changePasswordSchema });
    },
    constraint: getZodConstraint(changePasswordSchema),
    shouldRevalidate: "onInput",
  });

  useEffect(() => {
    if (!fetcher.data) {
      return;
    }
    if (fetcher.data.status === "success") {
      toast.success(fetcher.data.message || t.toasts.success);
      setOpen(false);
    } else if (fetcher.data.status === "error") {
      toast.error(fetcher.data.message || t.toasts.error);
    }
  }, [fetcher.data, t.toasts.error, t.toasts.success]);

  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild>
        <Button variant="outline" size="sm" className="min-h-10 px-4">
          {t.trigger}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-md">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t.description}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <fetcher.Form
          method="post"
          action="." // Submit to the route action for server-side validation
          className="space-y-4"
          {...getFormProps(form)}
        >
          <PasswordField
            labelProps={{ children: t.fields.currentPassword }}
            inputProps={{
              ...getInputProps(fields.currentPassword, { type: "password" }),
              autoComplete: "current-password",
              enterKeyHint: "next",
            }}
            errors={fields.currentPassword.errors}
          />
          <PasswordField
            labelProps={{ children: t.fields.newPassword }}
            inputProps={{
              ...getInputProps(fields.newPassword, { type: "password" }),
              autoComplete: "new-password",
              enterKeyHint: "next",
            }}
            errors={fields.newPassword.errors}
          />
          <PasswordField
            labelProps={{ children: t.fields.confirmNewPassword }}
            inputProps={{
              ...getInputProps(fields.confirmPassword, { type: "password" }),
              autoComplete: "confirm-password",
              enterKeyHint: "done",
            }}
            errors={fields.confirmPassword.errors}
          />
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild>
              <Button
                type="button"
                variant="outline"
                className="min-h-10 px-4"
                disabled={isPending}
              >
                {common.actions.cancel}
              </Button>
            </ResponsiveDialogClose>
            <LoadingButton
              buttonText={t.actions.save}
              loadingText={t.actions.saving}
              isPending={isPending}
              className="min-h-10 px-4"
            />
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
