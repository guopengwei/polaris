import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { useEffect, useRef, useState } from "react";
import type { FetcherWithComponents } from "react-router";
import { toast } from "sonner";
import { ErrorList } from "~/components/forms";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "~/components/ui/responsive-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { DEFAULT_CAREGIVER_USER_ROLE } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";
import { createAdminCaregiverSchemas } from "~/lib/validations/admin-caregivers";
import type { AdminCaregiverActionResponse } from "~/types/admin-caregivers";

type CreateCaregiverDialogProps = {
  fetcher: FetcherWithComponents<AdminCaregiverActionResponse>;
  onSuccess?: () => void;
  triggerClassName?: string;
};

const ROLE_OPTIONS = [
  "caregiver_support",
  "caregiver_family_doctor",
  "caregiver_oncologist",
] as const;

export function CreateCaregiverDialog({
  fetcher,
  onSuccess,
  triggerClassName,
}: CreateCaregiverDialogProps) {
  const [open, setOpen] = useState(false);
  const isSubmitting = fetcher.state !== "idle";
  const translations = useTranslations();
  const t = translations.admin.caregivers.create;
  // Simple property access - no need for useMemo
  const adminCaregiverCreateSchema =
    createAdminCaregiverSchemas(translations).adminCaregiverCreateSchema;

  const [form, fields] = useForm({
    id: "admin-caregiver-create",
    constraint: getZodConstraint(adminCaregiverCreateSchema),
    shouldRevalidate: "onBlur",
    lastResult: fetcher.data?.submission,
    defaultValue: {
      intent: "admin:caregiver:create",
      role: DEFAULT_CAREGIVER_USER_ROLE,
    },
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: adminCaregiverCreateSchema });
    },
  });

  const consumed = useRef(fetcher.data);
  useEffect(() => {
    if (
      fetcher.state !== "idle" ||
      !fetcher.data ||
      fetcher.data === consumed.current
    )
      return;
    consumed.current = fetcher.data;

    if (fetcher.data.status === "success") {
      toast.success(fetcher.data.message ?? t.toasts.added);
      setOpen(false);
      onSuccess?.();
    } else if (fetcher.data.status === "error") {
      toast.error(fetcher.data.message ?? t.toasts.saveFailed);
    }
  }, [
    fetcher.state,
    fetcher.data,
    onSuccess,
    t.toasts.added,
    t.toasts.saveFailed,
  ]);

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) setOpen(next);
      }}
    >
      <ResponsiveDialogTrigger asChild>
        <Button
          size="sm"
          className={cn("min-h-11 px-4 md:min-h-9 md:px-3", triggerClassName)}
        >
          {t.addCaregiver}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-lg">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t.description}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <fetcher.Form
          method="post"
          className="space-y-4"
          {...getFormProps(form)}
        >
          <input
            {...getInputProps(fields.intent, { type: "hidden" })}
            value="admin:caregiver:create"
          />
          <div className="space-y-2">
            <Label htmlFor={fields.name.id}>{t.fullName}</Label>
            <Input
              {...getInputProps(fields.name, { type: "text" })}
              placeholder={t.placeholders.name}
              autoComplete="name"
              required
            />
            <ErrorList errors={fields.name.errors} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={fields.email.id}>{t.email}</Label>
            <Input
              {...getInputProps(fields.email, { type: "email" })}
              placeholder={t.placeholders.email}
              autoComplete="email"
              required
            />
            <ErrorList errors={fields.email.errors} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={fields.role.id}>{t.role}</Label>
            <Select
              name={fields.role.name}
              defaultValue={
                typeof fields.role.initialValue === "string"
                  ? fields.role.initialValue
                  : DEFAULT_CAREGIVER_USER_ROLE
              }
            >
              <SelectTrigger>
                <SelectValue placeholder={t.placeholders.role} />
              </SelectTrigger>
              <SelectContent>
                {ROLE_OPTIONS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {translations.common.roles[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <ErrorList errors={fields.role.errors} />
          </div>
          <ResponsiveDialogFooter>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 px-4 md:min-h-9 md:px-3"
            >
              {isSubmitting ? t.creating : t.create}
            </Button>
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
