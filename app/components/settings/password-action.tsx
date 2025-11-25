import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { useEffect, useState } from "react";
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
import { changePasswordSchema } from "~/lib/validations/auth";
import type { action as changePasswordAction } from "~/routes/settings/password";
import { LoadingButton, PasswordField } from "../forms";

export function ChangePassword() {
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
      toast.success(
        fetcher.data.message ||
          "Password changed successfully! Other sessions revoked.",
      );
      setOpen(false);
    } else if (fetcher.data.status === "error") {
      toast.error(fetcher.data.message || "An unexpected error occurred.");
    }
  }, [fetcher.data]);

  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild>
        <Button variant="outline" size="sm">
          Change Password
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-md">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Change Password</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Make changes to your password here. You can change your password and
            set a new password.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <fetcher.Form
          method="post"
          action="." // Submit to the route action for server-side validation
          className="space-y-4"
          {...getFormProps(form)}
        >
          <PasswordField
            labelProps={{ children: "Current Password" }}
            inputProps={{
              ...getInputProps(fields.currentPassword, { type: "password" }),
              autoComplete: "current-password",
              enterKeyHint: "next",
            }}
            errors={fields.currentPassword.errors}
          />
          <PasswordField
            labelProps={{ children: "New Password" }}
            inputProps={{
              ...getInputProps(fields.newPassword, { type: "password" }),
              autoComplete: "new-password",
              enterKeyHint: "next",
            }}
            errors={fields.newPassword.errors}
          />
          <PasswordField
            labelProps={{ children: "Confirm New Password" }}
            inputProps={{
              ...getInputProps(fields.confirmPassword, { type: "password" }),
              autoComplete: "confirm-password",
              enterKeyHint: "done",
            }}
            errors={fields.confirmPassword.errors}
          />
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Cancel
              </Button>
            </ResponsiveDialogClose>
            <LoadingButton
              buttonText="Save changes"
              loadingText="Saving..."
              isPending={isPending}
            />
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
