import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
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
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";
import { createAdminPatientSchemas } from "~/lib/validations/admin-patients";
import type { AdminPatientActionResponse } from "~/types/admin-patients";

type AddSupportDialogProps = {
  patientId: string;
  onSuccess?: () => void;
  triggerClassName?: string;
};

const ACCESS_LEVEL_OPTIONS = ["view", "edit"] as const;
const STATUS_OPTIONS = ["pending", "accepted", "revoked"] as const;

export function AddSupportDialog({
  patientId,
  onSuccess,
  triggerClassName,
}: AddSupportDialogProps) {
  const translations = useTranslations();
  const t = translations.admin.patients.support.add;
  const common = translations.common;
  // Simple property access - no need for useMemo
  const adminSupportAddSchema =
    createAdminPatientSchemas(translations).adminSupportAddSchema;
  const [open, setOpen] = useState(false);
  const fetcher = useFetcher<AdminPatientActionResponse>({
    key: `support-add-${patientId}`,
  });
  const isSubmitting = fetcher.state !== "idle";

  const [form, fields] = useForm({
    id: `admin-support-add-${patientId}`,
    constraint: getZodConstraint(adminSupportAddSchema),
    shouldRevalidate: "onBlur",
    lastResult: fetcher.data?.submission,
    defaultValue: {
      intent: "admin:patient.support:add",
      patientId,
      accessLevel: "view",
      status: "pending",
    },
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: adminSupportAddSchema });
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
      toast.error(fetcher.data.message ?? t.toasts.addFailed);
    }
  }, [
    fetcher.state,
    fetcher.data,
    onSuccess,
    t.toasts.addFailed,
    t.toasts.added,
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
          {t.trigger}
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
            value="admin:patient.support:add"
          />
          <input
            {...getInputProps(fields.patientId, { type: "hidden" })}
            value={patientId}
          />
          <div className="space-y-2">
            <Label htmlFor={fields.caregiverEmail.id}>
              {common.form.email}
            </Label>
            <Input
              {...getInputProps(fields.caregiverEmail, { type: "email" })}
              placeholder={t.placeholders.email}
              autoComplete="email"
            />
            <ErrorList errors={fields.caregiverEmail.errors} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={fields.relationship.id}>
              {t.fields.relationship}
            </Label>
            <Input
              {...getInputProps(fields.relationship, { type: "text" })}
              placeholder={t.placeholders.relationship}
            />
            <ErrorList errors={fields.relationship.errors} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.accessLevel.id}>
                {t.fields.permissions}
              </Label>
              <Select
                name={fields.accessLevel.name}
                defaultValue={
                  typeof fields.accessLevel.initialValue === "string"
                    ? fields.accessLevel.initialValue
                    : "view"
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t.placeholders.accessLevel} />
                </SelectTrigger>
                <SelectContent>
                  {ACCESS_LEVEL_OPTIONS.map((value) => (
                    <SelectItem key={value} value={value}>
                      {t.accessLevels[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ErrorList errors={fields.accessLevel.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.status.id}>{t.fields.status}</Label>
              <Select
                name={fields.status.name}
                defaultValue={
                  typeof fields.status.initialValue === "string"
                    ? fields.status.initialValue
                    : "pending"
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t.placeholders.status} />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((value) => (
                    <SelectItem key={value} value={value}>
                      {t.statuses[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ErrorList errors={fields.status.errors} />
            </div>
          </div>
          <ResponsiveDialogFooter>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 px-4 md:min-h-9 md:px-3"
            >
              {isSubmitting ? t.actions.inviting : t.actions.invite}
            </Button>
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
